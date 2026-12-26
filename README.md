<p align="center">
  <img src="logo.svg" width="96" alt="ORBITA Logo" />
</p>

<h1 align="center">ORBITA v4.1 — Zero-Barrier 3D Orbital Command & Earth Intelligence</h1>

<p align="center">
  <strong>Breaking the Last-Mile Orbital Blindspot: Real-Time SGP4 Satellite Command, 3D Hardware Anatomy, Live Atmospheric Intelligence, a 39-Body Solar System &amp; Bilingual Voice AI — running natively in any browser with Zero API Keys, Zero Build Steps, and Zero Paywalls.</strong>
</p>

<p align="center">
  <a href="https://orbitaproject1.vercel.app"><img src="https://img.shields.io/badge/Live%20Mission%20Control-Vercel-7fa38d?style=for-the-badge" alt="Live Demo" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-c88a65?style=for-the-badge" alt="MIT License" /></a>
  <a href="https://threejs.org/"><img src="https://img.shields.io/badge/Engine-Three.js%20r128-181b22?style=for-the-badge" alt="Three.js r128" /></a>
  <a href="#system-specifications"><img src="https://img.shields.io/badge/Dependencies-0%20NPM%20%7C%200%20Keys-f0c95b?style=for-the-badge" alt="Zero Dependencies" /></a>
  <a href="#universal-bilingual-ai-hinglish--english"><img src="https://img.shields.io/badge/Voice%20AI-Hinglish%20%2B%20English-4ea8de?style=for-the-badge" alt="Bilingual AI" /></a>
</p>

---

## The Untouched Problem: "The Last-Mile Orbital Blindspot"

Right now, **139+ active spacecraft** — Earth-observation imagers, weather monitors, navigation constellations, and crewed stations — are sweeping directly above our cities. Yet for **99% of people on the ground** — engineering students in tier-2/tier-3 colleges, disaster-response volunteers, rural communities, and independent builders — the sky remains an invisible black box.

Almost every existing space platform overlooks **four deeply connected ground-level blindspots**:

1. **The 5-Tab Context Fracture:** Orbital propagation (TLE/SGP4), physical spacecraft anatomy, live weather beneath the satellite, real-time solar day/night illumination, and local overhead pass forecasting are locked inside five separate, disconnected tools. Nobody answers *"Which imaging satellite is over me right now, what hardware is on it, what is the live cloud cover directly below it, and when does it pass over my city next?"* inside one unified 3D viewport.
2. **Paywalled & Fragile Cloud Infrastructure:** Modern aerospace dashboards rely on paid API keys, heavy server backends, and desktop-class GPUs. On a budget student laptop, a mid-range smartphone, or during a low-connectivity disaster field operation, key-gated cloud platforms break the moment a quota expires or a remote tile server drops.
3. **The Monolingual Aerospace Wall:** Over 90% of orbital software assumes fluent English and memorized astrodynamics syntax (NORAD IDs, RAAN, azimuth/elevation tables). Millions of bilingual Indian learners and field operators cannot simply speak or type natural Hinglish — *"Cartosat kahan hai?"*, *"ISS Raipur ke upar kab aayega?"*, or *"badal dikhao"* — to command live orbital telemetry.
4. **Abstract Dots Instead of Real Hardware:** Standard trackers reduce billion-dollar spacecraft to anonymous glowing dots, hiding *how* real orbital engineering works — whether it is the ISS Cupola dome, a Voyager nuclear RTG boom (with zero solar panels), JWST's 5-layer kite sunshield, or an ISRO optical imaging payload.

---

## The Unique Solution: ORBITA

**ORBITA** turns **any budget laptop or smartphone browser** into a self-contained, offline-resilient **3D Orbital Command & Earth Intelligence Station** — built in pure Vanilla JavaScript (`Three.js r128` + `satellite.js 5.0.0`) with **zero build tools, zero paid keys, and zero server lock-in**.

### Core Capabilities

* **Unified Multi-Domain Telemetry:** Live SGP4 tracking of **139 Earth Orbit satellites** across **8 global Ground Stations**, fused with real-time **Open-Meteo ground weather**, **live NASA/Esri sub-satellite Earth imagery**, **real-time Day/Night terminator with glowing city lights**, and a **24-hour SGP4 Next-Pass Predictor**.
* **Interactive 3D Engine-Block Spacecraft Anatomy:** Every satellite class (ISS, Tiangong, Starlink, GPS/NavIC/Galileo, INSAT/GOES/NOAA, Cartosat/EOS/Sentinel/Landsat, Hubble, Rocket Bodies) renders as a procedural 3D model with **live 3D-to-2D engineering leader-line callouts** that track spacecraft rotation in real time, paired with a 3-stage **Real Spacecraft Photo Viewer**.
* **Full 39-Body 3D Solar System & Deep-Space Probes:** Seamless switching between `Earth Orbit` and `Solar System` featuring the Sun, all 8 planets + Pluto with elliptical inclined orbits, major moons in local orbital pivots, and accurate procedural 3D deep-space probes (**Voyager 1 & 2** with parabolic dishes & RTG booms, **JWST**, **Parker Solar Probe**, **Juno**, **Chandrayaan-3 / LRO**, **MRO**, and **Mangalyaan**) plus outbound interstellar trajectory curves.
* **Universal Bilingual Voice & Fuzzy Command AI:** Understands single keywords, typos, NORAD IDs, natural Hinglish, Devanagari Hindi, English, and chained multi-commands (*"Mangal dikhao aur orbits band karo"*) — plus an offline bilingual Space Q&A brain with Indian voice synthesis (`AUTO | HINGLISH | ENGLISH`).
* **Native Mobile-First Mission Control:** Built with a touch-native **3-state swipeable bottom sheet** (`Peek 84px` / `Half ~36dvh` / `Expanded ~78dvh`), non-blocking `VIEW MAX` with separate `← Back` and `✕` controls, `visualViewport` soft-keyboard sync, and `100dvh` anti-overscroll ergonomics.

---

## AI Agent Skill

The [`orbita-skill/`](orbita-skill/) package provides an Agensi.io AI Agent Skill for **Claude Code, Cursor, Codex, and ChatGPT**. It supports SGP4 satellite position lookups and overhead-pass predictions using bundled CelesTrak TLE data for 15,000+ active satellites, with an optional keyless TLE refresh. See [`orbita-skill/SKILL.md`](orbita-skill/SKILL.md) for agent instructions; build the distributable archive with `npm --prefix orbita-skill run package`.

---

## System Specifications

| Subsystem | Technical Specification |
| --- | --- |
| **3D Graphics Engine** | Three.js `r128` WebGL (`CanvasTexture`, custom GLSL `ShaderMaterial`, DPR capped at `<= 2x` for 60fps mobile stability) |
| **Orbital Mechanics** | Client-side `satellite.js 5.0.0` real-time SGP4/SDP4 propagation with offline fallback catalog |
| **Tracked Earth Catalog** | **139 satellites** (4-tier info-status filters: `Stations`, `Full`, `Partial`, `No Info`) + **8 Ground Stations** |
| **Solar System Catalog** | **39 celestial & deep-space bodies** (Sun, 8 Planets + Pluto, 21 Major Moons, 8+ Deep-Space Probes) |
| **Orbit Visualization** | 4 Earth Orbit modes (`Selected`, `Constellation` capped at 30 paths, `Altitude Shells` LEO/MEO/GEO, `Off`) + Solar elliptical/moon/probe tracks |
| **3D Hardware Inspector** | Class-specific procedural 3D meshes + real-time 3D-to-2D projected callout leader lines + Wikipedia/NASA photo resolver |
| **Live Ground Imagery** | NASA GIBS Worldview Snapshot (`MODIS Terra TrueColor`) with automatic Esri World Imagery MapServer fallback |
| **Live Weather Engine** | Keyless Open-Meteo Forecast & Geocoding API (5-min coordinate cache, 3D atmospheric cloud sphere + procedural fallback, live station pins, sub-satellite ground weather) |
| **Day/Night Illumination** | Real-time UTC subsolar declination/GMST solver + custom GLSL twilight terminator + procedural global metropolitan city-lights map |
| **Pass Predictor** | 24-hour client-side SGP4 look-angle solver (`60s` coarse scan -> `10s` refined AOS/Max-El/LOS, `>= 10°` elevation threshold, live 1Hz countdowns) |
| **Bilingual AI Engine** | Web Speech API (`en-IN` / `hi-IN` / `en-US`), fuzzy Levenshtein typo resolution, multi-command chaining, offline bilingual Space Q&A |
| **Build & Runtime Footprint** | **0 npm packages**, **0 build steps**, **0 API keys**, pure static HTML5 / CSS3 / Vanilla ES6+ |

---

## Universal Bilingual AI (Hinglish + English)

Use the bottom **Talk `[V]`** bar to speak or type **any keyword, partial name, typo, NORAD ID, or chained command**. Switch between `AUTO`, `HINGLISH`, and `ENGLISH` anytime.

| Say or Type | Action Executed |
| --- | --- |
| `ISS kahan hai?` / `25544` / `kartosat` | Fuzzy-matches satellite, focuses 3D mesh, and speaks live altitude, velocity & region |
| `Mangal grah dikhao` / `shani` / `voyger` | Auto-switches to Solar System and flies camera to Mars, Saturn, or Voyager 1 |
| `Show ISS, open view max and turn labels on` | Executes chained multi-commands in sequence with one unified spoken confirmation |
| `Raipur ka mausam kaisa hai?` / `Tokyo weather` | Geocodes city via Open-Meteo, drops a 3D weather pin, and speaks live telemetry |
| `ISS ke neeche weather batao` | Fetches and reads live ground weather directly below the ISS sub-satellite point |
| `ISS Raipur ke upar kab aayega?` / `next pass Delhi` | Computes 24-hour SGP4 overhead passes and speaks countdown, elevation & direction |
| `badal dikhao` / `city lights on karo` / `leo` | Toggles 3D atmospheric clouds, Day/Night city lights, or LEO/MEO/GEO altitude shells |
| `LEO kya hota hai?` / `What is SGP4?` | Answers via the built-in offline bilingual Space Q&A knowledge engine |

---

## Offline-First & Zero-Key Resilience Matrix

| Feature | Works 100% Offline (`file://`) | Live Network Enhancement (Keyless) |
| --- | --- | --- |
| 139 Satellite SGP4 Propagation & 4 Orbit Modes | Yes (bundled offline TLE catalog) | Live remote TLE refresh on HTTPS |
| 3D Class-Specific Models & Engine-Block Callouts | Yes (100% procedural Three.js r128) | Real spacecraft photos (Wikipedia/NASA) |
| 39-Body Solar System & Deep-Space Probes | Yes (procedural planet textures & meshes) | NASA Images API body dossiers |
| Day/Night Solar Terminator & City Lights | Yes (GLSL shader + procedural city map) | Real-time system UTC clock sync |
| 24-Hour SGP4 Next-Pass Predictor | Yes (pure client-side math) | Open-Meteo city name geocoding |
| 3D Cloud Layer & Weather Engine | Procedural 3D cyclone/cloud sphere fallback | Live Open-Meteo telemetry & global city pins |

---

## Modular Architecture

ORBITA avoids monolithic code by organizing every subsystem into an independent vanilla JS module connected via clean `window.ORBITA_*` bridges:

| File | Responsibility |
| --- | --- |
| `index.html` | Application HUD, drawers, inspector markup, predictor/weather panels, and ordered module loading |
| `app.js` | Core Three.js scene, Earth Orbit SGP4 loop, camera/raycasting, and `window.ORBITA_*` lifecycle bridges |
| `satellite-models.js` | Shared Three.js `r128` procedural 3D spacecraft model factory & realistic scaling |
| `satellite-inspector.js` | Unobstructed dossier, 3D-to-2D engine-block part callouts, real photo resolver & live ground imagery |
| `solar-system.js` | 39-body procedural Solar System, accurate 3D deep-space probes, inclined elliptical/moon orbits & dossiers |
| `orbit-visualizer.js` | Multi-layer Earth Orbit visualizer (`Selected`, `Constellation`, `Altitude Shells`, `Off`) |
| `hinglish-voice.js` | Universal bilingual (`AUTO / HINGLISH / ENGLISH`) fuzzy NLP parser, multi-command chainer, Q&A & voice I/O |
| `mobile-ux.js` | Touch-native 3-state swipe sheet (`Peek / Half / Expanded`), `visualViewport` keyboard sync & mobile HUD |
| `weather-engine.js` | Keyless Open-Meteo weather/geocoding engine, 5-min cache, 3D cloud overlay, station pins & voice handler |
| `orbital-enhancements.js` | Real-time UTC subsolar GLSL shader, procedural city-lights texture & 24-hour SGP4 pass predictor |
| `style.css` | Desktop dark Claymorphism HUD, right-docked inspector, callout overlay & telemetry styling |
| `mobile.css` | Responsive mobile safe-areas, touch ergonomics, scrollable control strips & 3-state bottom sheet |

---

## Quick Start (Zero Installation)

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/dewangannitin858-create/ORBITA_Project.1.git](https://github.com/dewangannitin858-create/ORBITA_Project.1.git)
   cd ORBITA_Project.1
   ```
2. **Serve locally with any static server:**
   ```bash
   python -m http.server 8000
   ```
   *(Or open the folder in VS Code and click **Go Live** with the Live Server extension.)*
3. **Launch:** Open `http://localhost:8000` in Chrome, Edge, Firefox, or Safari.
   *(Note: Browser microphone and GPS permissions require `localhost` or HTTPS.)*

---

## Creator & Maintainer

Built with zero-cost, local-first engineering principles by **Nitin Kumar Dewangan**.

* **Name:** Nitin Kumar Dewangan
* **Location:** Raipur, Chhattisgarh, India
* **Education:** B.Tech in Electronics & Telecommunication Engineering (ET&T), Shri Shankaracharya Technical Campus, Raipur (Class of 2030)
* **Community & Mission:** Active Youth Volunteer (*MY Bharat*, *Bharat Scouts & Guides*, *Yuva Aapda Mitra*) passionate about aerospace systems, DIY electronics, and democratizing high-end space & civic technology for every student and citizen regardless of hardware or language.
* **GitHub:** [@dewangannitin858-create](https://github.com/dewangannitin858-create)
* **Live Deployment:** [orbitaproject1.vercel.app](https://orbitaproject1.vercel.app)
* **Contact:** `dewangannitin858@gmail.com`

---

## Contributing & License

Contributions, orbital datasets, new 3D spacecraft meshes, and regional language packs are warmly welcome! Read [CONTRIBUTING.md](CONTRIBUTING.md) for local setup, Three.js `r128` rules, and the PR checklist.

Released under the **[MIT License](LICENSE)** — Copyright (c) 2026 Nitin Kumar Dewangan.

---

## Launch Mission Control

> **Don't just read the specs — command the sky in 10 seconds.**
> 1. Launch **[ORBITA Live](https://orbitaproject1.vercel.app)** on your phone or laptop (zero login, zero keys).
> 2. Click **Talk `[V]`** and try `"ISS <your city> ke upar kab aayega?"`, `"Mangal grah dikhao"`, or `"badal dikhao"`.
> 3. If ORBITA sparked your curiosity, **⭐ Star this repo**, share it with a fellow space builder, or submit your first PR in [CONTRIBUTING.md](CONTRIBUTING.md)!
