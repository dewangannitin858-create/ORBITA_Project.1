(function () {
    const solarGroup = new THREE.Group();
    solarGroup.name = "ORBITA Solar System";
    solarGroup.visible = false;
    const bodies = [];
    const bodyById = new Map();
    const photoCache = new Map();
    const focusTarget = new THREE.Vector3();
    const cameraTarget = new THREE.Vector3();
    const overviewCameraPosition = new THREE.Vector3(0, 31, 67);
    const cameraOffset = new THREE.Vector3(0, 0.35, 1);
    let camera, scene, enabled = false, focus = null, speed = 1, elapsed = 0;
    let dragging = false, previousPointer = null, zoom = 1;
    let dossierRequest = 0;

    let sceneLight;
    let orbitsEnabled = true;
    let orbitTracks = [];
    const hemisphereLight = new THREE.HemisphereLight(0x8cb4ff, 0x334155, 0.7);
    const cameraFillLight = new THREE.PointLight(0xb9d7ff, 0.48, 0, 2);
    solarGroup.add(hemisphereLight, cameraFillLight);
    const planetSpecs = [
        { id: "sun", name: "Sun", type: "Star", radius: 2.05, radiusKm: 696340, distance: 0, period: 0, rotation: 0.0015, axial: 7.25, color: "#f7a43a", temp: "5,500 °C (surface)", overview: "The G-type main-sequence star at the center of the Solar System. Its magnetic activity and radiation drive the heliosphere.", km: 0, moons: 0 },
        { id: "mercury", name: "Mercury", type: "Terrestrial Planet", radius: 0.38, radiusKm: 2440, distance: 5.2, period: 88, rotation: 0.00023, axial: 0.03, eccentricity: 0.2056, inclination: 7.00, color: "#b9a58b", temp: "167 °C average", overview: "The smallest planet, with a heavily cratered surface and extreme day-to-night temperature swings.", km: 57900000, moons: 0 },
        { id: "venus", name: "Venus", type: "Terrestrial Planet", radius: 0.62, radiusKm: 6052, distance: 7.7, period: 224.7, rotation: -0.00012, axial: 177.4, eccentricity: 0.0068, inclination: 3.39, color: "#d8aa70", temp: "464 °C average", overview: "A dense carbon-dioxide atmosphere and runaway greenhouse effect make Venus the hottest planet.", km: 108200000, moons: 0 },
        { id: "earth", name: "Earth", type: "Terrestrial Planet", radius: 0.67, radiusKm: 6371, distance: 10.5, period: 365.25, rotation: 0.002, axial: 23.44, eccentricity: 0.0167, inclination: 0, color: "#398fc3", temp: "15 °C average", overview: "Our ocean-rich home world, with a nitrogen-oxygen atmosphere and the only confirmed life in the Solar System.", km: 149600000, moons: 1 },
        { id: "mars", name: "Mars", type: "Terrestrial Planet", radius: 0.49, radiusKm: 3390, distance: 13.5, period: 687, rotation: 0.0018, axial: 25.19, eccentricity: 0.0934, inclination: 1.85, color: "#c75d42", temp: "-65 °C average", overview: "A cold desert world with ancient river valleys, polar ice caps, and a thin carbon-dioxide atmosphere.", km: 227900000, moons: 2 },
        { id: "jupiter", name: "Jupiter", type: "Gas Giant", radius: 1.48, radiusKm: 69911, distance: 19, period: 4332.6, rotation: 0.003, axial: 3.13, eccentricity: 0.0489, inclination: 1.30, color: "#c99563", temp: "-110 °C cloud tops", overview: "The largest planet, a hydrogen-helium giant whose turbulent atmosphere includes the centuries-old Great Red Spot.", km: 778600000, moons: 95 },
        { id: "saturn", name: "Saturn", type: "Gas Giant", radius: 1.28, radiusKm: 58232, distance: 25, period: 10759, rotation: 0.0026, axial: 26.73, eccentricity: 0.0565, inclination: 2.49, color: "#d7c18b", temp: "-140 °C cloud tops", overview: "A gas giant distinguished by a vast, bright ring system made primarily of water-ice particles.", km: 1433500000, moons: 146 },
        { id: "uranus", name: "Uranus", type: "Ice Giant", radius: 0.98, radiusKm: 25362, distance: 31, period: 30688.5, rotation: 0.0022, axial: 97.77, eccentricity: 0.0457, inclination: 0.77, color: "#76cbd1", temp: "-195 °C cloud tops", overview: "An ice giant rotating nearly on its side, with a cold hydrogen, helium, and methane atmosphere.", km: 2872500000, moons: 28 },
        { id: "neptune", name: "Neptune", type: "Ice Giant", radius: 0.96, radiusKm: 24622, distance: 37, period: 60182, rotation: 0.0021, axial: 28.32, eccentricity: 0.0113, inclination: 1.77, color: "#4569d4", temp: "-200 °C cloud tops", overview: "A distant ice giant with supersonic winds and a dynamic, methane-tinted atmosphere.", km: 4495100000, moons: 16 },
        { id: "pluto", name: "Pluto", type: "Dwarf Planet", radius: 0.31, radiusKm: 1188, distance: 43, period: 90560, rotation: -0.0007, axial: 122.5, eccentricity: 0.2488, inclination: 17.16, color: "#b9a38f", temp: "-232 °C average", overview: "An icy Kuiper Belt dwarf planet with a thin seasonal atmosphere and the bright Tombaugh Regio heart-shaped region.", km: 5906400000, moons: 5 }
    ];

    const moonSpecs = [
        ["luna", "Luna (The Moon)", "earth", 1.22, 27.3, "#a9a9a2", "Earth's natural satellite; its tidal influence stabilizes Earth's axial orientation."],
        ["phobos", "Phobos", "mars", 0.78, 7.65, "#8d8073", "Mars's larger, irregular inner moon, slowly spiraling toward the planet."],
        ["deimos", "Deimos", "mars", 1.18, 30.3, "#a0907c", "The smaller, outer moon of Mars, likely captured from the asteroid population."],
        ["io", "Io", "jupiter", 2.12, 1.77, "#e4c56a", "The most volcanically active body known, driven by intense tidal heating."],
        ["europa", "Europa", "jupiter", 2.62, 3.55, "#c8b99a", "An icy moon with strong evidence for a global subsurface saltwater ocean."],
        ["ganymede", "Ganymede", "jupiter", 3.18, 7.15, "#9d9690", "The Solar System's largest moon and the only moon known to generate its own magnetic field."],
        ["callisto", "Callisto", "jupiter", 3.82, 16.69, "#71665d", "A heavily cratered ancient world that may contain a deep subsurface ocean."],
        ["titan", "Titan", "saturn", 2.16, 15.95, "#d4a65c", "A nitrogen-rich world with methane lakes, rivers, and a dense atmosphere."],
        ["enceladus", "Enceladus", "saturn", 1.66, 1.37, "#e5e3d7", "An icy ocean moon that vents water-rich plumes from fractures near its south pole."],
        ["rhea", "Rhea", "saturn", 2.72, 4.52, "#bcb8ae", "Saturn's second-largest moon, an icy and heavily cratered world."],
        ["mimas", "Mimas", "saturn", 1.3, 0.94, "#aaa69b", "A small icy moon recognized by its enormous Herschel impact crater."],
        ["iapetus", "Iapetus", "saturn", 3.35, 79.3, "#8f8378", "A distant moon with strikingly contrasting bright and dark hemispheres."],
        ["titania", "Titania", "uranus", 1.7, 8.71, "#ada89e", "Uranus's largest moon, an icy body marked by deep canyons and impact craters."],
        ["oberon", "Oberon", "uranus", 2.3, 13.46, "#918d85", "A distant, heavily cratered Uranian moon with possible dark deposits."],
        ["miranda", "Miranda", "uranus", 1.18, 1.41, "#b4b1a8", "A small moon with an unusually varied surface of cliffs, grooves, and coronae."],
        ["ariel", "Ariel", "uranus", 1.48, 2.52, "#c8c3b9", "The brightest major moon of Uranus, with a geologically young grooved surface."],
        ["umbriel", "Umbriel", "uranus", 2.02, 4.14, "#77756f", "A dark, ancient icy moon with a bright ringed crater named Wunda."],
        ["triton", "Triton", "neptune", 1.68, 5.88, "#c8b9ad", "Neptune's large retrograde moon, likely captured from the Kuiper Belt."],
        ["proteus", "Proteus", "neptune", 2.3, 1.12, "#716d68", "A dark, irregular inner moon of Neptune with a heavily cratered surface."],
        ["charon", "Charon", "pluto", 0.88, 6.39, "#a59b8f", "Pluto's largest moon; the two bodies orbit a shared center of mass outside Pluto."]
    ];

    function canvasTexture(draw) {
        const canvas = document.createElement("canvas");
        canvas.width = 1024;
        canvas.height = 512;
        const ctx = canvas.getContext("2d");
        draw(ctx, canvas.width, canvas.height);
        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.anisotropy = 4;
        return texture;
    }

    function coronaTexture() {
        return canvasTexture((ctx, w, h) => {
            const gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
            gradient.addColorStop(0, "rgba(255,244,198,.5)");
            gradient.addColorStop(.28, "rgba(255,164,58,.32)");
            gradient.addColorStop(.62, "rgba(255,103,30,.12)");
            gradient.addColorStop(1, "rgba(255,76,20,0)");
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, w, h);
        });
    }

    function textureFor(id, base) {
        return canvasTexture((ctx, w, h) => {
            const gradient = ctx.createLinearGradient(0, 0, 0, h);
            gradient.addColorStop(0, base[0]);
            gradient.addColorStop(0.5, base[1]);
            gradient.addColorStop(1, base[2] || base[0]);
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, w, h);
            if (id === "jupiter" || id === "saturn" || id === "uranus" || id === "neptune") {
                for (let y = 0; y < h; y += 14 + Math.random() * 22) {
                    ctx.fillStyle = `rgba(${id === "uranus" || id === "neptune" ? "20,65,95" : "92,53,30"},${0.08 + Math.random() * 0.2})`;
                    ctx.fillRect(0, y, w, 5 + Math.random() * 19);
                }
                if (id === "jupiter") {
                    ctx.fillStyle = "#b74f32";
                    ctx.beginPath(); ctx.ellipse(w * 0.72, h * 0.64, 42, 18, -0.12, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = "rgba(255,218,162,.5)"; ctx.lineWidth = 5; ctx.stroke();
                }
            }
            if (id === "earth") {
                ctx.fillStyle = "#70945d";
                [[.13,.34,.12,.17],[.24,.62,.08,.2],[.49,.34,.13,.19],[.55,.65,.1,.15],[.76,.39,.18,.13],[.86,.68,.06,.12]].forEach(p => {
                    ctx.beginPath(); ctx.ellipse(w*p[0],h*p[1],w*p[2],h*p[3],Math.random(),0,Math.PI*2); ctx.fill();
                });
                ctx.fillStyle = "rgba(245,248,241,.3)";
                for (let i=0;i<180;i++) {
                    const x=Math.random()*w,y=Math.random()*h;
                    ctx.beginPath();ctx.ellipse(x,y,18+Math.random()*65,2+Math.random()*6,Math.random()*.25,0,Math.PI*2);ctx.fill();
                }
            }
            if (id === "sun") {
                for (let i=0;i<1800;i++) {
                    const x=Math.random()*w,y=Math.random()*h,r=1+Math.random()*9;
                    ctx.fillStyle=`rgba(255,${120+Math.floor(Math.random()*115)},35,${.04+Math.random()*.17})`;
                    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
                }
            } else {
                const count = id === "mercury" || id === "pluto" || moonSpecs.some(m => m[0] === id) ? 320 : 100;
                for (let i=0;i<count;i++) {
                    const x=Math.random()*w,y=Math.random()*h,r=2+Math.random()*(id === "mercury" ? 22 : 10);
                    ctx.fillStyle="rgba(20,18,16,.12)";ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
                    ctx.strokeStyle="rgba(255,255,255,.13)";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x-r*.12,y-r*.12,r*.72,Math.PI*1.05,Math.PI*1.85);ctx.stroke();
                }
                if (id === "mars" || id === "pluto") {
                    ctx.fillStyle="rgba(245,240,226,.78)";
                    ctx.fillRect(0,0,w,10);ctx.fillRect(0,h-11,w,11);
                }
                if (id === "venus") {
                    for(let i=0;i<55;i++){ctx.strokeStyle="rgba(255,236,190,.18)";ctx.lineWidth=7+Math.random()*16;ctx.beginPath();ctx.moveTo(0,Math.random()*h);ctx.bezierCurveTo(w*.3,Math.random()*h,w*.7,Math.random()*h,w,Math.random()*h);ctx.stroke();}
                }
            }
        });
    }

    function orbitPosition(body, phase, out) {
        const eccentricity = body.eccentricity || 0;
        const radius = body.distance * (1 - eccentricity * eccentricity) / (1 + eccentricity * Math.cos(phase));
        return out.set(radius * Math.cos(phase), 0, radius * Math.sin(phase));
    }

    function orbitPoints(body, segments) {
        const points = [];
        const position = new THREE.Vector3();
        for (let i = 0; i <= segments; i++) {
            orbitPosition(body, i / segments * Math.PI * 2, position);
            points.push(position.clone());
        }
        return points;
    }

    function addHitTarget(object, body) {
        const hitRadius = body.type === "Moon" ? Math.max(body.radius * 1.8, 0.26)
            : body.type === "Deep-Space Probe" ? 0.48
                : Math.max(body.radius * 1.2, 0.48);
        const hit = new THREE.Mesh(new THREE.SphereGeometry(hitRadius, 12, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
        hit.userData.solarBody = body;
        object.add(hit);
    }

    function register(body, parent) {
        body.radius = body.radius || 0.16;
        body.eccentricity = body.eccentricity || 0;
        body.inclination = body.inclination || 0;
        body.orbitPhase = body.phase || 0;
        body.pivot = new THREE.Group();
        body.pivot.rotation.order = "YXZ";
        body.pivot.rotation.set(
            THREE.MathUtils.degToRad(body.inclination),
            THREE.MathUtils.degToRad(body.ascendingNode || 0),
            0
        );
        body.root = new THREE.Group();
        body.mesh = new THREE.Mesh(
            new THREE.SphereGeometry(body.radius, 36, 24),
            new THREE.MeshStandardMaterial({
                map: textureFor(body.id, body.texture || [body.color, body.color, body.color]),
                emissive: new THREE.Color(body.color).multiplyScalar(0.08),
                emissiveIntensity: 0.5,
                roughness: body.type === "Star" ? 0.5 : 0.9,
                metalness: 0.02
            })
        );
        body.mesh.rotation.z = THREE.MathUtils.degToRad(body.axial || 0);
        body.root.add(body.mesh);
        addHitTarget(body.root, body);
        if (parent) {
            body.pivot.add(body.root);
            parent.add(body.pivot);
        } else {
            solarGroup.add(body.pivot);
            body.pivot.add(body.root);
        }
        if (body.distance) body.root.position.copy(orbitPosition(body, body.orbitPhase, new THREE.Vector3()));
        body.orbitSpeed = body.period ? 0.2 / Math.sqrt(body.period) : 0;
        bodies.push(body);
        bodyById.set(body.id, body);
        return body;
    }

    const byId = {};
    planetSpecs.forEach((spec, index) => {
        const texture = {
            sun: ["#bd421c","#ff9c24","#eb5b1d"], mercury: ["#746455","#b5a18a","#554c45"],
            venus: ["#a87848","#e3c18a","#805d40"], earth: ["#133b72","#277faf","#102e5a"],
            mars: ["#6e2920","#bd5235","#782a20"], jupiter: ["#9e694a","#dbb78c","#80523a"],
            saturn: ["#a8895c","#e2cd9b","#887149"], uranus: ["#327e91","#91d7d4","#397e91"],
            neptune: ["#18378d","#406fe0","#172b78"], pluto: ["#76665d","#c0aa97","#6a5a52"]
        }[spec.id];
        const body = register(Object.assign({}, spec, { texture, phase: index * 0.67 }));
        byId[body.id] = body;
        if (body.id === "sun") {
            const glowMap = coronaTexture();
            const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: 0xff9c42, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
            const outerGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: 0xff682c, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false }));
            glow.scale.set(5.2, 5.2, 1);
            outerGlow.scale.set(8, 8, 1);
            body.root.add(outerGlow, glow);
            body.mesh.material = new THREE.MeshBasicMaterial({ map: body.mesh.material.map, color: 0xffffff });
            sceneLight = new THREE.PointLight(0xffe6c1, 4.0, 180, 1.2);
            body.root.add(sceneLight);
        }
        if (body.id === "saturn" || body.id === "uranus") addPlanetRings(body);
        if (body.id !== "sun") body.orbitTrack = addOrbitTrack(body, body.pivot, "planet");
    });

    function addPlanetRings(body) {
        const ringGroup = new THREE.Group();
        ringGroup.rotation.x = body.id === "uranus" ? THREE.MathUtils.degToRad(98) : THREE.MathUtils.degToRad(27);
        const bands = body.id === "saturn"
            ? [[1.55,1.92,0xbca878,.72],[1.94,2.1,0x443c32,.75],[2.12,2.42,0xd3c39a,.68]]
            : [[1.28,1.43,0x9bc7c4,.2],[1.53,1.68,0x7d9e9c,.14]];
        bands.forEach(b => {
            const ring = new THREE.Mesh(new THREE.RingGeometry(body.radius*b[0], body.radius*b[1], 96), new THREE.MeshBasicMaterial({ color:b[2], transparent:true, opacity:b[3], side:THREE.DoubleSide, depthWrite:false }));
            ring.rotation.x = -Math.PI/2;
            ringGroup.add(ring);
        });
        body.root.add(ringGroup);
    }

    function addOrbitTrack(body, parent, kind, color, dashed) {
        const materialOptions = {
            color: color || new THREE.Color(body.color || "#9ca6b5"),
            transparent: true,
            opacity: kind === "planet" ? 0.2 : kind === "probe" ? 0.42 : 0.14,
            depthWrite: false
        };
        const material = dashed
            ? new THREE.LineDashedMaterial(Object.assign(materialOptions, { dashSize: 0.18, gapSize: 0.12 }))
            : new THREE.LineBasicMaterial(materialOptions);
        const line = dashed
            ? new THREE.Line(new THREE.BufferGeometry().setFromPoints(orbitPoints(body, 180)), material)
            : new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(orbitPoints(body, 180)), material);
        if (dashed) line.computeLineDistances();
        line.userData.orbitKind = kind;
        parent.add(line);
        orbitTracks.push({ body, kind, line });
        return line;
    }

    function updateOrbitHighlights() {
        const focusParent = focus && (focus.type === "Moon" ? focus.parentId : focus.id);
        orbitTracks.forEach(track => {
            const selected = focus && (focus.id === track.body.id || focusParent === track.body.parentId);
            track.line.visible = orbitsEnabled;
            if (track.kind === "planet") track.line.material.opacity = focusParent === track.body.id ? 0.72 : 0.17;
            else if (track.kind === "moon") track.line.material.opacity = focusParent === track.body.parentId ? 0.66 : 0.11;
            else track.line.material.opacity = selected ? 0.9 : 0.42;
        });
    }

    moonSpecs.forEach((spec, index) => {
        const parent = byId[spec[2]];
        const radius = spec[0] === "luna" ? .19 : spec[0] === "ganymede" || spec[0] === "titan" || spec[0] === "charon" ? .2 : .12;
        const body = register({
            id:spec[0], name:spec[1], type:"Moon", radius, distance:spec[3], period:spec[4],
            rotation:spec[0] === "triton" ? -.001 : .0008, axial:0, color:spec[5],
            texture:[spec[5],spec[5],spec[5]], overview:spec[6], parent:parent.name,
            radiusKm:({luna:1737,phobos:11,deimos:6,io:1821,europa:1560,ganymede:2634,callisto:2410,titan:2574,enceladus:252,rhea:764,mimas:198,iapetus:735,titania:789,oberon:761,miranda:236,ariel:579,umbriel:584,triton:1353,proteus:210,charon:606})[spec[0]],
            km:parent.km, temp:"Varies by surface and location", moons:0,
            parentId:parent.id, inclination:(index * 7.3) % 18, eccentricity:0.01 + (index % 4) * 0.015,
            phase:index * 0.83
        }, parent.root);
        byId[body.id]=body;
        body.orbitSpeed = (spec[0] === "triton" ? -1 : 1) * .17 / Math.sqrt(spec[4]);
        body.orbitTrack = addOrbitTrack(body, body.pivot, "moon", 0xaab6c5);
    });

    function probeMaterial(color, metalness, roughness, emissive, emissiveIntensity) {
        return new THREE.MeshStandardMaterial({
            color,
            metalness: metalness === undefined ? 0.45 : metalness,
            roughness: roughness === undefined ? 0.42 : roughness,
            emissive: emissive || color,
            emissiveIntensity: emissiveIntensity === undefined ? 0.09 : emissiveIntensity
        });
    }

    function addProbeRod(group, start, end, radius, material) {
        const from = new THREE.Vector3(start[0], start[1], start[2]);
        const to = new THREE.Vector3(end[0], end[1], end[2]);
        const direction = to.clone().sub(from);
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 8), material);
        rod.position.copy(from.add(to).multiplyScalar(0.5));
        rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
        group.add(rod);
        return rod;
    }

    function addDish(group, radius, y, material, supportMaterial) {
        const dish = new THREE.Group();
        const flare = new THREE.Mesh(new THREE.CylinderGeometry(0.045, radius, 0.16, 20, 1, true), material);
        flare.rotation.z = Math.PI;
        dish.add(flare);
        const inner = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.97, 0.13, 20, 1, true), material);
        inner.rotation.z = Math.PI;
        inner.position.y = -0.01;
        dish.add(inner);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.96, 0.018, 6, 28), material);
        rim.rotation.x = -Math.PI / 2;
        rim.position.y = 0.08;
        dish.add(rim);
        const feed = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), supportMaterial);
        feed.position.y = 0.17;
        dish.add(feed);
        for (let i = 0; i < 3; i++) {
            const angle = i * Math.PI * 2 / 3;
            addProbeRod(dish, [Math.cos(angle) * radius * 0.8, 0.07, Math.sin(angle) * radius * 0.8], [0, 0.17, 0], 0.012, supportMaterial);
        }
        dish.position.y = y;
        group.add(dish);
        return dish;
    }

    function createProbeModel(id) {
        const group = new THREE.Group();
        const gold = probeMaterial(0xd2ad69, 0.48, 0.42, 0x684d20, 0.1);
        const white = probeMaterial(0xe4e7e8, 0.38, 0.39, 0x8c9aaa, 0.12);
        const dark = probeMaterial(0x303b49, 0.48, 0.44, 0x101923, 0.09);
        const blue = probeMaterial(0x244e7a, 0.48, 0.42, 0x102e52, 0.09);
        const silver = probeMaterial(0xb8c3d0, 0.52, 0.38, 0x576777, 0.1);

        if (id === "voyager1" || id === "voyager2") {
            const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.34, 10), gold);
            group.add(bus);
            const lowerBus = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.18, 10), dark);
            lowerBus.position.y = -0.24;
            group.add(lowerBus);
            addDish(group, 0.48, 0.38, white, silver);

            const rtgBoom = new THREE.Group();
            rtgBoom.position.set(-0.2, -0.06, 0);
            rtgBoom.rotation.z = -0.12;
            group.add(rtgBoom);
            addProbeRod(rtgBoom, [0, 0, 0], [-0.88, 0.12, 0], 0.024, silver);
            for (let i = 0; i < 3; i++) {
                const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.28, 12), dark);
                cylinder.rotation.z = Math.PI / 2;
                cylinder.position.set(-0.42 - i * 0.19, 0.06, 0);
                rtgBoom.add(cylinder);
                for (let rib = -1; rib <= 1; rib++) {
                    const band = new THREE.Mesh(new THREE.TorusGeometry(0.077, 0.009, 5, 12), silver);
                    band.rotation.y = Math.PI / 2;
                    band.position.set(-0.42 - i * 0.19, 0.06 + rib * 0.075, 0);
                    rtgBoom.add(band);
                }
            }

            const lattice = new THREE.Group();
            lattice.position.set(0.18, -0.02, 0);
            lattice.rotation.z = 0.08;
            group.add(lattice);
            addProbeRod(lattice, [0, 0, 0], [1.12, 0.2, 0], 0.01, silver);
            for (let i = 0; i < 7; i++) {
                const x = 0.2 + i * 0.13;
                addProbeRod(lattice, [x, 0.035, -0.12], [x, 0.035, 0.12], 0.007, silver);
                if (i < 6) {
                    addProbeRod(lattice, [x, 0.035, -0.12], [x + 0.13, 0.035, 0.12], 0.006, gold);
                    addProbeRod(lattice, [x, 0.035, 0.12], [x + 0.13, 0.035, -0.12], 0.006, gold);
                }
            }
            addProbeRod(group, [0, 0.16, 0], [0.18, 0.65, 0], 0.009, silver);
            addProbeRod(group, [0, 0.16, 0], [-0.32, 0.58, 0], 0.009, silver);
            addProbeRod(group, [0, 0.16, 0], [0.32, 0.58, 0], 0.009, silver);
        } else if (id === "jwst") {
            const bus = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.34), gold);
            bus.position.y = -0.42;
            group.add(bus);
            const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.38), dark);
            back.position.y = -0.61;
            group.add(back);
            const layerColors = [0xc4cbd0, 0xb9a6bf, 0xd4d8dc, 0xa999b9, 0xd8dce0];
            for (let i = 0; i < 5; i++) {
                const shieldMaterial = new THREE.MeshStandardMaterial({
                    color: layerColors[i], metalness: 0.42, roughness: 0.38,
                    emissive: 0x3c273f, emissiveIntensity: 0.1,
                    transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false
                });
                const shield = new THREE.Mesh(new THREE.PlaneGeometry(1.65 - i * 0.1, 1.18 - i * 0.075), shieldMaterial);
                shield.rotation.x = -Math.PI / 2;
                shield.rotation.z = Math.PI / 4;
                shield.position.y = -0.2 - i * 0.045;
                group.add(shield);
            }
            const mirrorPositions = [[0, 0]];
            for (let i = 0; i < 6; i++) mirrorPositions.push([Math.cos(i * Math.PI / 3) * 0.145, Math.sin(i * Math.PI / 3) * 0.145]);
            for (let i = 0; i < 11; i++) mirrorPositions.push([Math.cos(i * Math.PI / 6) * 0.29, Math.sin(i * Math.PI / 6) * 0.29]);
            mirrorPositions.forEach(position => {
                const segment = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.045, 6), probeMaterial(0xdcae36, 0.52, 0.37, 0x765211, 0.12));
                segment.position.set(position[0], 0.48, position[1]);
                group.add(segment);
            });
            const secondary = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 8), silver);
            secondary.position.y = 0.91;
            group.add(secondary);
            for (let i = 0; i < 3; i++) {
                const angle = i * Math.PI * 2 / 3;
                addProbeRod(group, [Math.cos(angle) * 0.4, 0.49, Math.sin(angle) * 0.4], [0, 0.88, 0], 0.014, silver);
            }
        } else if (id === "parker") {
            const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.53, 0.15, 6), white);
            shield.position.y = 0.33;
            group.add(shield);
            const shieldRim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.045, 6, 1, true), silver);
            shieldRim.position.y = 0.33;
            group.add(shieldRim);
            const bus = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.31), dark);
            bus.position.y = -0.02;
            group.add(bus);
            for (let i = 0; i < 2; i++) {
                const flap = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.22), blue);
                flap.rotation.x = -Math.PI / 2;
                flap.rotation.z = i ? 0.48 : -0.48;
                flap.position.set(i ? 0.39 : -0.39, 0.02, 0);
                group.add(flap);
            }
            const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.23, 12), silver);
            cup.position.y = -0.34;
            group.add(cup);
            addProbeRod(group, [0, -0.35, 0], [0, -0.62, 0], 0.012, white);
        } else if (id === "chandrayaan3") {
            const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.36), gold);
            chassis.position.y = 0.08;
            group.add(chassis);
            const deck = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.4), silver);
            deck.position.y = 0.23;
            group.add(deck);
            for (let i = 0; i < 4; i++) {
                const x = i % 2 ? 0.17 : -0.17;
                const z = i < 2 ? -0.16 : 0.16;
                addProbeRod(group, [x * 0.65, -0.02, z * 0.65], [x * 1.65, -0.46, z * 1.65], 0.018, silver);
                const foot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), dark);
                foot.position.set(x * 1.65, -0.49, z * 1.65);
                group.add(foot);
            }
            const cameraBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.2, 10), dark);
            cameraBarrel.rotation.x = Math.PI / 2;
            cameraBarrel.position.set(0.04, -0.02, 0.25);
            group.add(cameraBarrel);
            const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 8), silver);
            nozzle.rotation.z = Math.PI;
            nozzle.position.y = -0.26;
            group.add(nozzle);
            const panel = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.035, 0.3), blue);
            panel.position.set(0.47, 0.11, 0);
            panel.rotation.z = -0.22;
            group.add(panel);
        } else if (id === "lro" || id === "mro" || id === "mom") {
            const scale = id === "lro" ? 0.88 : 1;
            const bus = new THREE.Mesh(new THREE.BoxGeometry(0.34 * scale, 0.3 * scale, 0.32 * scale), gold);
            group.add(bus);
            addDish(group, id === "lro" ? 0.33 : 0.4, 0.25, white, silver);
            const cameraBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.24, 12), dark);
            cameraBarrel.rotation.x = Math.PI / 2;
            cameraBarrel.position.set(0.03, -0.02, 0.27);
            group.add(cameraBarrel);
            for (let side = -1; side <= 1; side += 2) {
                const wing = new THREE.Mesh(new THREE.BoxGeometry(0.66 * scale, 0.035, 0.3 * scale), blue);
                wing.position.set(side * 0.58 * scale, -0.03, 0);
                wing.rotation.z = side * 0.04;
                group.add(wing);
                for (let i = -1; i <= 1; i++) {
                    const grid = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.042, 0.3 * scale), silver);
                    grid.position.set(side * (0.32 + (i + 1) * 0.18) * scale, -0.025, 0);
                    group.add(grid);
                }
            }
        } else if (id === "juno") {
            const vault = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.38, 6), gold);
            group.add(vault);
            const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 6), white);
            cap.position.y = 0.22;
            group.add(cap);
            for (let i = 0; i < 3; i++) {
                const wing = new THREE.Group();
                wing.rotation.y = i * Math.PI * 2 / 3;
                const panel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 1.82), blue);
                panel.position.set(0, 0, 1.12);
                wing.add(panel);
                for (let j = 0; j < 5; j++) {
                    const grid = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.052, 0.012), silver);
                    grid.position.set(0, 0.003, 0.42 + j * 0.29);
                    wing.add(grid);
                }
                group.add(wing);
            }
        }
        group.scale.setScalar(id === "voyager1" || id === "voyager2" ? 0.3 : 0.32);
        return group;
    }

    const probeSpecs = [
        ["parker","Parker Solar Probe","Parker Solar Probe", "NASA", "sun", 3.3, 5900000, "The first spacecraft to fly through the Sun's corona, studying solar wind and energetic particles.", 88],
        ["jwst","James Webb Space Telescope","JWST","NASA / ESA / CSA","earth", 1.55, 149600000, "Infrared space observatory operating near the Sun-Earth L2 point, roughly 1.5 million km beyond Earth.", 365.25],
        ["chandrayaan3","Chandrayaan-3","Chandrayaan-3","ISRO","luna", .46, 149600000, "India's robotic lunar mission that achieved a soft landing near the Moon's south polar region in 2023.", 14],
        ["lro","Lunar Reconnaissance Orbiter","LRO","NASA","luna", .72, 149600000, "Mapping lunar terrain and resources while characterizing the radiation environment around the Moon.", .083],
        ["mro","Mars Reconnaissance Orbiter","MRO","NASA","mars", .86, 227900000, "High-resolution Mars orbiter studying surface geology, climate, and candidate landing sites.", .08],
        ["mom","Mars Orbiter Mission (Mangalyaan)","Mangalyaan","ISRO","mars", 1.08, 227900000, "India's first interplanetary mission, which studied Mars and its atmosphere from orbit.", 1.04],
        ["juno","Juno","Juno","NASA","jupiter", 2.5, 778600000, "Polar-orbiting mission measuring Jupiter's gravity, magnetic field, atmosphere, and interior.", 53],
        ["voyager1","Voyager 1","Voyager 1","NASA","heliosphere", 53, 24300000000, "Interstellar mission exploring the outer heliosphere and space beyond the Sun's influence.", 0],
        ["voyager2","Voyager 2","Voyager 2","NASA","heliosphere", 49, 20300000000, "Only spacecraft to visit Uranus and Neptune; now continuing its journey through interstellar space.", 0]
    ];
    probeSpecs.forEach((spec, index) => {
        const target = byId[spec[4]];
        const escapeProbe = spec[4] === "heliosphere";
        const body = {
            id:spec[0], name:spec[1], type:"Deep-Space Probe", radius:.3, distance:spec[5], period:spec[8],
            rotation:.002, color:"#d4b483", parent:escapeProbe?"Outer heliosphere":target.name,
            parentId:escapeProbe?null:target.id, agency:spec[3], km:spec[6],
            overview:spec[7], temp:"Spacecraft operating environment", moons:null,
            eccentricity:spec[0] === "parker" ? 0.34 : 0.08,
            inclination:spec[0] === "parker" ? 3.4 : spec[0] === "juno" ? 6.0 : 2.2,
            phase:index * 0.72
        };
        body.pivot=new THREE.Group();
        body.pivot.rotation.order="YXZ";
        body.pivot.rotation.set(THREE.MathUtils.degToRad(body.inclination), index * 0.11, 0);
        body.orbitPhase=body.phase;
        body.orbitSpeed=body.period ? 0.12/Math.sqrt(body.period) : 0;
        body.root=new THREE.Group(); body.mesh=createProbeModel(spec[0]);
        body.root.add(body.mesh); addHitTarget(body.root,body);
        body.pivot.add(body.root);
        if(escapeProbe) {
            solarGroup.add(body.pivot);
            body.root.position.set(spec[5], spec[0] === "voyager1" ? 1.2 : -0.8, spec[0] === "voyager1" ? 13 : -11);
            const angle = spec[0] === "voyager1" ? 0.24 : -0.22;
            const points = [];
            for (let i = 0; i <= 160; i++) {
                const t = i / 160;
                const radius = 4.5 + t * (spec[5] - 4.5);
                const bend = angle + Math.sin(t * Math.PI) * 0.12;
                points.push(new THREE.Vector3(Math.cos(bend) * radius, Math.sin(t * Math.PI) * 1.8, Math.sin(bend) * radius));
            }
            const trajectory = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineDashedMaterial({
                color:spec[0] === "voyager1" ? 0x70cfff : 0x67e3bc,
                transparent:true, opacity:0.72, dashSize:0.8, gapSize:0.42, depthWrite:false
            }));
            trajectory.computeLineDistances();
            solarGroup.add(trajectory);
            body.orbitTrack=trajectory;
            orbitTracks.push({ body, kind:"probe", line:trajectory });
        } else {
            body.root.position.copy(orbitPosition(body, body.orbitPhase, new THREE.Vector3()));
            target.root.add(body.pivot);
            body.orbitTrack=addOrbitTrack(body,body.pivot,"probe",spec[0] === "parker" ? 0x8dd4ff : 0x71d7b4,true);
        }
        bodies.push(body); bodyById.set(body.id,body);
    });
    updateOrbitHighlights();

    function bodyPosition(body, out) {
        body.root.getWorldPosition(out);
        return out;
    }

    function focusBody(id) {
        const key=String(id).toLowerCase()==="probes"?"voyager1":String(id).toLowerCase();
        const body=bodyById.get(key) || bodies.find(item => item.name.toLowerCase()===String(id).toLowerCase());
        if(!body) return false;
        focus=body;
        cameraOffset.set(body.type === "Deep-Space Probe" ? 1.05 : 0, body.type === "Deep-Space Probe" ? .68 : .35, 1);
        zoom=body.type === "Deep-Space Probe" ? .72 : 1;
        updateOrbitHighlights();
        updateDossier(body);
        return true;
    }

    function updateDossier(body) {
        const card=document.getElementById("solar-dossier");
        if(!card) return;
        card.hidden=false;
        document.getElementById("solar-name").textContent=body.name;
        const badge=document.getElementById("solar-type");
        badge.textContent=body.type; badge.className="solar-type-badge "+body.type.toLowerCase().replace(/[^a-z]+/g,"-");
        document.getElementById("solar-distance").textContent=body.km === 0 ? "0 km (at the center)" : body.km ? `${(body.km/149597870.7).toFixed(3)} AU · ${body.km.toLocaleString()} km` : "Deep space";
        document.getElementById("solar-radius").textContent=body.radiusKm ? `${body.radiusKm.toLocaleString()} km` : body.type==="Star" ? "696,340 km" : body.type==="Moon" ? "Varies by moon" : body.type==="Deep-Space Probe" ? "Spacecraft" : "Planetary radius";
        document.getElementById("solar-period").textContent=body.period?`${body.period.toLocaleString()} days`:"Not applicable";
        document.getElementById("solar-temperature").textContent=body.temp || "Not applicable";
        document.getElementById("solar-parent").textContent=body.agency?`${body.agency} · ${body.parent || "Solar System"}`:body.parent || `${body.moons || 0} known moons`;
        document.getElementById("solar-overview").textContent=body.overview;
        const launch=document.getElementById("launch-earth-orbit");
        launch.hidden=body.id!=="earth";
        const image=document.getElementById("solar-photo");
        const placeholder=document.getElementById("solar-photo-placeholder");
        image.alt=body.name+" NASA image preview";
        image.hidden=true;image.removeAttribute("src");placeholder.textContent="Searching NASA image archive…";placeholder.hidden=false;
        const request=++dossierRequest;
        if(photoCache.has(body.name)) {
            applySolarPhoto(photoCache.get(body.name),request);
            return;
        }
        fetch("https://images-api.nasa.gov/search?q="+encodeURIComponent(body.name)+"&media_type=image")
            .then(response=>{if(!response.ok) throw new Error("NASA Images API returned "+response.status);return response.json();})
            .then(result=>{
                const items=result.collection && result.collection.items || [];
                const item=items.find(entry=>(entry.links||[]).some(link=>link.rel==="preview"&&link.href));
                const found=item?{url:item.links.find(link=>link.rel==="preview"&&link.href).href,title:(item.data&&item.data[0]&&item.data[0].title)||body.name}:null;
                photoCache.set(body.name,found);applySolarPhoto(found,request);
            })
            .catch(error=>{console.warn("Solar System image lookup failed for "+body.name+":",error);photoCache.set(body.name,null);applySolarPhoto(null,request);});
    }

    function applySolarPhoto(photo,request) {
        if(request!==dossierRequest) return;
        const image=document.getElementById("solar-photo");
        const placeholder=document.getElementById("solar-photo-placeholder");
        if(!photo) { placeholder.textContent="No NASA preview available; procedural 3D view remains active.";return; }
        image.onload=()=>{if(request===dossierRequest){image.hidden=false;placeholder.hidden=true;}};
        image.onerror=()=>{image.hidden=true;placeholder.hidden=false;placeholder.textContent="NASA preview unavailable; procedural 3D view remains active.";};
        image.src=photo.url;
    }

    function setMode(mode) {
        enabled=mode==="solar" || mode==="solar-system";
        solarGroup.visible=enabled;
        cameraFillLight.position.copy(camera.position);
        if(enabled && !focus) {
            focus=null;
            cameraTarget.copy(overviewCameraPosition);
        }
        return enabled;
    }

    function raycast(clientX,clientY,canvas) {
        const pointer=new THREE.Vector2((clientX/canvas.clientWidth)*2-1,-(clientY/canvas.clientHeight)*2+1);
        const raycaster=new THREE.Raycaster();
        raycaster.setFromCamera(pointer,camera);
        const hits=raycaster.intersectObjects(solarGroup.children,true);
        const projected=new THREE.Vector3();
        const seen=new Set();
        let selected=null,bestScore=Infinity,bestDistance=Infinity;
        hits.forEach(hit=>{
            const body=hit.object.userData.solarBody;
            if(!body||seen.has(body))return;
            seen.add(body);
            bodyPosition(body,projected);
            const depth=camera.position.distanceTo(projected);
            if(depth<=0)return;
            projected.project(camera);
            const dx=(projected.x+1)*canvas.clientWidth/2-clientX;
            const dy=(1-projected.y)*canvas.clientHeight/2-clientY;
            const radiusPixels=body.radius*canvas.clientHeight/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*depth);
            const score=Math.hypot(dx,dy)/Math.max(radiusPixels,5);
            if(score<bestScore||(score===bestScore&&hit.distance<bestDistance)){
                selected=body;bestScore=score;bestDistance=hit.distance;
            }
        });
        return selected;
    }

    function pointerDown(point) { dragging=true;previousPointer=point; }
    function pointerMove(point) {
        if(!dragging||!previousPointer)return;
        cameraOffset.x-=(point.x-previousPointer.x)*.006;
        cameraOffset.y+=(point.y-previousPointer.y)*.006;
        cameraOffset.y=Math.max(-1.5,Math.min(1.5,cameraOffset.y));
        previousPointer=point;
    }
    function pointerUp() { dragging=false;previousPointer=null; }
    function wheel(delta) { zoom=Math.max(.35,Math.min(8,zoom+delta*.001)); }

    function setOrbitsVisible(value) {
        orbitsEnabled=Boolean(value);
        updateOrbitHighlights();
        const button=document.getElementById("solar-orbits-toggle");
        if(button) {
            button.textContent="ORBITS "+(orbitsEnabled?"ON":"OFF");
            button.classList.toggle("active",orbitsEnabled);
            button.setAttribute("aria-pressed",String(orbitsEnabled));
        }
        return orbitsEnabled;
    }

    function tick(delta) {
        if(!enabled)return;
        const step=Math.min(delta || .016,.05)*speed;
        elapsed+=step;
        bodies.forEach(body=>{
            if(body.id!=="sun" && body.type!=="Deep-Space Probe" || body.type==="Deep-Space Probe" && body.parentId) {
                body.orbitPhase+=body.orbitSpeed*step;
                body.root.position.copy(orbitPosition(body,body.orbitPhase,new THREE.Vector3()));
            }
            body.mesh.rotation.y+=body.rotation*step*60;
        });
        if(focus) {
            bodyPosition(focus,focusTarget);
            const distance=Math.max(focus.radius*4.4,1.15)*zoom;
            const offset=cameraOffset.clone().normalize().multiplyScalar(distance);
            cameraTarget.copy(focusTarget).add(offset);
        } else cameraTarget.copy(overviewCameraPosition);
        camera.position.lerp(cameraTarget,.055);
        camera.lookAt(focus?focusTarget:new THREE.Vector3(0,0,0));
        cameraFillLight.position.copy(camera.position);
    }

    function init(targetScene,targetCamera) {
        scene=targetScene;camera=targetCamera;scene.add(solarGroup);
        document.querySelectorAll(".solar-jump-bar [data-focus]").forEach(button=>{
            button.addEventListener("click",()=>{
                document.querySelectorAll(".solar-jump-bar [data-focus]").forEach(item=>item.classList.remove("active"));
                button.classList.add("active");
                focusBody(button.dataset.focus);
            });
        });
        document.querySelectorAll(".solar-speed [data-speed]").forEach(button=>{
            button.addEventListener("click",()=>{
                setSpeed(Number(button.dataset.speed));
                document.querySelectorAll(".solar-speed [data-speed]").forEach(item=>item.classList.toggle("active",item===button));
            });
        });
        const orbitButton=document.getElementById("solar-orbits-toggle");
        if(orbitButton) orbitButton.addEventListener("click",()=>setOrbitsVisible(!orbitsEnabled));
        setOrbitsVisible(orbitsEnabled);
    }

    function setSpeed(value) { speed=value; }

    window.ORBITA_SOLAR={
        init,
        getBodies:()=>bodies.slice(),
        focusBody,
        getSolarGroup:()=>solarGroup,
        setMode,
        tick,
        raycast,
        setOrbitsVisible,
        getOrbitsVisible:()=>orbitsEnabled,
        pointerDown,
        pointerMove,
        pointerUp,
        wheel,
        setSpeed,
        getSpeed:()=>speed
    };
})();
