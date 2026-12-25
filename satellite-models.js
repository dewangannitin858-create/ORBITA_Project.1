(function () {
    const geometryCache = new Map();
    const materialCache = new Map();
    const materials = {
        white: { color: 0xe7e8e5, metalness: 0.45, roughness: 0.38 },
        silver: { color: 0xcbd1d7, metalness: 0.76, roughness: 0.3 },
        dark: { color: 0x343b45, metalness: 0.62, roughness: 0.38 },
        gold: { color: 0xc99b58, metalness: 0.82, roughness: 0.3 },
        foil: { color: 0x9e7950, metalness: 0.85, roughness: 0.34 },
        copper: { color: 0xb67848, metalness: 0.78, roughness: 0.32 },
        solar: { color: 0x24476d, metalness: 0.54, roughness: 0.34 },
        solarGold: { color: 0x8e744c, metalness: 0.7, roughness: 0.38 },
        glass: { color: 0x4c83a5, metalness: 0.35, roughness: 0.18 },
        dish: { color: 0xe1e1dc, metalness: 0.58, roughness: 0.32 },
        black: { color: 0x12171e, metalness: 0.2, roughness: 0.24 }
    };

    function geometry(kind, args) {
        const key = kind + ":" + args.join(",");
        if (!geometryCache.has(key)) geometryCache.set(key, new THREE[kind](...args));
        return geometryCache.get(key);
    }

    function material(name) {
        if (!materialCache.has(name)) materialCache.set(name, new THREE.MeshStandardMaterial(materials[name]));
        return materialCache.get(name);
    }

    function add(group, kind, args, finish, x, y, z, rotateX, rotateY, rotateZ) {
        const mesh = new THREE.Mesh(geometry(kind, args), material(finish));
        mesh.position.set(x || 0, y || 0, z || 0);
        mesh.rotation.set(rotateX || 0, rotateY || 0, rotateZ || 0);
        group.add(mesh);
        return mesh;
    }

    function box(group, finish, w, h, d, x, y, z, rz) {
        return add(group, "BoxGeometry", [w, h, d], finish, x, y, z, 0, 0, rz);
    }

    function cylinder(group, finish, rTop, rBottom, length, segments, x, y, z, axis) {
        const rotation = axis === "x" ? [0, 0, -Math.PI / 2] : axis === "z" ? [Math.PI / 2, 0, 0] : [0, 0, 0];
        return add(group, "CylinderGeometry", [rTop, rBottom, length, segments], finish, x, y, z, rotation[0], rotation[1], rotation[2]);
    }

    function solarWing(group, x, y, z, w, h, angle, finish) {
        const wingFinish = finish || "solar";
        box(group, wingFinish, w, h, 0.012, x, y, z, angle || 0);
        box(group, "silver", w + 0.018, 0.014, 0.018, x, y - h / 2, z, angle || 0);
        box(group, "silver", w + 0.018, 0.014, 0.018, x, y + h / 2, z, angle || 0);
        [-0.24, 0, 0.24].forEach(offset => {
            if (Math.abs(offset) < w * 0.45) {
                box(group, "dark", 0.006, h * 0.92, 0.014, x + offset, y, z, angle || 0);
            }
        });
    }

    function buildISS(group) {
        cylinder(group, "silver", 0.052, 0.052, 0.62, 12, 0, 0, 0, "x");
        [-0.23, -0.08, 0.12, 0.26].forEach((x, i) => {
            cylinder(group, i === 1 ? "white" : "silver", 0.065, 0.065, i === 1 ? 0.15 : 0.12, 12, x, 0, 0, "x");
        });
        box(group, "dark", 0.58, 0.035, 0.035, 0, -0.075, 0);
        [-0.21, 0.21].forEach(x => {
            box(group, "silver", 0.11, 0.17, 0.025, x, -0.13, 0);
            box(group, "white", 0.075, 0.075, 0.075, x, 0.1, 0);
        });
        cylinder(group, "white", 0.075, 0.075, 0.12, 12, 0.05, 0.1, 0, "x");
        cylinder(group, "silver", 0.047, 0.047, 0.1, 12, 0.31, 0.04, 0, "x");
        add(group, "SphereGeometry", [0.055, 12, 8], "white", -0.27, 0.03, 0);
        add(group, "TorusGeometry", [0.048, 0.008, 8, 20], "silver", -0.27, 0.03, 0, 0, Math.PI / 2, 0);
        [-0.25, -0.08, 0.09, 0.26].forEach(x => {
            box(group, "silver", 0.018, 0.42, 0.018, x, 0.31, 0);
            solarWing(group, x, 0.53, 0, 0.16, 0.31, 0, "copper");
            solarWing(group, x, -0.53, 0, 0.16, 0.31, 0, "copper");
        });
    }

    function buildTiangong(group) {
        cylinder(group, "white", 0.075, 0.075, 0.42, 12, 0, 0, 0, "x");
        cylinder(group, "silver", 0.065, 0.065, 0.23, 12, 0.29, 0, 0, "x");
        cylinder(group, "silver", 0.065, 0.065, 0.23, 12, -0.29, 0, 0, "x");
        cylinder(group, "white", 0.06, 0.06, 0.26, 12, 0, 0.22, 0, "y");
        cylinder(group, "silver", 0.055, 0.055, 0.22, 12, 0, 0.44, 0, "y");
        cylinder(group, "white", 0.055, 0.055, 0.2, 12, 0, -0.2, 0, "y");
        box(group, "silver", 0.74, 0.025, 0.025, 0, 0.02, 0);
        [-0.42, 0.42].forEach(x => {
            box(group, "silver", 0.015, 0.36, 0.015, x, 0.02, 0);
            solarWing(group, x, 0.2, 0, 0.29, 0.16, 0, "solarGold");
            solarWing(group, x, -0.2, 0, 0.29, 0.16, 0, "solarGold");
        });
        [-0.16, 0.16].forEach(x => {
            box(group, "white", 0.035, 0.035, 0.035, x, 0.1, 0.08);
        });
    }

    function buildStarlink(group) {
        box(group, "silver", 0.26, 0.22, 0.055, 0, 0, 0);
        box(group, "foil", 0.2, 0.16, 0.008, 0, 0, 0.032);
        box(group, "dark", 0.16, 0.07, 0.012, 0, 0.015, 0.04);
        [-0.085, 0, 0.085].forEach(x => box(group, "glass", 0.009, 0.065, 0.01, x, 0.015, 0.049));
        box(group, "silver", 0.025, 0.18, 0.025, 0.17, 0, 0);
        solarWing(group, 0.22, 0, 0, 0.095, 0.68, 0, "solar");
    }

    function buildNavigation(group) {
        cylinder(group, "gold", 0.12, 0.12, 0.2, 8, 0, 0, 0, "y");
        box(group, "foil", 0.17, 0.035, 0.17, 0, 0.09, 0);
        cylinder(group, "silver", 0.035, 0.035, 0.11, 8, 0, -0.14, 0, "y");
        add(group, "CylinderGeometry", [0.105, 0.105, 0.014, 12], "silver", 0, -0.205, 0);
        add(group, "CylinderGeometry", [0.08, 0.08, 0.012, 12], "glass", 0, -0.216, 0);
        [-0.38, 0.38].forEach(x => {
            box(group, "silver", 0.35, 0.018, 0.018, x * 0.55, 0, 0);
            solarWing(group, x, 0, 0, 0.36, 0.22, 0, "solarGold");
        });
        [-1, 1].forEach(sign => cylinder(group, "gold", 0.018, 0.018, 0.04, 8, sign * 0.12, 0.03, 0, "x"));
    }

    function buildGeo(group) {
        box(group, "foil", 0.23, 0.23, 0.2, 0, 0, 0);
        box(group, "gold", 0.24, 0.04, 0.21, 0, 0.08, 0);
        box(group, "silver", 0.018, 0.3, 0.018, 0, 0, 0);
        [-1, 1].forEach(sign => {
            const x = sign * 0.45;
            box(group, "silver", 0.43, 0.018, 0.018, sign * 0.31, 0, 0);
            solarWing(group, x, 0, 0, 0.35, 0.34, 0, "solarGold");
            const dish = add(group, "SphereGeometry", [0.105, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2], "dish", sign * 0.12, 0.18, 0.12, -Math.PI / 2, 0, 0);
            add(group, "TorusGeometry", [0.105, 0.007, 8, 20], "silver", sign * 0.12, 0.18, 0.12, 0, 0, 0);
            dish.rotation.z = sign * 0.16;
        });
        cylinder(group, "dark", 0.045, 0.06, 0.12, 12, 0, -0.16, 0.1, "y");
        cylinder(group, "glass", 0.032, 0.032, 0.012, 12, 0, -0.225, 0.1, "y");
        box(group, "silver", 0.13, 0.1, 0.12, 0, 0.03, -0.16);
    }

    function buildEarthObservation(group) {
        cylinder(group, "gold", 0.13, 0.13, 0.2, 8, 0, 0, 0, "y");
        box(group, "silver", 0.2, 0.035, 0.19, 0, 0.09, 0);
        cylinder(group, "silver", 0.067, 0.05, 0.23, 12, 0, -0.2, 0, "y");
        cylinder(group, "dark", 0.09, 0.067, 0.09, 12, 0, -0.35, 0, "y");
        cylinder(group, "black", 0.065, 0.065, 0.012, 12, 0, -0.4, 0, "y");
        add(group, "SphereGeometry", [0.045, 12, 8], "glass", 0, -0.408, 0);
        [-1, 1].forEach(sign => {
            const x = sign * 0.4;
            box(group, "silver", 0.38, 0.018, 0.018, sign * 0.28, 0.01, 0);
            solarWing(group, x, 0.09, 0, 0.3, 0.23, sign * 0.13, "solar");
        });
        cylinder(group, "silver", 0.025, 0.025, 0.12, 8, 0.1, 0.14, 0.08, "x");
    }

    function buildTelescope(group) {
        cylinder(group, "silver", 0.12, 0.12, 0.48, 16, 0, 0, 0, "x");
        cylinder(group, "dark", 0.14, 0.14, 0.06, 16, 0.23, 0, 0, "x");
        cylinder(group, "black", 0.095, 0.095, 0.014, 16, 0.27, 0, 0, "x");
        add(group, "TorusGeometry", [0.12, 0.009, 8, 24], "silver", 0.27, 0, 0, 0, Math.PI / 2, 0);
        cylinder(group, "silver", 0.09, 0.09, 0.14, 12, -0.3, 0, 0, "x");
        [-1, 1].forEach(sign => {
            box(group, "silver", 0.4, 0.02, 0.02, sign * 0.1, 0, 0);
            solarWing(group, sign * 0.32, 0, 0, 0.29, 0.24, 0, "solarGold");
        });
        box(group, "dark", 0.05, 0.14, 0.14, -0.4, 0, 0);
    }

    function buildDebris(group) {
        cylinder(group, "silver", 0.105, 0.105, 0.3, 12, 0, 0.04, 0, "y");
        cylinder(group, "dark", 0.09, 0.09, 0.08, 12, 0, 0.21, 0, "y");
        cylinder(group, "silver", 0.055, 0.13, 0.17, 12, 0, -0.2, 0, "y");
        cylinder(group, "black", 0.045, 0.045, 0.018, 12, 0, -0.29, 0, "y");
        add(group, "TorusGeometry", [0.11, 0.008, 6, 16], "foil", 0, 0.14, 0, 0, 0, 0);
        box(group, "foil", 0.22, 0.11, 0.012, 0, 0.02, 0.11);
    }

    function classify(name, tags) {
        const n = (name || "").toUpperCase();
        const id = (n.match(/\b\d{5}\b/) || [])[0];
        if (id === "25544" || /\bISS\b|ZARYA|INTERNATIONAL SPACE STATION/.test(n)) return "iss";
        if (id === "48274" || /TIANGONG|CSS STATION/.test(n)) return "tiangong";
        if (/HUBBLE|JWST|TELESCOPE|KEPLER/.test(n)) return "telescope";
        if (/DEBRIS|R\/B|ROCKET BODY|CLASSIFIED|UNKNOWN|OBJECT|CZ-|FENGYUN.*DEB/.test(n)) return "debris";
        if (/STARLINK/.test(n)) return "starlink";
        if (/GPS|NAVSTAR|GALILEO|GLONASS|BEIDOU|NAVIC|IRNSS/.test(n)) return "navigation";
        if (/INSAT|GSAT|GOES|NOAA|METEOSAT|HIMAWARI|FENGYUN/.test(n)) return "geo";
        if (/CARTOSAT|EOS|OCEANSAT|RESOURCESAT|RISAT|SENTINEL|LANDSAT|WORLDVIEW|PLEIADES/.test(n) || (tags || []).includes("IMAGING")) return "earth-observation";
        if ((tags || []).includes("WEATHER")) return "geo";
        return "navigation";
    }

    const statusColors = {
        STATION: 0x06b6d4,
        FULL: 0x10b981,
        PARTIAL: 0xf59e0b,
        NONE: 0xf43f5e
    };
    const beaconMaterials = {};
    const ringMaterials = {};
    if (!materialCache.has("hit")) materialCache.set("hit", new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));

    function create(name, tags, infoStatus) {
        const group = new THREE.Group();
        const visual = new THREE.Group();
        const kind = classify(name, tags);
        const builders = {
            iss: buildISS,
            tiangong: buildTiangong,
            starlink: buildStarlink,
            navigation: buildNavigation,
            geo: buildGeo,
            "earth-observation": buildEarthObservation,
            telescope: buildTelescope,
            debris: buildDebris
        };
        builders[kind](visual);
        const color = statusColors[infoStatus] || statusColors.PARTIAL;
        if (!beaconMaterials[infoStatus]) beaconMaterials[infoStatus] = new THREE.MeshBasicMaterial({ color: color });
        if (!ringMaterials[infoStatus]) ringMaterials[infoStatus] = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false });
        const beacon = new THREE.Mesh(geometry("SphereGeometry", [0.035, 10, 8]), beaconMaterials[infoStatus]);
        beacon.position.set(0, -0.23, 0);
        beacon.scale.setScalar(1.45);
        beacon.userData.beacon = true;
        visual.add(beacon);
        const ring = new THREE.Mesh(geometry("RingGeometry", [0.21, 0.225, 32]), ringMaterials[infoStatus]);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -0.24;
        ring.scale.setScalar(1.4);
        ring.renderOrder = 2;
        ring.userData.statusRing = true;
        visual.add(ring);
        group.add(visual);
        group.userData.visual = visual;
        const hit = new THREE.Mesh(geometry("SphereGeometry", [0.33, 8, 6]), materialCache.get("hit"));
        hit.userData.hitTarget = true;
        group.add(hit);
        group.userData.modelKind = kind;
        return group;
    }

    const photoMap = [
        { match: /ISS|ZARYA|INTERNATIONAL SPACE STATION/, url: "https://images-assets.nasa.gov/image/200623_ISS_1/200623_ISS_1~thumb.jpg", largeUrl: "https://images-assets.nasa.gov/image/200623_ISS_1/200623_ISS_1~large.jpg", credit: "NASA" },
        { match: /TIANGONG|CSS STATION/, url: "https://commons.wikimedia.org/wiki/Special:FilePath/China_Space_Station_Tianhe_Core_Module.jpg", credit: "China Manned Space Agency / Wikimedia Commons" },
        { match: /HUBBLE/, url: "https://images-assets.nasa.gov/image/GSFC_20171208_Archive_e002151/GSFC_20171208_Archive_e002151~thumb.jpg", largeUrl: "https://images-assets.nasa.gov/image/GSFC_20171208_Archive_e002151/GSFC_20171208_Archive_e002151~large.jpg", credit: "NASA / GSFC" },
        { match: /STARLINK/, url: "https://commons.wikimedia.org/wiki/Special:FilePath/Starlink_Mission_(47917874348).jpg", credit: "SpaceX / Wikimedia Commons" },
        { match: /INSAT.?3DS|INSAT/, url: "https://upload.wikimedia.org/wikipedia/commons/6/6b/INSAT-3DS_Satellite.jpg", credit: "ISRO / Wikimedia Commons" },
        { match: /CARTOSAT/, url: "https://commons.wikimedia.org/wiki/Special:FilePath/PSLV-C47_lifting_off_with_Cartosat-3.jpg", credit: "ISRO / Wikimedia Commons" },
        { match: /NAVIC|IRNSS/, url: "https://commons.wikimedia.org/wiki/Special:FilePath/IRNSS-1G_satellite.jpg", credit: "ISRO / Wikimedia Commons" },
        { match: /EOS|OCEANSAT/, url: "https://commons.wikimedia.org/wiki/Special:FilePath/Oceansat-2.jpg", credit: "ISRO / Wikimedia Commons" },
        { match: /GSAT/, url: "https://commons.wikimedia.org/wiki/Special:FilePath/GSAT-6A.jpg", credit: "ISRO / Wikimedia Commons" },
        { match: /GPS.?III|NAVSTAR/, url: "https://upload.wikimedia.org/wikipedia/commons/4/49/GPS_Block_IIIA.jpg", credit: "U.S. Space Force / Wikimedia Commons" },
        { match: /SENTINEL.?2/, url: "https://commons.wikimedia.org/wiki/Special:FilePath/Sentinel-2A_satellite.jpg", credit: "ESA / Wikimedia Commons" },
        { match: /LANDSAT.?9|LANDSAT/, url: "https://upload.wikimedia.org/wikipedia/commons/c/ca/Landsat_9_Satellite_Background.jpg", credit: "NASA / Wikimedia Commons" },
        { match: /GOES/, url: "https://commons.wikimedia.org/wiki/Special:FilePath/GOES-16_Satellite.jpg", credit: "NOAA / Wikimedia Commons" },
        { match: /NOAA.?20|NOAA/, url: "https://commons.wikimedia.org/wiki/Special:FilePath/NOAA-20_satellite.jpg", credit: "NOAA / Wikimedia Commons" }
    ];
    const photoCache = new Map();

    async function nasaPhoto(name) {
        let query = name;
        if (/ISS|ZARYA|INTERNATIONAL SPACE STATION/i.test(name)) query = "International Space Station";
        else if (/TIANGONG|CSS STATION/i.test(name)) query = "Tiangong space station";
        else query = name.replace(/\s*\([^)]*\)/g, "").trim();
        const response = await fetch("https://images-api.nasa.gov/search?q=" + encodeURIComponent(query) + "&media_type=image");
        if (!response.ok) throw new Error("NASA Images API returned " + response.status);
        const result = await response.json();
        const items = result && result.collection && result.collection.items;
        if (!items || !items.length) return null;
        for (const item of items) {
            const links = item.links || [];
            const image = links.find(link => link.rel === "preview" && link.href);
            if (!image) continue;
            const data = (item.data || [])[0] || {};
            const largeImage = links.find(link => link.rel === "alternate" && /~large\.(jpg|png)$/i.test(link.href));
            return { url: image.href, largeUrl: largeImage ? largeImage.href : image.href, credit: data.photographer || data.secondary_creator || data.center || "NASA", title: data.title || name };
        }
        return null;
    }

    function photo(name, infoStatus, preferSearch) {
        if (infoStatus === "NONE") return Promise.resolve(null);
        const cacheKey = preferSearch ? name + ":nasa" : name;
        if (photoCache.has(cacheKey)) return photoCache.get(cacheKey);
        const curated = photoMap.find(entry => entry.match.test(name || ""));
        const lookup = curated && !preferSearch
            ? Promise.resolve({ url: curated.url, largeUrl: curated.largeUrl || curated.url, credit: curated.credit, title: name })
            : nasaPhoto(name).catch(error => {
                console.warn("Spacecraft photo lookup failed for " + name + ":", error);
                return null;
            });
        photoCache.set(cacheKey, lookup);
        return lookup;
    }

    window.ORBITA_MODELS = { create: create, photo: photo };
})();
