<p align="center">
  <img src="logo.svg" width="84" alt="ORBITA Logo" />
</p>

# ORBITA v4.0 — Orbital Command & Earth Intelligence

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-7fa38d?style=for-the-badge)](https://orbitaproject1.vercel.app)
[![MIT License](https://img.shields.io/badge/License-MIT-c88a65?style=for-the-badge)](LICENSE)
[![Three.js r128](https://img.shields.io/badge/Three.js-r128-181b22?style=for-the-badge)](https://threejs.org/)
[![Vanilla JavaScript](https://img.shields.io/badge/Vanilla-JavaScript-f0c95b?style=for-the-badge)](#modular-architecture)
[![Zero API Keys](https://img.shields.io/badge/API%20Keys-Zero-7fa38d?style=for-the-badge)](#v40-highlights)

**ORBITA** is a browser-based 3D satellite command center built with plain HTML, CSS, and JavaScript. Track a 139-satellite SGP4 catalog, inspect spacecraft and ground imagery, explore the Solar System, and use natural Hinglish or English voice and text commands.

## v4.0 Highlights

- **139 SGP4 satellites** with four information-status filters, live telemetry, four orbit-visualization modes, and eight ground stations.
- **Class-specific 3D satellite models**, real spacecraft photo viewer, 3D engine-block callouts, and live ground imagery below the selected satellite.
- **39-body Solar System** with planets, major moons, deep-space probes, elliptical paths, moon orbits, and LEO/MEO/GEO orbit visualization.
- **Hinglish Voice & Typing AI** for satellite search, navigation, weather, Solar System bodies, day/night display, and pass predictions.
- **Mobile 3-state swipe sheet** with Peek, Half, and Expanded dossier states, keyboard-aware command controls, and safe-area support.
- **Live Open-Meteo weather** with city search, satellite-ground weather, procedural/cloud imagery fallback, and toggleable 3D clouds and weather pins.
- **Real-time solar terminator and procedural city lights**, aligned to the current subsolar point without external map textures.
- **SGP4 next-pass predictor** for key satellites and the selected target, with observer city/GPS selection, rise/peak/set details, visibility, countdowns, and click-to-focus.

The enhancements use free, keyless services where network data is needed (Open-Meteo). The terminator and city-light texture are generated locally. The app has no build step or npm dependency; its base globe and satellite catalog still load their existing remote assets.

## Quick Start

1. Clone or download this repository.
2. From the project root, start a local static server:

   ```powershell
   python -m http.server 8000
   ```

3. Open [http://localhost:8000](http://localhost:8000) in a modern browser.

Alternatively, open the folder in VS Code and use the **Live Server** extension. ORBITA is a static site: there is no package installation or build command. Browser microphone and location permissions may require `localhost` or HTTPS.

## Hinglish & Voice Command Examples

Use the bottom **Talk** control to speak or type a command. Speech recognition and speech synthesis availability depends on the browser and operating system.

| Say or type | Result |
| --- | --- |
| `ISS kahan hai?` / `Track Cartosat` | Focus a satellite and read its current telemetry. |
| `Mangal grah dikhao` / `Voyager 1 dikhao` | Switch to Solar System mode and focus a body or probe. |
| `Raipur ka mausam kaisa hai?` | Fetch live weather and focus the weather location. |
| `ISS ke neeche weather batao` | Read weather at the current sub-satellite point. |
| `ISS Raipur ke upar kab aayega?` / `next pass Delhi` | Predict upcoming SGP4 passes for the observer location. |
| `badal dikhao` / `clouds band karo` | Toggle the weather cloud layer. |
| `city lights on karo` / `day night band karo` | Toggle the solar terminator and city-light overlay. |
| `Earth orbit me wapas jao` | Return from Solar System mode to Earth tracking. |

## Modular Architecture

| File | Responsibility |
| --- | --- |
| `index.html` | Application HUD, drawers, dossiers, and ordered script loading. |
| `app.js` | Three.js scene, Earth Orbit SGP4 propagation, selection, camera, and module bridges. |
| `satellite-models.js` | Shared Three.js r128 spacecraft model factory. |
| `satellite-inspector.js` | Satellite dossier, engine callouts, photo/ground imagery, and telemetry presentation. |
| `solar-system.js` | Procedural Solar System scene, body data, orbits, and body dossiers. |
| `orbit-visualizer.js` | Selected-orbit, constellation, altitude-shell, and off visualization modes. |
| `hinglish-voice.js` | Voice recognition, text command routing, Hinglish responses, and speech synthesis. |
| `mobile-ux.js` | Mobile sheet gestures, viewport/keyboard handling, and compact HUD coordination. |
| `weather-engine.js` | Open-Meteo lookup/cache, weather UI, 3D cloud/pin overlays, and weather voice queries. |
| `orbital-enhancements.js` | Subsolar-point shader, procedural city lights, and SGP4 pass prediction. |
| `style.css` | Shared desktop HUD, drawers, dossiers, and visual design. |
| `mobile.css` | Responsive mobile HUD, touch targets, safe areas, and swipe-sheet layout. |

## Development Notes

- Keep the app dependency-free and static; do not add a build step for ordinary feature work.
- Use the Three.js **r128** API already loaded by `index.html`. Avoid newer APIs unless the project deliberately upgrades its pinned runtime.
- Keep features in focused modules and connect them through the `window.ORBITA_*` bridges rather than expanding `app.js` unnecessarily.
- Prefer procedural or bundled assets for offline-friendly presentation. External APIs must be free, keyless, CORS-compatible, and fail gracefully.
- Preserve the catalog and module boundaries; do not edit protected modules to implement unrelated features.

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup details and the pull-request checklist. ORBITA is licensed under the [MIT License](LICENSE).
