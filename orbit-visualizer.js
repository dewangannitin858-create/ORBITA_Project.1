(function () {
    const root = new THREE.Group();
    root.name = "ORBITA Earth Orbit Visualization";
    const constellationGroup = new THREE.Group();
    constellationGroup.name = "Filtered Satellite Constellation Orbits";
    const shellGroup = new THREE.Group();
    shellGroup.name = "Earth Altitude Reference Shells";
    root.add(constellationGroup, shellGroup);

    let earthGroup = null;
    let positionAt = null;
    let selectedPath = null;
    let selectedEnabled = true;
    let visible = true;
    let mode = "selected";
    let context = { satellites: [], selected: null, category: "ALL", infoFilter: "ALL", searchQuery: "" };

    function disposeGroup(group) {
        while (group.children.length) {
            const child = group.children[group.children.length - 1];
            group.remove(child);
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) child.material.forEach(material => material.dispose());
                else child.material.dispose();
            }
        }
    }

    function addShell(radius, color, opacity) {
        const material = new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity,
            wireframe: true,
            depthWrite: false
        });
        const shell = new THREE.Mesh(new THREE.SphereGeometry(radius, 36, 24), material);
        shellGroup.add(shell);
    }

    function makeShells(earthRadius) {
        disposeGroup(shellGroup);
        const scale = altitude => earthRadius * (1 + altitude / 6371 * 0.55);
        addShell(scale(200), 0x57d8eb, 0.12);
        addShell(scale(2000), 0x57d8eb, 0.2);
        addShell(scale(20200), 0xf0b95b, 0.22);
        addShell(scale(35786), 0xa99aff, 0.24);
    }

    function orbitPoints(sat) {
        const points = [];
        const now = new Date();
        for (let minute = -45; minute <= 45; minute += 2) {
            const date = new Date(now.getTime() + minute * 60000);
            const state = satellite.propagate(sat.satrec, date);
            if (!state || !state.position || !Number.isFinite(state.position.x)) continue;
            const geodetic = satellite.eciToGeodetic(state.position, satellite.gstime(date));
            points.push(positionAt(
                satellite.degreesLat(geodetic.latitude),
                satellite.degreesLong(geodetic.longitude),
                geodetic.height
            ));
        }
        return points;
    }

    function addConstellationPath(sat) {
        const points = orbitPoints(sat);
        if (points.length < 3) return;
        const material = new THREE.LineBasicMaterial({
            color: sat.color || 0x7b96b0,
            transparent: true,
            opacity: 0.16,
            depthWrite: false
        });
        constellationGroup.add(new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(points),
            material
        ));
    }

    function filteredSatellites() {
        return context.satellites.filter(sat => {
            const categoryMatch = context.category === "ALL" || sat.tags.includes(context.category) || sat === context.selected;
            const statusMatch = context.infoFilter === "ALL" || sat.infoStatus === context.infoFilter || sat === context.selected;
            const query = context.searchQuery;
            const searchMatch = !query || sat.name.toUpperCase().includes(query) || sat.norad.includes(query) || (sat.camera && sat.camera.toUpperCase().includes(query)) || sat === context.selected;
            return categoryMatch && statusMatch && searchMatch;
        });
    }

    function rebuildConstellation() {
        disposeGroup(constellationGroup);
        const candidates = filteredSatellites();
        const limit = 30;
        if (candidates.length <= limit) {
            candidates.forEach(addConstellationPath);
            return;
        }
        const stride = (candidates.length - 1) / (limit - 1);
        const sampled = [];
        for (let i = 0; i < limit; i++) sampled.push(candidates[Math.round(i * stride)]);
        if (context.selected && !sampled.includes(context.selected)) sampled[sampled.length - 1] = context.selected;
        sampled.forEach(addConstellationPath);
    }

    function setLegendVisible(value) {
        const legend = document.getElementById("altitude-shell-legend");
        if (legend) legend.hidden = !value;
    }

    function updateButtons() {
        document.querySelectorAll("[data-orbit-mode]").forEach(button => {
            const active = button.dataset.orbitMode === mode;
            button.classList.toggle("active", active);
            button.setAttribute("aria-pressed", String(active));
        });
    }

    function applyVisibility() {
        if (selectedPath) selectedPath.visible = visible && mode === "selected" && selectedEnabled;
        constellationGroup.visible = visible && mode === "constellation";
        shellGroup.visible = visible && mode === "shells";
        setLegendVisible(visible && mode === "shells");
    }

    function setMode(value) {
        const next = ["selected", "constellation", "shells", "off"].includes(value) ? value : "selected";
        mode = next;
        if (mode === "constellation") rebuildConstellation();
        applyVisibility();
        updateButtons();
        return mode;
    }

    function setContext(nextContext) {
        context = Object.assign({}, context, nextContext || {});
        if (mode === "constellation") rebuildConstellation();
    }

    function setSelectedPath(line) {
        selectedPath = line || null;
        applyVisibility();
    }

    function setSelectedVisible(value) {
        selectedEnabled = Boolean(value);
        applyVisibility();
    }

    function setVisible(value) {
        visible = Boolean(value);
        root.visible = visible;
        applyVisibility();
    }

    function init(options) {
        options = options || {};
        earthGroup = options.earthGroup;
        positionAt = options.positionAt;
        if (!earthGroup || typeof positionAt !== "function") throw new Error("Earth orbit visualizer requires earthGroup and positionAt.");
        earthGroup.add(root);
        makeShells(options.earthRadius || 4.35);
        document.querySelectorAll("[data-orbit-mode]").forEach(button => {
            button.addEventListener("click", () => setMode(button.dataset.orbitMode));
        });
        setMode("selected");
        setVisible(true);
    }

    window.ORBITA_ORBITS = {
        init,
        setMode,
        setContext,
        setSelectedPath,
        setSelectedVisible,
        setVisible,
        getMode: () => mode,
        getGroup: () => root
    };
})();
