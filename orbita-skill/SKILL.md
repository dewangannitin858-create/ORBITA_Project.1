---
name: orbita-satellite-tracker
description: Use this skill when an agent needs to search tracked satellites, calculate a satellite's current position, predict overhead passes, or refresh ORBITA's bundled CelesTrak TLE data.
---

# ORBITA Satellite Tracker

Use the ORBITA Node.js CLI to look up satellite records, calculate current positions, and predict observer-location passes. It uses `satellite.js` for SGP4 orbit propagation and bundled CelesTrak TLE data, with no API key required for these satellite operations. The bundled reference currently contains more than 15,000 active satellite records, including the ISS, Tiangong, and Starlink satellites.

## Run the CLI

Run commands from the `orbita-skill/` directory. Install the package dependencies first with `npm install` if `satellite.js` is not available.

### List satellites

```sh
node scripts/orbita.js list [search_term]
```

With no search term, the command returns the first 20 tracked satellites. A search term matches names or NORAD IDs and returns up to 50 results.

```sh
node scripts/orbita.js list
node scripts/orbita.js list STARLINK
node scripts/orbita.js list 25544
```

### Get a current position

```sh
node scripts/orbita.js position <satellite_name_or_norad_id>
```

Names are matched without regard to case. The common aliases `ISS` and `TIANGONG` resolve to `ISS (ZARYA)` and `CSS (TIANHE)`, respectively. Prefer a full name or NORAD ID if a partial name is ambiguous.

```sh
node scripts/orbita.js position ISS
node scripts/orbita.js position 25544
node scripts/orbita.js position TIANGONG
```

### Predict overhead passes

```sh
node scripts/orbita.js passes <satellite_name_or_norad_id> --lat <lat> --lon <lon> [--hours 24] [--min-el 10]
```

Latitude and longitude are required decimal degrees. Hours defaults to 24 and must be greater than 0 and no more than 168. Minimum elevation defaults to 10 degrees and must be from 0 up to, but not including, 90 degrees.

```sh
node scripts/orbita.js passes ISS --lat 21.2514 --lon 81.6296
node scripts/orbita.js passes 25544 --lat 37.7749 --lon -122.4194 --hours 48 --min-el 20
```

### Refresh bundled TLE data (optional)

TLEs age over time. If `references/satellites.json` is more than a few days old and network access is available, refresh it from the public CelesTrak active-satellite feed:

```sh
node scripts/fetch-tle.js
```

This refresh requires internet access but no API key. It updates `references/satellites.json`; ordinary list, position, and pass commands use the bundled file and do not fetch data.

## JSON output

Successful CLI commands write JSON to stdout:

- **`list`**: `query`, `totalMatches`, `returned`, `limit`, `truncated`, and a `satellites` array containing each record's `name` and `noradId`.
- **`position`**: `timestampUtc`, `name`, `noradId`, `latitude` and `longitude` in degrees, `altitudeKm`, and `velocityKmS`.
- **`passes`**: `generatedAtUtc`, the selected `satellite`, observer coordinates, `predictionHours`, `minimumElevationDegrees`, and a `passes` array. Each pass contains `aosUtc`, `maximumElevationUtc`, `maximumElevationDegrees`, `losUtc`, and `durationSeconds`. Times are UTC ISO-8601 strings.

Errors are also JSON on stdout and set a non-zero process exit code. The general shape is:

```json
{
  "error": {
    "code": "satellite_not_found",
    "message": "No satellite matches \"UNKNOWN\""
  }
}
```

Error codes identify conditions such as `satellite_not_found`, `ambiguous_satellite`, `missing_coordinate`, `invalid_coordinate`, and `reference_data_missing`. Agents should check the exit code and parse the JSON before using a result.

## Multi-Tool Workflows

Use these workflows when the relevant integrations are connected and enabled in Agensi. ORBITA supplies satellite data and predictions; connected tools supply place lookup, weather, or speech capabilities.

- **Google Maps — city to pass times:** Ask Google Maps for a city's coordinates, then pass the returned latitude and longitude to ORBITA. For example, look up Raipur, India, then run `node scripts/orbita.js passes ISS --lat 21.2514 --lon 81.6296`. Present the next AOS and LOS times from the JSON.
- **AccuWeather — cloud cover during a pass:** Use Google Maps or AccuWeather location lookup to identify the observer location, get the ISS passes from ORBITA, and query the AccuWeather forecast for the pass window. Compare forecast cloud cover near each AOS-to-LOS interval; describe cloud cover as a viewing consideration, not a guarantee of visibility.
- **ElevenLabs — voice briefing:** Run the ISS pass prediction for the observer's coordinates, select the next pass by `aosUtc`, and turn its AOS, `maximumElevationUtc`, `maximumElevationDegrees`, and LOS into a concise spoken briefing. Send that text to ElevenLabs for speech synthesis.
