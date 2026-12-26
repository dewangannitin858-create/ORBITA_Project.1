const { mkdir, writeFile, rename } = require("node:fs/promises");
const path = require("node:path");

const FEED_URL = "https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle";
const OUTPUT_PATH = path.join(__dirname, "..", "references", "satellites.json");

async function fetchTleData() {
    const response = await fetch(FEED_URL, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) {
        throw new Error(`CelesTrak request failed: HTTP ${response.status} ${response.statusText}`);
    }

    const lines = (await response.text())
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(Boolean);
    const satellites = [];

    for (let index = 0; index + 2 < lines.length; index += 3) {
        const [name, line1, line2] = lines.slice(index, index + 3);
        if (!line1.startsWith("1 ") || !line2.startsWith("2 ")) {
            continue;
        }

        const noradId = line1.slice(2, 7).trim();
        if (!noradId || line2.slice(2, 7).trim() !== noradId) {
            continue;
        }

        satellites.push({ name, noradId, tle1: line1, tle2: line2 });
    }

    if (satellites.length === 0) {
        throw new Error("CelesTrak response contained no valid TLE records");
    }

    return {
        fetchedAt: new Date().toISOString(),
        source: FEED_URL,
        count: satellites.length,
        satellites
    };
}

async function main() {
    const data = await fetchTleData();
    const output = `${JSON.stringify(data, null, 2)}\n`;
    const temporaryPath = `${OUTPUT_PATH}.tmp`;

    await mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
    await writeFile(temporaryPath, output, "utf8");
    await rename(temporaryPath, OUTPUT_PATH);
    console.log(`Saved ${data.count} TLE records to ${OUTPUT_PATH}`);
}

main().catch(error => {
    console.error(`Failed to fetch TLE data: ${error.message}`);
    process.exitCode = 1;
});
