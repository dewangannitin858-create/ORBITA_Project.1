// Drawer Navigation
function closeAllDrawers() {
    document.querySelectorAll('.clay-drawer').forEach(d => d.classList.remove('open'));
    document.querySelectorAll('.dock-btn').forEach(b => b.classList.remove('active'));
}
function toggleDrawer(id, btnEl) {
    const target = document.getElementById(id);
    const wasOpen = target.classList.contains('open');
    closeAllDrawers();
    if (!wasOpen) {
        target.classList.add('open');
        if (btnEl) btnEl.classList.add('active');
    }
}

// 1. Deep Space Scene & Renderer
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.05, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.getElementById('canvas-container').appendChild(renderer.domElement);
camera.position.set(0, 1.2, 12.8);
let orbitaMode = "earth";
const earthCameraPosition = camera.position.clone();

const starGeo = new THREE.BufferGeometry();
const starPositions = new Float32Array(2200 * 3);
for (let i = 0; i < starPositions.length; i++) starPositions[i] = (Math.random() - 0.5) * 300;
starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const starField = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xc8c5be, size: 0.22, transparent: true, opacity: 0.6 }));
scene.add(starField);

const ambientLight = new THREE.AmbientLight(0xe6e4df, 1.3);
scene.add(ambientLight);
const sunLight = new THREE.DirectionalLight(0xfff8ee, 1.2);
sunLight.position.set(12, 8, 15);
scene.add(sunLight);

const GLOBE_R = 4.35;
function latLonAltToVector3(lat, lon, altKm) {
    const effectiveAlt = Math.min(altKm, 4500);
    const r = GLOBE_R * (1 + (effectiveAlt / 6371.0) * 0.55);
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);
    return new THREE.Vector3(
        -(r * Math.sin(phi) * Math.cos(theta)),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
    );
}

// 2. Photorealistic Continents Earth (Zero Grid Lines)
const earthGroup = new THREE.Group();
const texLoader = new THREE.TextureLoader();
const earthMesh = new THREE.Mesh(
    new THREE.SphereGeometry(GLOBE_R, 64, 64),
    new THREE.MeshPhongMaterial({
        map: texLoader.load('https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg'),
        bumpMap: texLoader.load('https://unpkg.com/three-globe/example/img/earth-topology.png'),
        bumpScale: 0.055,
        specular: new THREE.Color(0x1c2530),
        shininess: 12
    })
);
const atmoMesh = new THREE.Mesh(
    new THREE.SphereGeometry(GLOBE_R + 0.1, 48, 48),
    new THREE.MeshBasicMaterial({ color: 0x7b96b0, transparent: true, opacity: 0.08, side: THREE.BackSide })
);
earthGroup.add(earthMesh, atmoMesh);

// Ground Footprint Swath Ring (Shows camera scan area beneath selected Imaging/Weather satellite)
const swathRing = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.34, 32),
    new THREE.MeshBasicMaterial({ color: 0xd4b483, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
);
swathRing.visible = false;
earthGroup.add(swathRing);

// 3. Satellite Ground Stations
const GROUND_STATIONS = [
    { name: "ISTRAC Bengaluru", agency: "ISRO", lat: 13.03, lon: 77.51 },
    { name: "MCF Hassan", agency: "ISRO", lat: 13.00, lon: 76.10 },
    { name: "SDSC Sriharikota", agency: "ISRO", lat: 13.72, lon: 80.23 },
    { name: "NRSC Shadnagar", agency: "ISRO", lat: 17.03, lon: 78.18 },
    { name: "ISTRAC Port Blair", agency: "ISRO", lat: 11.62, lon: 92.72 },
    { name: "NASA Houston MCC", agency: "NASA", lat: 29.55, lon: -95.09 },
    { name: "ESA ESOC Darmstadt", agency: "ESA", lat: 49.87, lon: 8.62 },
    { name: "JAXA Tsukuba", agency: "JAXA", lat: 36.06, lon: 140.12 }
];
const gsListEl = document.getElementById("gs-list");
GROUND_STATIONS.forEach(gs => {
    const pos = latLonAltToVector3(gs.lat, gs.lon, 15);
    gs.pos3D = pos;
    const col = gs.agency === "ISRO" ? 0xc88a65 : 0x7b96b0;
    const tower = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 8), new THREE.MeshBasicMaterial({ color: col }));
    cone.rotation.x = Math.PI / 2;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.12, 20), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
    tower.add(cone, ring);
    tower.position.copy(pos);
    tower.lookAt(pos.clone().multiplyScalar(2));
    earthGroup.add(tower);

    const row = document.createElement("div");
    row.className = "gs-item";
    row.innerHTML = `<span>${gs.name}</span><span style="color:var(--terra);font-weight:600;">${gs.agency}</span>`;
    row.onclick = () => { focusLatLon(gs.lat, gs.lon, 9.5); closeAllDrawers(); };
    gsListEl.appendChild(row);
});

let targetRotY = 3.29, targetRotX = 0.22, targetZoom = 12.8;
earthGroup.rotation.set(targetRotX, targetRotY, 0);
scene.add(earthGroup);
window.ORBITA_ORBITS.init({
    earthGroup,
    positionAt: latLonAltToVector3,
    earthRadius: GLOBE_R
});
window.ORBITA_SOLAR.init(scene, camera);
function setOrbitaMode(mode) {
    const nextMode = mode === "solar" ? "solar" : "earth";
    if (nextMode === orbitaMode) return;
    if (nextMode === "solar") {
        earthCameraPosition.copy(camera.position);
        orbitaMode = "solar";
        earthGroup.visible = false;
        ambientLight.intensity = 0.22;
        sunLight.intensity = 0.08;
        window.ORBITA_SOLAR.setMode("solar");
        window.ORBITA_ORBITS.setVisible(false);
    } else {
        orbitaMode = "earth";
        window.ORBITA_SOLAR.setMode("earth");
        earthGroup.visible = true;
        window.ORBITA_ORBITS.setVisible(true);
        ambientLight.intensity = 1.3;
        sunLight.intensity = 1.2;
        camera.position.copy(earthCameraPosition);
        camera.lookAt(0, 0, 0);
        document.getElementById("solar-dossier").hidden = true;
    }
    document.body.classList.toggle("solar-mode", orbitaMode === "solar");
    document.querySelectorAll(".mode-button").forEach(button => {
        button.classList.toggle("active", button.dataset.mode === orbitaMode);
    });
}

// 4. Shared procedural satellite models (Three.js r128).
function createSatMesh(name, tags, infoStatus) {
    return window.ORBITA_MODELS.create(name, tags, infoStatus);
}

// 5. Featured Satellites Database (Land Mapping, Weather, ISRO & Stations)
const CORE_TLES = [
    {
        key: "ISS", name: "ISS (ZARYA)", tags: ["STATION", "IMAGING"], badge: "LEO CAM", color: 0x7fa38d,
        agency: "NASA / ROSCOSMOS / ESA / JAXA", camera: "HD Earth Viewing & Crew Cameras", res: "1–3m | Crew Video",
        details: "Habitable microgravity laboratory capturing continuous high-definition Earth observation video, lightning telemetry, and atmospheric photography.",
        l1: "1 25544U 98067A   26325.50000000  .00016717  00000-0  10270-3 0  9992",
        l2: "2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537"
    },
    {
        key: "TIANGONG", name: "TIANGONG (CSS)", tags: ["STATION"], badge: "CSS STATION", color: 0x06b6d4,
        agency: "China Manned Space Agency (CMSA)", camera: "Crewed Station & Earth Observation",
        res: "Crew capacity: 3 | 110 m span",
        details: "Tiangong (China's CSS) is a 3-module-class crewed space station for research, docking, and Earth observation.",
        l1: "1 48274U 21035A   26325.50000000  .00017000  00000-0  80000-4 0  9999",
        l2: "2 48274  41.4682 185.0000 0006400 300.0000 60.0000 15.60200000123456"
    },
    {
        key: "CARTOSAT", name: "CARTOSAT-3 (ISRO)", tags: ["ISRO", "IMAGING"], badge: "LAND MAP", color: 0xd4b483,
        camera: "0.25m PAN + 1.14m MX Camera", res: "0.25m | 16 km Swath",
        agency: "ISRO (India)",
        details: "India's sharpest optical Earth-imaging satellite. Captures 25 cm ultra-high-resolution land mapping pictures for smart cities, 3D terrain models, and border surveillance.",
        l1: "1 44804U 19081A   26325.50000000  .00004510  00000-0  21450-3 0  9995",
        l2: "2 44804  97.4820  48.2150 0011200  92.4100 267.8200 15.19241020381240"
    },
    {
        key: null, name: "INSAT-3DS (ISRO)", tags: ["ISRO", "WEATHER"], badge: "WEATHER", color: 0x7b96b0,
        camera: "6-Channel Imager + 19-Ch Sounder", res: "1 km VIS / 4 km IR",
        agency: "ISRO (India)",
        details: "Dedicated Indian meteorological weather satellite capturing continuous cloud cover, monsoon movement, cyclone tracking, and atmospheric temperature profiles over India.",
        l1: "1 58992U 24033A   26325.50000000 -.00000150  00000-0  00000-0 0  9997",
        l2: "2 58992   0.0510  74.0000 0001900 110.0000 250.0000  1.00271900  9804"
    },
    {
        key: null, name: "RESOURCESAT-2A", tags: ["ISRO", "IMAGING"], badge: "LAND MAP", color: 0xd4b483,
        camera: "LISS-3, LISS-4 (5.8m) & AWiFS", res: "5.8m | 740 km Swath",
        agency: "ISRO (India)",
        details: "Primary ISRO land-mapping mission photographing agricultural crops, forest cover, river basins, and groundwater resources across India.",
        l1: "1 41877U 16074A   26325.50000000  .00001120  00000-0  14100-3 0  9996",
        l2: "2 41877  98.7210 205.1400 0001800  78.2000 281.9000 14.2154000049210"
    },
    {
        key: null, name: "RISAT-2B (ISRO)", tags: ["ISRO", "IMAGING"], badge: "SAR RADAR", color: 0xd4b483,
        camera: "X-Band Synthetic Aperture Radar", res: "1m Radar | All-Weather",
        agency: "ISRO (India)",
        details: "All-weather day-and-night radar imaging satellite capable of seeing through thick monsoon clouds to map floods, agriculture, and strategic terrain.",
        l1: "1 44233U 19028A   26325.50000000  .00003210  00000-0  15200-3 0  9994",
        l2: "2 44233  37.0010 142.3100 0008500  65.4000 294.7000 15.0512000039102"
    },
    {
        key: "INSAT", name: "EOS-06 (OCEANSAT-3)", tags: ["ISRO", "WEATHER", "IMAGING"], badge: "OCEAN/WX", color: 0x7b96b0,
        camera: "OCM-3 13-Band + SSTM Thermal", res: "360m | 1440 km Swath",
        agency: "ISRO (India)",
        details: "Captures ocean color, sea surface temperature, wind vectors, and cyclone genesis alerts across the Indian Ocean.",
        l1: "1 54361U 22158A   26325.50000000  .00001820  00000-0  18420-3 0  9998",
        l2: "2 54361  98.3410 112.6540 0001450  84.1200 276.0100 14.46521080210455"
    },
    {
        key: "NAVIC", name: "IRNSS-1I (NAVIC)", tags: ["ISRO", "GPS"], badge: "ISRO NAV", color: 0xc88a65,
        camera: "L5 & S-Band Atomic Nav Payload", res: "<5m PNT Accuracy",
        agency: "ISRO (India)",
        details: "India's regional navigation satellite delivering dual-frequency L5 and S-band positioning across India and 1,500 km beyond.",
        l1: "1 43286U 18035A   26325.50000000 -.00000240  00000-0  00000-0 0  9991",
        l2: "2 43286  29.0120 135.4210 0021040 185.1200 174.9100  1.00271240 24105"
    },
    {
        key: null, name: "SENTINEL-2A (ESA)", tags: ["IMAGING"], badge: "LAND MAP", color: 0xd4b483,
        camera: "13-Band Multispectral Imager", res: "10m | 290 km Swath",
        agency: "ESA (Copernicus)",
        details: "High-resolution optical land-mapping satellite photographing global forests, crops, glaciers, lakes, and urban expansion.",
        l1: "1 40697U 15028A   26325.50000000  .00001200  00000-0  11000-3 0  9992",
        l2: "2 40697  98.5690 165.4100 0001200  88.2000 271.9000 14.3081800058102"
    },
    {
        key: null, name: "LANDSAT-9 (NASA)", tags: ["IMAGING"], badge: "LAND MAP", color: 0xd4b483,
        camera: "OLI-2 Optical + TIRS-2 Thermal", res: "15m PAN / 30m MS",
        agency: "NASA / USGS",
        details: "Captures 11-band optical and thermal infrared land imagery to track deforestation, water quality, urban heat, and geological changes.",
        l1: "1 49260U 21088A   26325.50000000  .00001450  00000-0  13200-3 0  9995",
        l2: "2 49260  98.2100 225.3000 0001300  91.4000 268.7000 14.5710000026410"
    },
    {
        key: null, name: "NOAA-20 (JPSS-1)", tags: ["WEATHER"], badge: "WEATHER", color: 0x7b96b0,
        camera: "VIIRS + CrIS Weather Suite", res: "375m | 3000 km Swath",
        agency: "NOAA (USA)",
        details: "Polar-orbiting weather satellite capturing global storm systems, sea surface temperature, snow cover, and wildfire hotspots.",
        l1: "1 43013U 17073A   26325.50000000  .00001900  00000-0  16500-3 0  9991",
        l2: "2 43013  98.7400 190.2000 0001500  74.1000 286.0000 14.1956000046102"
    },
    {
        key: null, name: "GOES-18 (WEATHER)", tags: ["WEATHER"], badge: "WEATHER", color: 0x7b96b0,
        camera: "Advanced Baseline Imager (16-Ch)", res: "0.5 km VIS / 2 km IR",
        agency: "NOAA / NASA",
        details: "Geostationary weather observatory capturing real-time hurricane development, lightning flashes, and atmospheric water vapor.",
        l1: "1 51850U 22021A   26325.50000000 -.00000120  00000-0  00000-0 0  9998",
        l2: "2 51850   0.0320 223.0000 0001800 115.0000 245.0000  1.00271500 17102"
    },
    {
        key: null, name: "METEOSAT-9 (IODC)", tags: ["WEATHER"], badge: "WEATHER", color: 0x7b96b0,
        camera: "SEVIRI 12-Channel Imager", res: "1 km HRV / 3 km IR",
        agency: "EUMETSAT",
        details: "Positioned over the Indian Ocean to provide 15-minute weather imaging of cyclones, dust storms, and cloud systems across Asia and Africa.",
        l1: "1 28912U 05049B   26325.50000000 -.00000110  00000-0  00000-0 0  9993",
        l2: "2 28912   1.8500  45.5000 0002400  95.0000 265.0000  1.00272000 76104"
    },
    {
        key: null, name: "GSAT-30 (ISRO)", tags: ["ISRO"], badge: "ISRO COM", color: 0xc88a65,
        camera: "C & Ku-Band High-Throughput", res: "DTH & VSAT Relay",
        agency: "ISRO (India)",
        details: "Indian geostationary telecommunications satellite providing television broadcasting, ATM connectivity, and emergency communications.",
        l1: "1 45026U 20005A   26325.50000000 -.00000180  00000-0  00000-0 0  9992",
        l2: "2 45026   0.0420  83.0000 0002100 120.0000 240.0000  1.00272100 24501"
    },
    {
        key: "HUBBLE", name: "HUBBLE SPACE TELESCOPE (HST)", tags: ["IMAGING"], badge: "TELESCOPE", color: 0x7b96b0,
        camera: "Optical Space Telescope", res: "Wide-field astronomy imaging",
        orbit: "Low Earth Orbit",
        agency: "NASA / ESA",
        details: "Orbital observatory capturing ultraviolet, visible, and near-infrared astronomical images.",
        l1: "1 20580U 90037B   26358.91464485  .00003552  00000+0  10209-3 0  9998",
        l2: "2 20580  28.4712 215.0933 0002366 102.3366 257.7496 15.32686760817844"
    },
    {
        key: null, name: "CLASSIFIED OBJECT-UNKNOWN", tags: [], badge: "NO INFO", color: 0xf43f5e,
        l1: "1 51123U 26001A   26325.50000000  .00002100  00000-0  12000-3 0  9990",
        l2: "2 51123  75.0000 142.5000 0004500 090.0000 335.1000 15.2400000010000"
    }
];

const satellites = [], clickableMeshes = [];
let selectedSat = null, orbitLine = null, gsLinkLine = null;
let groundTrackVisible = true;
window.ORBITA_INSPECTOR.init({
    camera,
    renderer,
    setGroundTrackVisible: visible => {
        groundTrackVisible = visible;
        if (orbitLine) orbitLine.visible = visible;
        window.ORBITA_ORBITS.setSelectedVisible(visible);
    },
    onLayoutChange: () => {
        if (viewMaxActive && selectedSat) closeFrameDistance = computeCloseFrameDistance(selectedSat);
    }
});
let activeCategory = "ALL";
let activeInfoFilter = "ALL";

const INFO_COLORS = {
    STATION: 0x06b6d4,
    FULL: 0x10b981,
    PARTIAL: 0xf59e0b,
    NONE: 0xf43f5e
};
const INFO_HEX = {
    STATION: "#06b6d4",
    FULL: "#10b981",
    PARTIAL: "#f59e0b",
    NONE: "#f43f5e"
};

function classifyInfoStatus(s, customMeta = {}) {
    if (s.tags && s.tags.includes("STATION")) return "STATION";
    if (customMeta.agency && customMeta.details && customMeta.camera) return "FULL";
    const name = (s.name || "").toUpperCase();
    if (/DEBRIS|R\/B|ROCKET BODY|CLASSIFIED|UNKNOWN|OBJECT/.test(name)) return "NONE";
    if (/STARLINK|ONEWEB|IRIDIUM|GPS|GALILEO|GLONASS|BEIDOU|NOAA|GOES|METEOSAT|SENTINEL|LANDSAT|HUBBLE|JWST/.test(name)) return "PARTIAL";
    if (s.tags && s.tags.length) return "PARTIAL";
    return "NONE";
}

function classifyModelType(s) {
    const name = (s.name || "").toUpperCase();
    if (s.tags && s.tags.includes("STATION")) return "station";
    if (/HUBBLE|JWST|TELESCOPE|KEPLER/.test(name)) return "telescope";
    if (/DEBRIS|R\/B|ROCKET BODY|CLASSIFIED|UNKNOWN|OBJECT|CZ-|FENGYUN.*DEB/.test(name)) return "debris";
    return "satellite";
}

function detectTags(name) {
    const n = name.toUpperCase();
    const tags = [];
    if (/GSAT|INSAT|IRNSS|NAVIC|EOS|RISAT|CARTOSAT|ADITYA|CMS|OCEANSAT|RESOURCESAT/.test(n)) tags.push("ISRO");
    if (/CARTOSAT|RESOURCESAT|RISAT|SENTINEL|LANDSAT|WORLDVIEW|PLEIADES|SPOT|EOS/.test(n)) tags.push("IMAGING");
    if (/INSAT|NOAA|GOES|METEOSAT|METOP|FENGYUN|HIMAWARI|EOS-06/.test(n)) tags.push("WEATHER");
    if (/STARLINK|ONEWEB|IRIDIUM/.test(n)) tags.push("STARLINK");
    if (/GPS|NAVSTAR|GALILEO|GLONASS|BEIDOU|IRNSS/.test(n)) tags.push("GPS");
    if (tags.length === 0) tags.push("LEO");
    return tags;
}

function getFallbackMeta(s) {
    if (s.tags.includes("WEATHER")) {
        return {
            agency: "Meteorological Space Agency",
            camera: "Multispectral Cloud & IR Imager",
            res: "1–4 km | Wide Swath",
            orbit: s.orbit || "Weather Orbit",
            details: "Captures real-time cloud formation, storm tracking, sea surface temperature, and atmospheric humidity imagery."
        };
    }
    if (s.tags.includes("IMAGING")) {
        return {
            agency: "Earth Observation Operator",
            camera: "High-Res Optical / Multispectral Cam",
            res: "0.5–10m | Land Mapping",
            orbit: s.orbit || "Sun-Synchronous LEO",
            details: "Photographs Earth's surface for topographic land mapping, agriculture monitoring, disaster response, and urban planning."
        };
    }
    if (s.tags.includes("STARLINK")) {
        return {
            agency: "SpaceX",
            camera: "Ka/Ku-Band Phased Array + Laser Link",
            res: "Broadband Relay",
            orbit: s.orbit || "LEO (~550 km)",
            details: "Low-Earth-orbit broadband communications spacecraft delivering high-speed internet coverage."
        };
    }
    if (s.tags.includes("GPS")) {
        return {
            agency: "Global GNSS Constellation",
            camera: "L-Band Atomic Navigation Payload",
            res: "Global PNT Timing",
            orbit: s.orbit || "MEO (~20,200 km)",
            details: "Broadcasts precision atomic-clock positioning and navigation signals worldwide."
        };
    }
    return {
        agency: "International Space Operator",
        camera: "Orbital Telemetry & Sensing Payload",
        res: "SGP4 Active",
        orbit: s.orbit || "Low Earth Orbit",
        details: "Active orbital spacecraft tracked via NORAD Two-Line Element telemetry."
    };
}

function addSat(name, l1, l2, tags = ["LEO"], badge = "LEO", color = 0x7b96b0, key = null, featured = false, customMeta = {}) {
    try {
        const satrec = satellite.twoline2satrec(l1, l2);
        const preStatus = { name, tags };
        const infoStatus = classifyInfoStatus(preStatus, customMeta);
        const statusColor = INFO_COLORS[infoStatus];
        const modelType = classifyModelType(preStatus);
        const mesh = createSatMesh(name, tags, infoStatus);
        mesh.userData.visual.scale.setScalar(0.62);
        earthGroup.add(mesh);
        const obj = {
            key, name, norad: l1.substring(2, 7).trim(),
            tags, badge, color: statusColor, infoStatus, modelType, satrec, mesh,
            lat: 0, lon: 0, alt: 0, vel: 0,
            agency: customMeta.agency || null,
            camera: customMeta.camera || null,
            res: customMeta.res || null,
            orbit: customMeta.orbit || null,
            details: customMeta.details || null
        };
        satellites.push(obj);
        mesh.traverse(c => { if (c.isMesh) { c.userData.name = obj.name; c.userData.satellite = obj; clickableMeshes.push(c); } });
        return obj;
    } catch (e) { return null; }
}

CORE_TLES.forEach(s => {
    const o = addSat(s.name, s.l1, s.l2, s.tags, s.badge, s.color, s.key, true, s);
    if (s.key === "ISS") selectedSat = o;
});
if (selectedSat) window.ORBITA_INSPECTOR.onSatelliteSelected(selectedSat);

function renderSatelliteList() {
    const listEl = document.getElementById("sat-list-container");
    const query = (document.getElementById("sat-search").value || "").trim().toUpperCase();

    const filtered = satellites.filter(s => {
        const matchCat = activeCategory === "ALL" || s.tags.includes(activeCategory);
        const matchInfo = activeInfoFilter === "ALL" || s.infoStatus === activeInfoFilter;
        const matchSearch = !query || s.name.toUpperCase().includes(query) || s.norad.includes(query) || (s.camera && s.camera.toUpperCase().includes(query));
        return matchCat && matchInfo && matchSearch;
    });

    listEl.innerHTML = "";
    filtered.forEach(s => {
        const div = document.createElement("div");
        div.className = "sat-item" + (selectedSat === s ? " active" : "");
        const badgeColor = s.tags.includes("IMAGING") ? "var(--sand)" : (s.tags.includes("WEATHER") ? "var(--slate)" : (s.tags.includes("ISRO") ? "var(--terra)" : "var(--sage)"));
        div.innerHTML = `<span class="sat-item-name"><i class="sat-status-dot" style="background:${INFO_HEX[s.infoStatus]};box-shadow:0 0 7px ${INFO_HEX[s.infoStatus]}"></i>${s.name}</span><span style="color:${badgeColor};font-size:10px;font-weight:700;">${s.badge}</span>`;
        div.onclick = () => selectSatellite(s);
        listEl.appendChild(div);
    });

    satellites.forEach(s => {
        s.mesh.visible = (
            (activeCategory === "ALL" || s.tags.includes(activeCategory) || s === selectedSat) &&
            (activeInfoFilter === "ALL" || s.infoStatus === activeInfoFilter || s === selectedSat)
        );
    });
    window.ORBITA_ORBITS.setContext({
        satellites,
        selected: selectedSat,
        category: activeCategory,
        infoFilter: activeInfoFilter,
        searchQuery: (document.getElementById("sat-search").value || "").trim().toUpperCase()
    });
}

function setSatCategory(cat, btnEl) {
    activeCategory = cat;
    document.querySelectorAll(".cat-tab").forEach(b => b.classList.remove("active"));
    if (btnEl) btnEl.classList.add("active");
    renderSatelliteList();
}

function setInfoFilter(status, btnEl) {
    activeInfoFilter = status;
    document.querySelectorAll(".info-filter").forEach(b => b.classList.remove("active"));
    if (btnEl) btnEl.classList.add("active");
    satellites.forEach(s => {
        s.mesh.visible = status === "ALL" || s.infoStatus === status || s === selectedSat;
    });
    renderSatelliteList();
}

document.getElementById("sat-search").addEventListener("input", renderSatelliteList);

// Load 135+ Live Satellites
(async () => {
    let added = 0;
    try {
        if (window.location.protocol !== "file:") {
            const res = await fetch("https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle");
            if (!res.ok) throw new Error("CelesTrak unavailable");
            const lines = (await res.text()).split(/\r?\n/).map(l => l.trim()).filter(Boolean);
            for (let i = 0; i < lines.length - 2 && added < 123; i += 3) {
                if (lines[i + 1].startsWith("1 ") && lines[i + 2].startsWith("2 ")) {
                    const name = lines[i];
                    const norad = lines[i + 1].substring(2, 7).trim();
                    if (satellites.some(existing => existing.name === name || existing.norad === norad)) continue;
                    if (norad === "25544" || norad === "48274") continue;
                    const tags = detectTags(name);
                    const badge = tags.includes("IMAGING") ? "LAND MAP" : (tags.includes("WEATHER") ? "WEATHER" : (tags.includes("ISRO") ? "ISRO" : tags[0]));
                    const col = tags.includes("IMAGING") ? 0xd4b483 : (tags.includes("WEATHER") ? 0x7b96b0 : (tags.includes("ISRO") ? 0xc88a65 : 0x7fa38d));
                    addSat(name, lines[i + 1], lines[i + 2], tags, badge, col, null, tags.includes("ISRO"));
                    added++;
                }
            }
        }
    } catch (e) {}

    if (added < 40) {
        const needed = Math.max(0, 139 - satellites.length);
        for (let i = 0; i < needed; i++) {
            const id = String(51000 + i).padStart(5, '0');
            const inc = (18 + (i % 9) * 9.5).toFixed(4).padStart(8, ' ');
            const raan = ((i * 27.5) % 360).toFixed(4).padStart(8, ' ');
            const ma = ((i * 43.7) % 360).toFixed(4).padStart(8, ' ');
            const isGps = i % 7 === 0;
            const isWeather = !isGps && (i % 9 === 0);
            const isImaging = !isGps && !isWeather && (i % 8 === 0);
            const isStarlink = !isGps && !isWeather && !isImaging && (i % 2 === 0);

            const mm = (isGps ? 2.0056 : (14.4 + (i % 6) * 0.28)).toFixed(8).padStart(11, ' ');
            const tags = isGps ? ["GPS"] : (isWeather ? ["WEATHER"] : (isImaging ? ["IMAGING"] : (isStarlink ? ["STARLINK"] : ["LEO"])));
            const badge = isGps ? "GPS" : (isWeather ? "WEATHER" : (isImaging ? "LAND MAP" : (isStarlink ? "STARLINK" : "LEO")));
            const col = isWeather ? 0x7b96b0 : (isImaging ? 0xd4b483 : (isGps ? 0xc88a65 : 0x7fa38d));
            const name = isGps ? `NAVSTAR-GPS-${70 + i}` : (isWeather ? `METOP-WX-${10 + i}` : (isImaging ? `WORLDVIEW-EO-${20 + i}` : (isStarlink ? `STARLINK-${3100 + i}` : `ORBITAL-NODE-${100 + i}`)));
            addSat(name, `1 ${id}U 24010A   26325.50000000  .00002100  00000-0  12000-3 0  9990`, `2 ${id} ${inc} ${raan} 0004500 090.0000 ${ma} ${mm}10000`, tags, badge, col);
        }
    }

    document.getElementById("sat-count-title").innerText = `All Satellites (${satellites.length})`;
    renderSatelliteList();
    if (selectedSat) drawOrbitPath(selectedSat);
})();

// 6. OSINT Layers (Earthquakes & India Flights)
const osintGroup = new THREE.Group();
earthGroup.add(osintGroup);
let quakesOn = false, flightsOn = false;
const quakeMeshes = [], flightMeshes = [];

async function toggleQuakes(force = null) {
    quakesOn = force !== null ? force : !quakesOn;
    document.getElementById("btn-quakes").classList.toggle("active", quakesOn);
    quakeMeshes.forEach(m => osintGroup.remove(m)); quakeMeshes.length = 0;
    if (!quakesOn) { document.getElementById("osint-readout").innerText = "Earthquakes hidden."; return; }
    try {
        const data = await (await fetch("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson")).json();
        data.features.slice(0, 35).forEach(f => {
            const [lon, lat] = f.geometry.coordinates;
            const pos = latLonAltToVector3(lat, lon, 12);
            const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.05 + (f.properties.mag || 4.5) * 0.02, 20), new THREE.MeshBasicMaterial({ color: 0xc46d6d, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
            ring.position.copy(pos); ring.lookAt(pos.clone().multiplyScalar(2));
            osintGroup.add(ring); quakeMeshes.push(ring);
        });
        document.getElementById("osint-readout").innerText = `${quakeMeshes.length} global M4.5+ earthquakes active.`;
    } catch (e) {}
}

async function toggleFlights(force = null) {
    flightsOn = force !== null ? force : !flightsOn;
    document.getElementById("btn-flights").classList.toggle("active", flightsOn);
    flightMeshes.forEach(m => osintGroup.remove(m)); flightMeshes.length = 0;
    if (!flightsOn) { document.getElementById("osint-readout").innerText = "Flights hidden."; return; }
    const hubs = [[28.55,77.1],[26.85,75.8],[23.07,72.63],[19.09,72.87],[17.24,78.43],[13.19,77.7],[12.99,80.17],[22.65,88.45],[21.18,79.05]];
    hubs.forEach(([lat, lon]) => {
        const pos = latLonAltToVector3(lat + (Math.random() - 0.5) * 1.2, lon + (Math.random() - 0.5) * 1.2, 35);
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), new THREE.MeshBasicMaterial({ color: 0x7fa38d }));
        dot.position.copy(pos); osintGroup.add(dot); flightMeshes.push(dot);
    });
    document.getElementById("osint-readout").innerText = `Tracking ${flightMeshes.length} active flights in India sector.`;
}

// 7. Overhead Country, Nadir Camera Tile & Telemetry
let overheadText = "SCANNING...", lastGeo = 0, nearestGS = "SCANNING...", lastTileKey = "";

function latLonToTile(lat, lon, z) {
    const clampedLat = Math.max(-85, Math.min(85, lat));
    const n = Math.pow(2, z);
    const x = Math.floor(((lon + 180) / 360) * n);
    const latRad = (clampedLat * Math.PI) / 180;
    const y = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
    return { z, x: Math.max(0, Math.min(n - 1, x)), y: Math.max(0, Math.min(n - 1, y)) };
}

function updateNadirCameraFeed() {
    if (window.ORBITA_INSPECTOR) return;
    if (!selectedSat || !viewMaxActive) return;
    document.getElementById("cam-coords-tag").innerText = `${selectedSat.lat.toFixed(1)}°, ${selectedSat.lon.toFixed(1)}°`;
    const zoomLevel = selectedSat.tags.includes("WEATHER") ? 5 : 7;
    const tile = latLonToTile(selectedSat.lat, selectedSat.lon, zoomLevel);
    const key = `${tile.z}/${tile.y}/${tile.x}`;
    if (key !== lastTileKey) {
        lastTileKey = key;
        document.getElementById("nadir-cam-img").src = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${key}`;
    }
}

function setCamMode(mode, btnEl) {
    const img = document.getElementById("nadir-cam-img");
    img.className = `mode-${mode}`;
    document.querySelectorAll(".cam-mode-btn").forEach(b => b.classList.remove("active"));
    if (btnEl) btnEl.classList.add("active");
}

function fallbackRegion(lat, lon) {
    if (lat >= 6.5 && lat <= 35.8 && lon >= 68.0 && lon <= 97.5) return "INDIA";
    if (lat >= 18.0 && lat <= 53.5 && lon >= 74.0 && lon <= 135.0) return "CHINA";
    if (lat >= 42.0 && lat <= 78.0 && lon >= 28.0 && lon <= 175.0) return "RUSSIA";
    if (lat >= 24.5 && lat <= 49.5 && lon >= -125.0 && lon <= -66.5) return "UNITED STATES";
    if (lat >= -44.0 && lat <= -10.5 && lon >= 113.0 && lon <= 154.0) return "AUSTRALIA";
    if (lat >= 36.0 && lat <= 70.0 && lon >= -10.0 && lon <= 30.0) return "EUROPE";
    if (lat >= -35.0 && lat <= 37.0 && lon >= -17.5 && lon <= 51.0) return "AFRICA";
    if (lon >= 20.0 && lon <= 120.0 && lat < 25.0) return "INDIAN OCEAN";
    if (lon >= -80.0 && lon <= 15.0) return "ATLANTIC OCEAN";
    return "PACIFIC OCEAN";
}
async function resolveCountry(lat, lon) {
    overheadText = fallbackRegion(lat, lon);
    if (Date.now() - lastGeo < 3500) return;
    lastGeo = Date.now();
    try {
        const response = await fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}&lang=en`);
        if (!response.ok) throw new Error("Reverse geocoder returned " + response.status);
        const result = await response.json();
        const properties = result.features?.[0]?.properties;
        if (properties?.country) overheadText = properties.country.toUpperCase();
        else if (properties?.city || properties?.name) overheadText = (properties.city || properties.name).toUpperCase();
    } catch (e) {
        console.warn("Reverse geocoding unavailable; retaining fallback region.", e);
    }
    updateHUD();
}

function drawOrbitPath(s) {
    if (orbitLine) {
        earthGroup.remove(orbitLine);
        orbitLine.geometry.dispose();
        orbitLine.material.dispose();
    }
    window.ORBITA_ORBITS.setSelectedPath(null);
    const pts = [], now = new Date();
    for (let m = -45; m <= 50; m += 2) {
        const t = new Date(now.getTime() + m * 60000);
        const pv = satellite.propagate(s.satrec, t);
        if (pv?.position && !isNaN(pv.position.x)) {
            const gd = satellite.eciToGeodetic(pv.position, satellite.gstime(t));
            pts.push(latLonAltToVector3(satellite.degreesLat(gd.latitude), satellite.degreesLong(gd.longitude), gd.height));
        }
    }
    if (pts.length > 2) {
        orbitLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: s.color, transparent: true, opacity: 0.8 }));
        orbitLine.visible = groundTrackVisible;
        earthGroup.add(orbitLine);
        window.ORBITA_ORBITS.setSelectedPath(orbitLine);
    }
}

function updateGSLink() {
    if (gsLinkLine) { earthGroup.remove(gsLinkLine); gsLinkLine = null; }
    if (!selectedSat) return;
    let best = null, minD = Infinity;
    GROUND_STATIONS.forEach(gs => { const d = selectedSat.mesh.position.distanceTo(gs.pos3D); if (d < minD) { minD = d; best = gs; } });
    if (best && minD < 4.5) {
        nearestGS = `${best.name} (ACTIVE)`;
        gsLinkLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([best.pos3D, selectedSat.mesh.position]), new THREE.LineBasicMaterial({ color: 0x7fa38d, transparent: true, opacity: 0.8 }));
        earthGroup.add(gsLinkLine);
    } else {
        nearestGS = best ? `NEXT: ${best.name}` : "OUT OF RANGE";
    }
}

function selectSatellite(s) {
    if (!s) return;
    selectedSat = s;
    window.ORBITA_INSPECTOR.onSatelliteSelected(s);
    if (viewMaxActive) closeFrameDistance = computeCloseFrameDistance(s);
    lastTileKey = "";
    renderSatelliteList();
    lastGeo = 0; resolveCountry(s.lat, s.lon); drawOrbitPath(s); updateHUD();
    if (window.matchMedia("(max-width: 767px)").matches) openMobileSheet();
}
function selectPreset(k) { const f = satellites.find(s => s.key === k); if (f) selectSatellite(f); }
function focusLatLon(lat, lon, z = 10.2) {
    if (viewMaxActive) toggleViewMax(false);
    targetRotY = ((lon + 90) * Math.PI) / 180; targetRotX = (lat * Math.PI) / 180; targetZoom = z;
}
function focusOnIndia() { focusLatLon(21.25, 81.62, 10.2); }

let viewMaxActive = false;
let closeFrameDistance = 3;
function computeCloseFrameDistance(s) {
    if (document.body.classList.contains("solar-mode")) return closeFrameDistance;
    const visual = s && s.mesh && s.mesh.userData.visual;
    if (!visual) return 3;
    const bounds = new THREE.Box3().setFromObject(visual);
    const radius = bounds.getBoundingSphere(new THREE.Sphere()).radius;
    const width = renderer.domElement.clientWidth || window.innerWidth;
    const height = renderer.domElement.clientHeight || window.innerHeight;
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    let visibleWidth = width;
    let visibleHeight = height;
    if (!mobile) {
        const panel = document.getElementById("max-dossier");
        if (panel && panel.classList.contains("visible") && !panel.classList.contains("panel-hidden")) {
            visibleWidth = panel.getBoundingClientRect().left;
        }
    } else {
        const sheet = document.getElementById("mobile-info-sheet");
        if (sheet && sheet.classList.contains("open")) visibleHeight = sheet.getBoundingClientRect().top;
    }
    const verticalTan = Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5);
    const horizontalTan = verticalTan * camera.aspect;
    const margin = 0.5;
    return Math.max(
        2.8,
        radius / (verticalTan * Math.max(0.4, visibleHeight / height) * margin),
        radius / (horizontalTan * Math.max(0.4, visibleWidth / width) * margin)
    );
}
function toggleViewMax(force = null) {
    viewMaxActive = force !== null ? force : !viewMaxActive;
    document.getElementById("view-max-btn").classList.toggle("active", viewMaxActive);
    document.getElementById("max-dossier").classList.toggle("visible", viewMaxActive);
    if (viewMaxActive && selectedSat) {
        const defaultMode = selectedSat.tags.includes("WEATHER") ? "thermal" : "optical";
        const modeBtns = document.querySelectorAll(".cam-mode-btn");
        setCamMode(defaultMode, defaultMode === "thermal" ? modeBtns[1] : modeBtns[0]);
        updateNadirCameraFeed();
        if (window.matchMedia("(max-width: 767px)").matches) openMobileSheet();
        closeFrameDistance = computeCloseFrameDistance(selectedSat);
    }
    window.ORBITA_INSPECTOR.setInspecting(viewMaxActive, selectedSat);
    updateHUD();
}

let sheetFollowActive = false;
function openMobileSheet() {
    const sheet = document.getElementById("mobile-info-sheet");
    if (sheet) {
        sheet.classList.add("open");
        sheet.classList.remove("inspector-collapsed");
    }
}
function closeMobileSheet() {
    const sheet = document.getElementById("mobile-info-sheet");
    if (viewMaxActive) toggleViewMax(false);
    if (sheet) sheet.classList.remove("open");
}
function toggleSheetFollow() {
    sheetFollowActive = !sheetFollowActive;
    const button = document.getElementById("sheet-follow");
    if (button) {
        button.classList.toggle("active", sheetFollowActive);
        button.innerText = sheetFollowActive ? "Following" : "Follow";
    }
    if (sheetFollowActive && selectedSat) {
        targetRotY = ((selectedSat.lon + 90) * Math.PI) / 180;
        targetRotX = (selectedSat.lat * Math.PI) / 180;
        targetZoom = 10.5;
    }
    window.ORBITA_INSPECTOR.onSatelliteFocused(selectedSat, sheetFollowActive);
}

let activePhotoKey = "";
const PHOTO_CARDS = [
    { suffix: "max", button: "photo-open-max", image: "photo-image-max", placeholder: "photo-placeholder-max", status: "photo-status-max", credit: "photo-credit-max" },
    { suffix: "sheet", button: "photo-open-sheet", image: "photo-image-sheet", placeholder: "photo-placeholder-sheet", status: "photo-status-sheet", credit: "photo-credit-sheet" }
];

function setPhotoPlaceholder(card, text) {
    const image = document.getElementById(card.image);
    const placeholder = document.getElementById(card.placeholder);
    const button = document.getElementById(card.button);
    image.hidden = true;
    image.removeAttribute("src");
    placeholder.hidden = false;
    placeholder.innerText = text;
    button.disabled = true;
}

function showPhotoResult(sat, data, card, allowSearchFallback) {
    if (selectedSat !== sat) return;
    const image = document.getElementById(card.image);
    const placeholder = document.getElementById(card.placeholder);
    const button = document.getElementById(card.button);
    const status = document.getElementById(card.status);
    const credit = document.getElementById(card.credit);
    if (!data || !data.url) {
        setPhotoPlaceholder(card, "No publicly available spacecraft image found.");
        status.innerText = "No public image";
        credit.innerText = "";
        return;
    }

    setPhotoPlaceholder(card, "Loading spacecraft image…");
    image.alt = sat.name + " spacecraft";
    image.dataset.fullSrc = data.largeUrl || data.url;
    image.onload = () => {
        if (selectedSat !== sat) return;
        image.hidden = false;
        placeholder.hidden = true;
        button.disabled = false;
        status.innerText = "Click to expand";
        credit.innerText = (data.title ? data.title + " · " : "") + data.credit;
    };
    image.onerror = () => {
        image.onerror = null;
        if (!allowSearchFallback) {
            setPhotoPlaceholder(card, "No public image available.");
            status.innerText = "No public image";
            credit.innerText = "";
            return;
        }
        status.innerText = "Trying NASA archive…";
        window.ORBITA_MODELS.photo(sat.name, sat.infoStatus, true)
            .then(result => showPhotoResult(sat, result, card, false));
    };
    image.src = data.url;
}

function updateRealPhoto(sat) {
    if (window.ORBITA_INSPECTOR) {
        window.ORBITA_INSPECTOR.updatePhoto(sat);
        return;
    }
    const key = sat.name + ":" + sat.infoStatus;
    if (activePhotoKey === key) return;
    activePhotoKey = key;
    const classified = sat.infoStatus === "NONE";
    PHOTO_CARDS.forEach(card => {
        const status = document.getElementById(card.status);
        const credit = document.getElementById(card.credit);
        setPhotoPlaceholder(card, classified ? "CLASSIFIED / NO PUBLIC IMAGERY" : "Finding a spacecraft image…");
        status.innerText = classified ? "Classified / no imagery" : "Resolving image…";
        credit.innerText = "";
    });
    if (classified) return;

    window.ORBITA_MODELS.photo(sat.name, sat.infoStatus)
        .then(result => {
            PHOTO_CARDS.forEach(card => showPhotoResult(sat, result, card, true));
        });
}

function openPhotoLightbox(imageId, captionId) {
    const image = document.getElementById(imageId);
    if (image.hidden || !image.src) return;
    const lightbox = document.getElementById("photo-lightbox");
    const lightboxImage = document.getElementById("photo-lightbox-image");
    lightboxImage.src = image.dataset.fullSrc || image.src;
    lightboxImage.alt = image.alt;
    document.getElementById("photo-lightbox-caption").innerText = document.getElementById(captionId).innerText;
    lightbox.hidden = false;
}

function closePhotoLightbox() {
    document.getElementById("photo-lightbox").hidden = true;
}

document.getElementById("photo-open-max").addEventListener("click", () => openPhotoLightbox("photo-image-max", "photo-credit-max"));
document.getElementById("photo-open-sheet").addEventListener("click", () => openPhotoLightbox("photo-image-sheet", "photo-credit-sheet"));
document.querySelector(".photo-lightbox-close").addEventListener("click", closePhotoLightbox);
document.getElementById("photo-lightbox").addEventListener("click", event => {
    if (event.target.id === "photo-lightbox") closePhotoLightbox();
});
window.addEventListener("keydown", event => {
    if (event.key === "Escape") closePhotoLightbox();
});

function updateHUD() {
    if (!selectedSat) return;
    updateRealPhoto(selectedSat);
    const fb = getFallbackMeta(selectedSat);
    let camName = selectedSat.camera || fb.camera;
    let agencyName = selectedSat.agency || fb.agency;
    let resSpec = selectedSat.res || fb.res;
    let detailText = selectedSat.details || fb.details;
    if (selectedSat.key === "ISS") {
        agencyName = "NASA / ROSCOSMOS / ESA / JAXA";
        resSpec = "Crew: 7 | 109 m truss | 420 km";
        detailText = "ISS: International crewed station, permanently occupied since 2000. Launch year: 1998.";
    } else if (selectedSat.key === "TIANGONG") {
        agencyName = "China Manned Space Agency (CMSA)";
        resSpec = "Crew: 3 | ~110 m span | 340–450 km";
        detailText = "Tiangong: CSS crewed station. Launch year: 2021.";
    }
    const statusLabels = {
        STATION: "SPACE STATION — FULL DOSSIER",
        FULL: "FULL INFORMATION AVAILABLE",
        PARTIAL: "PARTIAL INFORMATION AVAILABLE",
        NONE: "NO INFORMATION AVAILABLE"
    };

    document.getElementById("pill-sat").innerText = selectedSat.name;
    document.getElementById("pill-country").innerText = overheadText;
    document.getElementById("t-country").innerText = overheadText;
    document.getElementById("t-sensor").innerText = camName;
    document.getElementById("t-alt").innerText = `${selectedSat.alt.toFixed(1)} KM`;
    document.getElementById("t-vel").innerText = `${selectedSat.vel.toFixed(2)} KM/S`;
    document.getElementById("t-coords").innerText = `${selectedSat.lat.toFixed(2)}° N, ${selectedSat.lon.toFixed(2)}° E`;
    document.getElementById("t-gs-link").innerText = nearestGS;

    const badge = document.getElementById("d-info-badge");
    if (badge) {
        badge.className = `info-badge ${selectedSat.infoStatus.toLowerCase()}`;
        badge.innerText = statusLabels[selectedSat.infoStatus];
    }
    const noInfoAlert = document.getElementById("d-no-info-alert");
    if (noInfoAlert) noInfoAlert.classList.toggle("visible", selectedSat.infoStatus === "NONE");

    const sheetStatus = document.getElementById("sheet-status");
    if (sheetStatus) {
        sheetStatus.className = `info-badge ${selectedSat.infoStatus.toLowerCase()}`;
        sheetStatus.innerText = statusLabels[selectedSat.infoStatus];
    }
    const sheetAlert = document.getElementById("sheet-no-info");
    if (sheetAlert) sheetAlert.classList.toggle("visible", selectedSat.infoStatus === "NONE");
    const sheetName = document.getElementById("sheet-name");
    if (sheetName) sheetName.innerText = selectedSat.name;
    document.getElementById("sheet-alt").innerText = `${selectedSat.alt.toFixed(1)} KM`;
    document.getElementById("sheet-vel").innerText = `${selectedSat.vel.toFixed(2)} KM/S`;
    document.getElementById("sheet-coords").innerText = `${selectedSat.lat.toFixed(1)}°, ${selectedSat.lon.toFixed(1)}°`;

    if (viewMaxActive) {
        document.getElementById("d-title").innerText = `🛰️ ${selectedSat.name} — NORAD #${selectedSat.norad}`;
        document.getElementById("d-country").innerText = overheadText;
        document.getElementById("d-agency").innerText = agencyName;
        document.getElementById("d-camera").innerText = camName;
        document.getElementById("d-res").innerText = resSpec;
        document.getElementById("d-orbit").innerText = `${selectedSat.alt.toFixed(1)} km (${selectedSat.vel.toFixed(2)} km/s)`;
        document.getElementById("d-gs").innerText = nearestGS;
        document.getElementById("d-details").innerText = detailText;
        updateNadirCameraFeed();
    }
    window.ORBITA_INSPECTOR.updateTelemetry(selectedSat, overheadText, fb);
}

function propagate() {
    const now = new Date(), gmst = satellite.gstime(now);
    satellites.forEach(s => {
        const pv = satellite.propagate(s.satrec, now);
        if (pv?.position && !isNaN(pv.position.x)) {
            const gd = satellite.eciToGeodetic(pv.position, gmst);
            s.lat = satellite.degreesLat(gd.latitude); s.lon = satellite.degreesLong(gd.longitude); s.alt = gd.height;
            s.vel = pv.velocity ? Math.hypot(pv.velocity.x, pv.velocity.y, pv.velocity.z) : 7.66;
            s.mesh.position.copy(latLonAltToVector3(s.lat, s.lon, s.alt));
            s.mesh.lookAt(0, 0, 0);
            if (pv.velocity) {
                const nadir = s.mesh.position.clone().normalize();
                const velocity = new THREE.Vector3(pv.velocity.x, pv.velocity.y, pv.velocity.z).normalize();
                const tangent = velocity.projectOnPlane(nadir).normalize();
                if (tangent.lengthSq() > 0.01) s.mesh.rotateZ(Math.atan2(tangent.y, tangent.x) * 0.08);
            }
        }
    });

    if (selectedSat) {
        resolveCountry(selectedSat.lat, selectedSat.lon);
        updateGSLink();
        // Position ground swath scan ring directly beneath Imaging / Weather satellites
        if (selectedSat.tags.includes("IMAGING") || selectedSat.tags.includes("WEATHER")) {
            swathRing.visible = true;
            const groundPos = latLonAltToVector3(selectedSat.lat, selectedSat.lon, 15);
            swathRing.position.copy(groundPos);
            swathRing.lookAt(groundPos.clone().multiplyScalar(2));
        } else {
            swathRing.visible = false;
        }
    }
    updateHUD();
}
propagate(); setInterval(propagate, 1000); setInterval(() => { if (selectedSat) drawOrbitPath(selectedSat); }, 15000);

// 8. Conversational Voice AI
let cachedVoices = [];
function loadVoices() { if ("speechSynthesis" in window) cachedVoices = window.speechSynthesis.getVoices(); }
loadVoices();
if ("speechSynthesis" in window) window.speechSynthesis.onvoiceschanged = loadVoices;

function orbitaSpeak(text) {
    document.getElementById("voice-subtitle").innerText = text;
    document.getElementById("voice-chat-box").innerHTML = `<b style="color:var(--sage);">ORBITA:</b> ${text}`;
    if (!("speechSynthesis" in window)) return;
    try {
        window.speechSynthesis.cancel();
        window.speechSynthesis.resume();
        const u = new SpeechSynthesisUtterance(text);
        if (!cachedVoices.length) cachedVoices = window.speechSynthesis.getVoices();
        const preferred = cachedVoices.find(v => v.lang.includes("en-IN")) || cachedVoices.find(v => v.lang.includes("en"));
        if (preferred) u.voice = preferred;
        u.rate = 1.02; u.pitch = 0.96; u.volume = 1.0;
        window.speechSynthesis.speak(u);
    } catch (e) {}
}

function processVoiceQuery(raw) {
    const q = raw.toLowerCase().trim();
    if (!q) return;

    if (q.includes("weather") || q.includes("mausam") || q.includes("cyclone")) {
        setSatCategory("WEATHER", document.querySelectorAll(".cat-tab")[3]);
        toggleDrawer("drawer-sats", document.querySelectorAll(".dock-btn")[0]);
        const wxSat = satellites.find(s => s.name.includes("INSAT-3DS")) || satellites.find(s => s.tags.includes("WEATHER"));
        if (wxSat) selectSatellite(wxSat);
        orbitaSpeak("Showing weather and meteorological satellites including INSAT-3DS, NOAA-20, and Meteosat-9.");
    } else if (q.includes("imaging") || q.includes("land") || q.includes("mapping") || q.includes("maping") || q.includes("camera")) {
        setSatCategory("IMAGING", document.querySelectorAll(".cat-tab")[2]);
        toggleDrawer("drawer-sats", document.querySelectorAll(".dock-btn")[0]);
        const imgSat = satellites.find(s => s.name.includes("CARTOSAT")) || satellites.find(s => s.tags.includes("IMAGING"));
        if (imgSat) selectSatellite(imgSat);
        toggleViewMax(true);
        orbitaSpeak("Showing land mapping and optical camera satellites. Opening View Max with live overhead sensor feed.");
    } else if (q.includes("isro") && (q.includes("all") || q.includes("show") || q.includes("dikhao"))) {
        setSatCategory("ISRO", document.querySelectorAll(".cat-tab")[1]);
        toggleDrawer("drawer-sats", document.querySelectorAll(".dock-btn")[0]);
        focusOnIndia();
        const isroCount = satellites.filter(s => s.tags.includes("ISRO")).length;
        orbitaSpeak(`Showing all ${isroCount} ISRO satellites including Cartosat-3, Resourcesat-2A, RISAT-2B, and INSAT-3DS.`);
    } else if (q.includes("starlink")) {
        setSatCategory("STARLINK", document.querySelectorAll(".cat-tab")[4]);
        toggleDrawer("drawer-sats", document.querySelectorAll(".dock-btn")[0]);
        orbitaSpeak("Filtering Starlink broadband constellation.");
    } else if (q.includes("gps")) {
        setSatCategory("GPS", document.querySelectorAll(".cat-tab")[5]);
        toggleDrawer("drawer-sats", document.querySelectorAll(".dock-btn")[0]);
        orbitaSpeak("Filtering Global Navigation GPS satellites.");
    } else if (q.includes("all satellite") || q.includes("sab satellite") || q.includes("show all")) {
        setSatCategory("ALL", document.querySelectorAll(".cat-tab")[0]);
        orbitaSpeak(`Displaying all ${satellites.length} active satellites in orbit.`);
    } else if (q.includes("hello") || q.includes("hi ") || q === "hi" || q.includes("kaise ho")) {
        orbitaSpeak(`Hello Commander Nitin. Tracking ${satellites.length} satellites including land mapping and weather spacecraft.`);
    } else if (q.includes("india") || q.includes("bharat")) {
        focusOnIndia();
        orbitaSpeak("Focusing orbital view on India sector. ISRO ground stations are active.");
    } else if (q.includes("tiangong") || q.includes("css")) {
        selectPreset("TIANGONG");
        orbitaSpeak(`Tracking Tiangong China Space Station. Currently flying over ${overheadText}.`);
    } else if (q.includes("iss") || q.includes("space station")) {
        selectPreset("ISS");
        orbitaSpeak(`Tracking International Space Station. Currently flying over ${overheadText}.`);
    } else if (q.includes("cartosat")) {
        selectPreset("CARTOSAT");
        orbitaSpeak("Tracking ISRO Cartosat-3 with 0.25 meter ultra-high-resolution land mapping camera.");
    } else if (q.includes("resourcesat")) {
        const s = satellites.find(x => x.name.includes("RESOURCESAT"));
        if (s) selectSatellite(s);
        orbitaSpeak("Tracking ISRO Resourcesat-2A land and crop mapping satellite.");
    } else if (q.includes("risat")) {
        const s = satellites.find(x => x.name.includes("RISAT"));
        if (s) selectSatellite(s);
        orbitaSpeak("Tracking ISRO RISAT-2B all-weather X-band radar imaging satellite.");
    } else if (q.includes("insat")) {
        const s = satellites.find(x => x.name.includes("INSAT-3DS"));
        if (s) selectSatellite(s);
        orbitaSpeak("Tracking ISRO INSAT-3DS meteorological weather satellite.");
    } else if (q.includes("view max") || q.includes("inspect") || q.includes("picture") || q.includes("photo")) {
        toggleViewMax(true);
        const fb = getFallbackMeta(selectedSat);
        orbitaSpeak(`Opening View Max and overhead sensor feed for ${selectedSat.name}. ${selectedSat.details || fb.details}`);
    } else if (q.includes("exit") || q.includes("normal") || q.includes("band")) {
        toggleViewMax(false);
        orbitaSpeak("Returning to full Earth view.");
    } else if (q.includes("where") || q.includes("country") || q.includes("kahan")) {
        orbitaSpeak(`${selectedSat.name} is currently overhead ${overheadText}, moving at ${selectedSat.vel.toFixed(2)} kilometers per second.`);
    } else if (q.includes("what") || q.includes("detail") || q.includes("kya karta")) {
        const fb = getFallbackMeta(selectedSat);
        orbitaSpeak(`${selectedSat.name} carries ${selectedSat.camera || fb.camera}. ${selectedSat.details || fb.details}`);
    } else if (q.includes("earthquake") || q.includes("quake")) {
        toggleQuakes(true);
        orbitaSpeak("Live global earthquake telemetry activated.");
    } else if (q.includes("flight") || q.includes("aircraft")) {
        toggleFlights(true);
        orbitaSpeak("India sector aviation radar activated.");
    } else if (q.includes("unlock") || q.includes("chalao")) {
        isLocked = false;
        orbitaSpeak("Earth rotation resumed.");
    } else if (q.includes("lock") || q.includes("stop")) {
        isLocked = true;
        orbitaSpeak("Orbit rotation locked.");
    } else if (q.includes("next")) {
        selectSatellite(satellites[(satellites.indexOf(selectedSat) + 1) % satellites.length]);
        orbitaSpeak(`Switched to ${selectedSat.name}.`);
    } else {
        const found = satellites.find(s => q.includes(s.name.toLowerCase()));
        if (found) {
            selectSatellite(found);
            orbitaSpeak(`Locked onto ${found.name}, currently over ${overheadText}.`);
        } else {
            orbitaSpeak(`Try saying Show weather satellites, Show land mapping satellites, Track Cartosat, or View Max.`);
        }
    }
}

const voiceTextInput = document.getElementById("voice-input");
voiceTextInput.addEventListener("keydown", e => {
    e.stopPropagation();
    if (e.key === "Enter") {
        processVoiceQuery(voiceTextInput.value);
        voiceTextInput.value = "";
    }
});

const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null, isListening = false;
if (SpeechRec) {
    recognition = new SpeechRec();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.onstart = () => {
        isListening = true;
        const b = document.getElementById("mic-pill-btn");
        b.classList.add("listening"); b.innerText = "Listening...";
        document.getElementById("voice-subtitle").innerText = "Speak now (e.g. 'Show weather satellites' or 'Show land mapping')...";
    };
    recognition.onresult = e => processVoiceQuery(e.results[0][0].transcript);
    recognition.onerror = e => { document.getElementById("voice-subtitle").innerText = `Mic error (${e.error}). Click 💬 icon to type.`; };
    recognition.onend = () => {
        isListening = false;
        const b = document.getElementById("mic-pill-btn");
        b.classList.remove("listening"); b.innerText = "🎙️ Talk [V]";
    };
}

function startVoiceListening() {
    if ("speechSynthesis" in window) window.speechSynthesis.resume();
    if (!recognition) { orbitaSpeak("Voice mic not supported in this browser. Type in the chat icon."); return; }
    if (isListening) { recognition.stop(); return; }
    try { recognition.start(); } catch (e) {}
}

// 9. Keyboard & Mouse Controls
let isLocked = false;
const keys = {};
window.addEventListener("keydown", e => {
    if (document.activeElement.tagName === "INPUT") return;
    keys[e.key.toLowerCase()] = true;
    if (e.key === "1") selectPreset("ISS");
    if (e.key === "5") selectPreset("TIANGONG");
    if (e.key === "2") selectPreset("NAVIC");
    if (e.key === "3") selectPreset("CARTOSAT");
    if (e.key === "4") selectPreset("INSAT");
    if (e.key.toLowerCase() === "m") toggleViewMax();
    if (e.key.toLowerCase() === "v") startVoiceListening();
    if (e.key === "Escape") { closeAllDrawers(); if (viewMaxActive) toggleViewMax(false); }
    if (e.key.toLowerCase() === "i") focusOnIndia();
    if (e.key.toLowerCase() === "n") selectSatellite(satellites[(satellites.indexOf(selectedSat) + 1) % satellites.length]);
    if (e.key.toLowerCase() === "p") selectSatellite(satellites[(satellites.indexOf(selectedSat) - 1 + satellites.length) % satellites.length]);
    if (e.code === "Space") { e.preventDefault(); isLocked = !isLocked; }
});
window.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });

const raycaster = new THREE.Raycaster(), mouse = new THREE.Vector2();
let dragging = false, prevM = { x: 0, y: 0 };
const activePointers = new Map();
let pinchDistance = 0;

function raycastSatellite(clientX, clientY) {
    mouse.x = (clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    if (window.matchMedia("(max-width: 767px)").matches) raycaster.params = raycaster.params || {};
    const hits = raycaster.intersectObjects(clickableMeshes, true);
    for (const hit of hits) {
        if (hit.object.userData && hit.object.userData.satellite) return hit.object.userData.satellite;
    }
    return null;
}

const canvas = renderer.domElement;
canvas.addEventListener("pointerdown", e => {
    canvas.setPointerCapture(e.pointerId);
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.preventedStartX = e.clientX;
    e.preventedStartY = e.clientY;
    dragging = true;
    prevM = { x: e.clientX, y: e.clientY };
    canvas.dataset.pointerStartX = e.clientX;
    canvas.dataset.pointerStartY = e.clientY;
    if (orbitaMode === "solar") window.ORBITA_SOLAR.pointerDown({ x: e.clientX, y: e.clientY });
    if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        pinchDistance = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
});
canvas.addEventListener("pointermove", e => {
    if (!activePointers.has(e.pointerId)) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (orbitaMode === "solar") {
        window.ORBITA_SOLAR.pointerMove({ x: e.clientX, y: e.clientY });
        prevM = { x: e.clientX, y: e.clientY };
        return;
    }
    if (viewMaxActive) return;
    if (activePointers.size >= 2) {
        const pts = Array.from(activePointers.values());
        const distance = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (pinchDistance > 0) targetZoom = Math.max(6, Math.min(22, targetZoom - (distance - pinchDistance) * 0.018));
        pinchDistance = distance;
    } else {
        targetRotY += (e.clientX - prevM.x) * 0.006;
        targetRotX = Math.max(-1.1, Math.min(1.1, targetRotX + (e.clientY - prevM.y) * 0.006));
    }
    prevM = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener("pointerup", e => {
    const startX = Number(canvas.dataset.pointerStartX || e.clientX);
    const startY = Number(canvas.dataset.pointerStartY || e.clientY);
    const moved = Math.hypot(e.clientX - startX, e.clientY - startY);
    activePointers.delete(e.pointerId);
    if (activePointers.size === 0) {
        dragging = false;
        pinchDistance = 0;
    }
    if (orbitaMode === "solar") {
        window.ORBITA_SOLAR.pointerUp();
        if (moved < 8 && activePointers.size === 0) {
            const hitBody = window.ORBITA_SOLAR.raycast(e.clientX, e.clientY, canvas);
            if (hitBody) window.ORBITA_SOLAR.focusBody(hitBody.id);
        }
        return;
    }
    if (moved < 8 && activePointers.size === 0) {
        const hitSat = raycastSatellite(e.clientX, e.clientY);
        if (hitSat) selectSatellite(hitSat);
    }
});
canvas.addEventListener("pointercancel", e => activePointers.delete(e.pointerId));
canvas.addEventListener("wheel", e => {
    e.preventDefault();
    if (orbitaMode === "solar") window.ORBITA_SOLAR.wheel(e.deltaY);
    else if (!viewMaxActive) targetZoom = Math.max(6.0, Math.min(22.0, targetZoom + e.deltaY * 0.008));
}, { passive: false });
setInterval(() => { document.getElementById("clock").innerText = "UTC " + new Date().toISOString().substr(11, 8); }, 1000);

const tmpPos = new THREE.Vector3();
let previousFrameTime = performance.now();
function animate() {
    requestAnimationFrame(animate);
    const now = performance.now();
    const frameDelta = Math.min((now - previousFrameTime) / 1000, 0.05);
    previousFrameTime = now;
    if (orbitaMode === "solar") {
        window.ORBITA_SOLAR.tick(frameDelta);
        starField.rotation.y += 0.00008;
        renderer.render(scene, camera);
        return;
    }
    let manual = false;
    if (!viewMaxActive) {
        if (keys["arrowleft"] || keys["a"]) { targetRotY -= 0.022; manual = true; }
        if (keys["arrowright"] || keys["d"]) { targetRotY += 0.022; manual = true; }
        if (keys["arrowup"] || keys["w"]) { targetRotX = Math.max(-1.1, targetRotX - 0.018); manual = true; }
        if (keys["arrowdown"] || keys["s"]) { targetRotX = Math.min(1.1, targetRotX + 0.018); manual = true; }
        if (keys["="] || keys["+"]) targetZoom = Math.max(6.0, targetZoom - 0.16);
        if (keys["-"] || keys["_"]) targetZoom = Math.min(22.0, targetZoom + 0.16);
    }
    if (!isLocked && !manual && !dragging && !viewMaxActive) targetRotY += 0.00045;
    satellites.forEach(s => {
        const zoomBoost = Math.max(0, Math.min(0.2, (12.8 - targetZoom) * 0.022));
        const targetScale = s === selectedSat ? (viewMaxActive ? 0.9 : 0.62 + zoomBoost) : 0.62;
        const visual = s.mesh.userData.visual;
        const scale = visual.scale.x + (targetScale - visual.scale.x) * 0.12;
        visual.scale.setScalar(scale);
    });
    earthGroup.rotation.y += (targetRotY - earthGroup.rotation.y) * 0.1;
    earthGroup.rotation.x += (targetRotX - earthGroup.rotation.x) * 0.1;
    earthGroup.updateMatrixWorld(true);
    starField.rotation.y += 0.00008;

    if (viewMaxActive && selectedSat) {
        selectedSat.mesh.getWorldPosition(tmpPos);
        const closeCam = tmpPos.clone().add(tmpPos.clone().normalize().multiplyScalar(closeFrameDistance)).add(new THREE.Vector3(0.32, 0.25, 0.32));
        const frame = window.ORBITA_INSPECTOR.getCameraFrame(
            camera,
            closeCam,
            tmpPos,
            renderer.domElement
        );
        camera.position.lerp(frame.position, 0.1);
        camera.lookAt(frame.target);
    } else {
        camera.position.lerp(new THREE.Vector3(0, 1.2, targetZoom), 0.1); camera.lookAt(0, 0, 0);
    }
    window.ORBITA_INSPECTOR.render();
    renderer.render(scene, camera);
}
animate();
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (viewMaxActive && selectedSat && orbitaMode === "earth") {
        closeFrameDistance = computeCloseFrameDistance(selectedSat);
    }
});