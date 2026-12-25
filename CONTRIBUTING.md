# Contributing to ORBITA

Thanks for helping improve ORBITA. The project is a static, modular HTML/CSS/JavaScript application; changes should remain focused and keep existing Earth Orbit, Solar System, and mobile behavior intact.

## Local Setup

1. Clone or download the repository and open its root folder.
2. Run a static server from the root:

   ```powershell
   python -m http.server 8000
   ```

3. Visit [http://localhost:8000](http://localhost:8000).

VS Code users can also open the folder and start it with the Live Server extension. No package install, build, or bundling step is required. Microphone and geolocation features may require localhost or HTTPS permissions.

## Project Structure

- `index.html` owns the HUD and loads shared libraries and feature modules in dependency order.
- `app.js` owns the Three.js r128 scene, SGP4 propagation, camera, selection, and narrow module bridges.
- `satellite-models.js`, `satellite-inspector.js`, `solar-system.js`, and `orbit-visualizer.js` provide focused graphics and inspection features.
- `hinglish-voice.js`, `mobile-ux.js`, `weather-engine.js`, and `orbital-enhancements.js` contain voice, mobile, weather, and orbital presentation features.
- `style.css` and `mobile.css` contain shared and responsive styling.

Prefer adding a focused module and exposing a small `window.ORBITA_*` interface over growing `app.js`. Preserve existing module ownership and avoid changing unrelated protected modules.

## Three.js and SGP4 Guidelines

- The application pins Three.js **r128** and satellite.js **5.0.0** in `index.html`. Use APIs supported by those versions; do not copy examples that depend on later Three.js releases.
- Keep geometry and shader work lightweight. Dispose of temporary GPU resources when removing long-lived objects.
- Use the existing `satellite.js` SGP4 data for orbital calculations; handle invalid propagation results without breaking the render loop.
- Keep Earth Orbit and Solar System scene lifecycles independent and restore visibility/state when switching modes.
- Check desktop and mobile layouts, including touch targets, safe areas, and keyboard-open states.

## APIs and Assets

- Prefer local/procedural assets where practical and keep the app usable when optional remote resources are unavailable.
- External data services must be free, keyless, CORS-friendly, and called with sensible timeouts and caching.
- Do not add credentials or API keys. Clearly surface service failures and provide a graceful fallback.
- Respect source licenses and attribution requirements for any new imagery or data.

## Pull Request Checklist

- [ ] Keep changes scoped and preserve existing modules and satellite/body counts.
- [ ] Test the affected behavior in a browser at desktop and mobile sizes.
- [ ] Check the browser console for new JavaScript exceptions and verify fallback paths.
- [ ] Run `git diff --check`.
- [ ] Update directly related documentation and include clear user-facing behavior in the PR description.
- [ ] Do not add generated bundles, secrets, or unrelated files.
