const fs = require("node:fs");
const path = require("node:path");
const satellite = require("satellite.js");

const REFERENCE_PATH = path.join(__dirname, "..", "references", "satellites.json");
const DEFAULT_LIST_LIMIT = 20;
const SEARCH_LIST_LIMIT = 50;
const PASS_STEP_MS = 30_000;
const PASS_LOS_LOOKAHEAD_MS = 2 * 60 * 60 * 1000;

class CliError extends Error {
    constructor(code, message, details = {}) {
        super(message);
        this.code = code;
        this.details = details;
    }
}

function outputJson(value) {
    process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

function fail(code, message, details = {}) {
    outputJson({ error: { code, message, ...details } });
    process.exitCode = 1;
}

function getReferenceData() {
    if (!fs.existsSync(REFERENCE_PATH)) {
        throw new CliError(
            "reference_data_missing",
            `Bundled satellite reference data was not found at ${REFERENCE_PATH}`
        );
    }

    let data;
    try {
        data = JSON.parse(fs.readFileSync(REFERENCE_PATH, "utf8"));
    } catch (error) {
        throw new CliError("reference_data_invalid", `Could not read satellite reference data: ${error.message}`);
    }
    if (!data || !Array.isArray(data.satellites)) {
        throw new CliError("reference_data_invalid", "Satellite reference data is missing its satellites list");
    }
    return data;
}

function listSatellites(data, searchTerms) {
    const query = searchTerms.join(" ").trim();
    const normalizedQuery = query.toLowerCase();
    const matches = query
        ? data.satellites.filter(item =>
            item.name.toLowerCase().includes(normalizedQuery) ||
            item.noradId.includes(query))
        : data.satellites;
    const limit = query ? SEARCH_LIST_LIMIT : DEFAULT_LIST_LIMIT;
    const results = matches.slice(0, limit).map(({ name, noradId }) => ({ noradId, name }));

    outputJson({
        command: "list",
        query: query || null,
        totalMatches: matches.length,
        returned: results.length,
        limit,
        truncated: matches.length > results.length,
        satellites: results
    });
}

function findSatellite(data, query) {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) {
        throw new CliError("missing_satellite", "Provide a satellite name or NORAD ID");
    }
    if (normalizedQuery === "iss") {
        const iss = data.satellites.find(item => item.name.toLowerCase() === "iss (zarya)");
        if (iss) {
            return iss;
        }
    }
    if (normalizedQuery === "tiangong") {
        const station = data.satellites.find(item => item.name.toLowerCase() === "css (tianhe)");
        if (station) {
            return station;
        }
    }

    const exactMatches = data.satellites.filter(item =>
        item.noradId === query.trim() || item.name.toLowerCase() === normalizedQuery);
    const matches = exactMatches.length
        ? exactMatches
        : data.satellites.filter(item => item.name.toLowerCase().includes(normalizedQuery));

    if (matches.length === 0) {
        throw new CliError("satellite_not_found", `No satellite matches "${query}"`);
    }
    if (matches.length > 1) {
        throw new CliError("ambiguous_satellite", `More than one satellite matches "${query}"`, {
            matches: matches.slice(0, SEARCH_LIST_LIMIT).map(({ name, noradId }) => ({ noradId, name })),
            totalMatches: matches.length
        });
    }
    return matches[0];
}

function getPosition(item, timestamp = new Date()) {
    const satrec = satellite.twoline2satrec(item.tle1, item.tle2);
    const state = satellite.propagate(satrec, timestamp);

    if (!state.position || !state.velocity) {
        throw new Error(`SGP4 could not propagate satellite ${item.name}`);
    }

    const geodetic = satellite.eciToGeodetic(state.position, satellite.gstime(timestamp));
    const velocityKmS = Math.hypot(
        state.velocity.x,
        state.velocity.y,
        state.velocity.z
    );
    const position = {
        timestampUtc: timestamp.toISOString(),
        name: item.name,
        noradId: item.noradId,
        latitude: satellite.degreesLat(geodetic.latitude),
        longitude: satellite.degreesLong(geodetic.longitude),
        altitudeKm: geodetic.height,
        velocityKmS
    };

    if (!Object.values(position).slice(3).every(Number.isFinite)) {
        throw new Error(`SGP4 returned invalid position data for ${item.name}`);
    }
    return position;
}

function parsePassOptions(args) {
    const optionValues = new Map();
    let optionStart = args.findIndex(argument => argument.startsWith("--"));
    if (optionStart < 0) {
        optionStart = args.length;
    }
    const query = args.slice(0, optionStart).join(" ").trim();
    if (!query) {
        throw new CliError("missing_satellite", "Provide a satellite name or NORAD ID");
    }

    const validOptions = new Set(["--lat", "--lon", "--hours", "--min-el"]);
    for (let index = optionStart; index < args.length; index += 2) {
        const option = args[index];
        if (!validOptions.has(option)) {
            throw new CliError("invalid_option", `Unknown passes option "${option}"`);
        }
        if (optionValues.has(option)) {
            throw new CliError("invalid_option", `Option "${option}" may only be specified once`);
        }
        const value = args[index + 1];
        if (value === undefined || value.startsWith("--")) {
            throw new CliError("missing_option_value", `Option "${option}" requires a value`);
        }
        optionValues.set(option, value);
    }

    for (const requiredOption of ["--lat", "--lon"]) {
        if (!optionValues.has(requiredOption)) {
            throw new CliError("missing_coordinate", `Required coordinate ${requiredOption} is missing`);
        }
    }

    const latitudeValue = optionValues.get("--lat");
    const longitudeValue = optionValues.get("--lon");
    if (!latitudeValue.trim()) {
        throw new CliError("invalid_coordinate", "Latitude must be a number from -90 to 90");
    }
    if (!longitudeValue.trim()) {
        throw new CliError("invalid_coordinate", "Longitude must be a number from -180 to 180");
    }

    const latitude = Number(latitudeValue);
    const longitude = Number(longitudeValue);
    const hours = optionValues.has("--hours") ? Number(optionValues.get("--hours")) : 24;
    const minElevation = optionValues.has("--min-el") ? Number(optionValues.get("--min-el")) : 10;

    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
        throw new CliError("invalid_coordinate", "Latitude must be a number from -90 to 90");
    }
    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
        throw new CliError("invalid_coordinate", "Longitude must be a number from -180 to 180");
    }
    if (!Number.isFinite(hours) || hours <= 0 || hours > 168) {
        throw new CliError("invalid_option_value", "Hours must be greater than 0 and no more than 168");
    }
    if (!Number.isFinite(minElevation) || minElevation < 0 || minElevation >= 90) {
        throw new CliError("invalid_option_value", "Minimum elevation must be from 0 up to (but not including) 90 degrees");
    }

    return { query, latitude, longitude, hours, minElevation };
}

function interpolateCrossing(previous, current, threshold) {
    const fraction = (threshold - previous.elevation) / (current.elevation - previous.elevation);
    return previous.time + fraction * (current.time - previous.time);
}

function predictPasses(item, options) {
    const now = new Date();
    const startTime = now.getTime();
    const horizonEnd = startTime + options.hours * 60 * 60 * 1000;
    const scanEnd = horizonEnd + PASS_LOS_LOOKAHEAD_MS;
    const threshold = satellite.degreesToRadians(options.minElevation);
    const observer = {
        latitude: satellite.degreesToRadians(options.latitude),
        longitude: satellite.degreesToRadians(options.longitude),
        height: 0
    };
    const satrec = satellite.twoline2satrec(item.tle1, item.tle2);

    function elevationAt(time) {
        const timestamp = new Date(time);
        const state = satellite.propagate(satrec, timestamp);
        if (!state.position) {
            throw new Error(`SGP4 could not propagate satellite ${item.name}`);
        }
        const positionEcf = satellite.eciToEcf(state.position, satellite.gstime(timestamp));
        const lookAngles = satellite.ecfToLookAngles(observer, positionEcf);
        if (!Number.isFinite(lookAngles.elevation)) {
            throw new Error(`SGP4 returned invalid look angles for ${item.name}`);
        }
        return lookAngles.elevation;
    }

    function refineMaximum(samples) {
        let peakIndex = 0;
        for (let index = 1; index < samples.length; index += 1) {
            if (samples[index].elevation > samples[peakIndex].elevation) {
                peakIndex = index;
            }
        }

        let lower = samples[Math.max(0, peakIndex - 1)].time;
        let upper = samples[Math.min(samples.length - 1, peakIndex + 1)].time;
        for (let iteration = 0; iteration < 24 && upper - lower > 500; iteration += 1) {
            const first = lower + (upper - lower) / 3;
            const second = upper - (upper - lower) / 3;
            if (elevationAt(first) < elevationAt(second)) {
                lower = first;
            } else {
                upper = second;
            }
        }

        const time = Math.round((lower + upper) / 2);
        return { time, elevation: elevationAt(time) };
    }

    function makePass(aos, los, samples) {
        const maximum = refineMaximum(samples);
        return {
            aosUtc: new Date(aos).toISOString(),
            maximumElevationUtc: new Date(maximum.time).toISOString(),
            maximumElevationDegrees: Number(satellite.radiansToDegrees(maximum.elevation).toFixed(2)),
            losUtc: new Date(los).toISOString(),
            durationSeconds: Number(((los - aos) / 1000).toFixed(1))
        };
    }

    const passes = [];
    let previous = { time: startTime, elevation: elevationAt(startTime) };
    let aboveThreshold = previous.elevation >= threshold;
    let activePass = null;

    for (let time = startTime + PASS_STEP_MS; time <= scanEnd; time += PASS_STEP_MS) {
        const current = { time, elevation: elevationAt(time) };
        const currentAboveThreshold = current.elevation >= threshold;

        if (!aboveThreshold && currentAboveThreshold) {
            const aos = interpolateCrossing(previous, current, threshold);
            activePass = {
                aos,
                samples: [
                    { time: aos, elevation: threshold },
                    current
                ]
            };
        } else if (aboveThreshold && !currentAboveThreshold) {
            if (activePass && activePass.aos <= horizonEnd) {
                const los = interpolateCrossing(previous, current, threshold);
                activePass.samples.push({ time: los, elevation: threshold });
                passes.push(makePass(activePass.aos, los, activePass.samples));
            }
            activePass = null;
        } else if (activePass && currentAboveThreshold) {
            activePass.samples.push(current);
        }

        previous = current;
        aboveThreshold = currentAboveThreshold;
    }

    return {
        command: "passes",
        generatedAtUtc: now.toISOString(),
        satellite: { name: item.name, noradId: item.noradId },
        observer: { latitude: options.latitude, longitude: options.longitude },
        predictionHours: options.hours,
        minimumElevationDegrees: options.minElevation,
        passes
    };
}

function main() {
    const [command, ...args] = process.argv.slice(2);
    const supportedCommands = new Set(["list", "position", "passes"]);
    if (!supportedCommands.has(command)) {
        throw new CliError(
            "invalid_command",
            "Use `list [search_term]`, `position <satellite_name_or_norad_id>`, or `passes <satellite_name_or_norad_id> --lat <lat> --lon <lon> [--hours 24] [--min-el 10]`"
        );
    }

    const passOptions = command === "passes" ? parsePassOptions(args) : null;
    const data = getReferenceData();
    if (command === "list") {
        listSatellites(data, args);
        return;
    }
    if (command === "position" && args.length === 0) {
        throw new CliError("missing_satellite", "Provide a satellite name or NORAD ID");
    }

    const query = passOptions ? passOptions.query : args.join(" ");
    const item = findSatellite(data, query);
    try {
        if (command === "passes") {
            outputJson(predictPasses(item, passOptions));
        } else {
            outputJson({ command, ...getPosition(item) });
        }
    } catch (error) {
        throw new CliError(
            command === "passes" ? "pass_prediction_failed" : "position_failed",
            error.message
        );
    }
}

try {
    main();
} catch (error) {
    if (error instanceof CliError) {
        fail(error.code, error.message, error.details);
    } else {
        fail("orbita_error", error.message);
    }
}
