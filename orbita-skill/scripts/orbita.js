const path = require("node:path");
const satellite = require("satellite.js");

const REFERENCE_PATH = path.join(__dirname, "..", "references", "satellites.json");
const DEFAULT_LIST_LIMIT = 20;
const SEARCH_LIST_LIMIT = 50;

function outputJson(value) {
    process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

function fail(code, message, details = {}) {
    outputJson({ error: { code, message, ...details } });
    process.exitCode = 1;
}

function getReferenceData() {
    const data = require(REFERENCE_PATH);
    if (!Array.isArray(data.satellites)) {
        throw new Error("Bundled satellite reference data is missing its satellites list");
    }
    return data;
}

function listSatellites(data, searchTerms) {
    const query = searchTerms.join(" ").trim();
    const matches = query
        ? data.satellites.filter(item =>
            item.name.toLowerCase().includes(query.toLowerCase()) ||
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
    if (normalizedQuery === "iss") {
        const iss = data.satellites.find(item => item.name.toLowerCase() === "iss (zarya)");
        if (iss) {
            return iss;
        }
    }

    const exactMatches = data.satellites.filter(item =>
        item.noradId === query || item.name.toLowerCase() === normalizedQuery);
    const matches = exactMatches.length
        ? exactMatches
        : data.satellites.filter(item => item.name.toLowerCase().includes(normalizedQuery));

    if (matches.length === 0) {
        fail("satellite_not_found", `No satellite matches "${query}"`);
        return null;
    }
    if (matches.length > 1) {
        fail("ambiguous_satellite", `More than one satellite matches "${query}"`, {
            matches: matches.slice(0, SEARCH_LIST_LIMIT).map(({ name, noradId }) => ({ noradId, name })),
            totalMatches: matches.length
        });
        return null;
    }
    return matches[0];
}

function getPosition(item) {
    const timestamp = new Date();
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

function main() {
    const [command, ...args] = process.argv.slice(2);
    if (command !== "list" && command !== "position") {
        fail("invalid_command", "Use `list [search_term]` or `position <satellite_name_or_norad_id>`");
        return;
    }

    const data = getReferenceData();
    if (command === "list") {
        listSatellites(data, args);
        return;
    }
    if (args.length === 0) {
        fail("missing_satellite", "Provide a satellite name or NORAD ID");
        return;
    }

    const item = findSatellite(data, args.join(" "));
    if (!item) {
        return;
    }

    try {
        outputJson({ command, ...getPosition(item) });
    } catch (error) {
        fail("position_failed", error.message);
    }
}

try {
    main();
} catch (error) {
    fail("orbita_error", error.message);
}
