(function () {
    const svgNS = "http://www.w3.org/2000/svg";
    const photoCache = new Map();
    const captureCache = new Map();
    const nasaCaptureCache = new Map();
    const modelParts = {
        iss: [
            ["Pressurized Habitat Core", "Pressurized modules provide crew living, laboratory, and work space.", 0, 0.1, 0],
            ["Integrated Truss Backbone", "The truss carries power, thermal equipment, and external payloads.", 0, -0.075, 0],
            ["Copper-Gold Solar Arrays", "Photovoltaic wings convert sunlight into station electrical power.", 0, 0.53, 0],
            ["Cupola Observation Dome", "Seven windows support robotics operations and Earth observation.", -0.27, 0.03, 0],
            ["Thermal Radiators", "External radiator panels reject heat from station systems.", 0.21, -0.13, 0]
        ],
        tiangong: [
            ["Tianhe Core Module", "The core module provides control, crew quarters, and propulsion.", 0, 0.1, 0],
            ["Wentian & Mengtian Labs", "Laboratory modules host science racks and external experiments.", 0.29, 0.08, 0],
            ["Flexible Solar Wings", "Flexible photovoltaic arrays supply electrical power to the station.", 0.42, 0.2, 0],
            ["Forward Docking Hub", "The forward port supports crew and cargo spacecraft docking.", 0, 0.48, 0]
        ],
        starlink: [
            ["Flat-Panel Chassis", "The compact bus carries communications electronics and thermal hardware.", 0, 0, 0],
            ["Phased-Array User Antenna", "Electronically steered antennas link users to the broadband network.", 0, 0.015, 0.045],
            ["Single Shark-Fin Solar Wing", "The deployable wing powers the spacecraft throughout each orbit.", 0.22, 0, 0],
            ["Hall-Effect Ion Thruster", "Electric propulsion performs orbit raising and collision-avoidance maneuvers.", -0.1, -0.08, -0.04]
        ],
        navigation: [
            ["Gold-MLI Octagonal Bus", "The insulated bus houses navigation, power, and attitude systems.", 0, 0, 0],
            ["L-Band Phased Antenna Array", "L-band antennas broadcast precise timing and navigation signals.", 0, -0.21, 0],
            ["Twin Solar Wings", "Twin arrays provide power to the spacecraft and atomic clocks.", 0.38, 0, 0],
            ["Atomic Clock Payload", "Stable onboard clocks form the timing reference for navigation signals.", 0, 0.09, 0]
        ],
        geo: [
            ["High-Gain Parabolic Dish", "The reflector concentrates communications and relay signals.", 0.12, 0.18, 0.12],
            ["Optical Weather Imager Hood", "The instrument aperture collects visible and infrared Earth imagery.", 0, -0.2, 0.1],
            ["Gold-Foil Main Bus", "The insulated bus supports spacecraft electronics and thermal control.", 0, 0, 0],
            ["Solar Array Wings", "Large wings supply continuous power in geostationary orbit.", 0.45, 0, 0]
        ],
        "earth-observation": [
            ["Optical Telescope Barrel", "The optical assembly gathers reflected light for high-resolution imaging.", 0, -0.3, 0],
            ["Multispectral Sensor Payload", "Detector assemblies record multiple spectral bands of the surface.", 0, -0.4, 0],
            ["Angled Solar Array", "The articulated wing supplies power while maintaining Earth-pointing.", 0.4, 0.09, 0],
            ["X-Band Downlink Dish", "The high-rate downlink sends collected imagery to ground stations.", 0.1, 0.14, 0.08]
        ],
        telescope: [
            ["Optical Tube Assembly", "The telescope tube routes incoming light to the science instruments.", 0.25, 0, 0],
            ["Aperture Door", "The front door protects telescope optics when the observatory is not observing.", 0.4, 0, 0],
            ["Aft Equipment Shroud", "The aft section encloses support electronics and instrument interfaces.", -0.4, 0, 0],
            ["Dual Solar Arrays", "Solar wings provide electrical power to the orbiting observatory.", 0.32, 0, 0]
        ],
        debris: [
            ["Spent Upper Stage Hull", "The cylindrical tank section remains after the launch vehicle is spent.", 0, 0.04, 0],
            ["Main Engine Bell", "The nozzle expands exhaust flow to produce launch-stage thrust.", 0, -0.27, 0],
            ["Structural Adapter Ring", "The adapter transfers launch loads between the stage and payload.", 0, 0.14, 0]
        ]
    };

    const wikiArticles = [
        [/ISS|ZARYA|INTERNATIONAL SPACE STATION/i, "International_Space_Station"],
        [/TIANGONG|CSS STATION/i, "Tiangong_space_station"],
        [/STARLINK/i, "Starlink"],
        [/HUBBLE/i, "Hubble_Space_Telescope"],
        [/NAVIC|IRNSS/i, "IRNSS-1G"],
        [/GPS|NAVSTAR/i, "GPS_Block_III"],
        [/GALILEO/i, "Galileo_(satellite_navigation)"],
        [/INSAT/i, "INSAT-3DS"],
        [/CARTOSAT/i, "Cartosat-3"],
        [/GSAT/i, "GSAT-30"],
        [/EOS|OCEANSAT/i, "EOS-06"],
        [/SENTINEL.?2/i, "Sentinel-2"],
        [/LANDSAT.?9|LANDSAT/i, "Landsat_9"],
        [/GOES/i, "GOES-16"],
        [/NOAA/i, "NOAA-20"]
    ];

    let initialized = false;
    let selectedSatellite = null;
    let camera = null;
    let renderer = null;
    let active = false;
    let labelsEnabled = true;
    let panelHidden = false;
    let groundTrackVisible = true;
    let focused = false;
    let selectedPhotoKey = "";
    let photoRequest = 0;
    let groundKey = "";
    let groundRequest = 0;
    let setGroundTrackVisible = function () {};
    let onLayoutChange = function () {};
    let overlay, svg, labelLayer, reopenButton, captureCard, capturePlaceholder;
    let frameEntries = [];
    let selectedLabel = null;

    function modelKind(satellite) {
        return satellite && satellite.mesh && satellite.mesh.userData && satellite.mesh.userData.modelKind;
    }

    function partsFor(satellite) {
        const kind = modelKind(satellite);
        const entries = modelParts[kind] || [];
        return entries.map((part, index) => ({
            id: kind + "-" + index,
            name: part[0],
            explanation: part[1],
            offset: new THREE.Vector3(part[2], part[3], part[4])
        }));
    }

    function createSvgElement(name, attributes) {
        const element = document.createElementNS(svgNS, name);
        Object.keys(attributes).forEach(key => element.setAttribute(key, attributes[key]));
        return element;
    }

    function makeOverlay() {
        overlay = document.createElement("div");
        overlay.id = "inspector-overlay";
        overlay.setAttribute("aria-label", "3D spacecraft component annotations");
        svg = createSvgElement("svg", { "aria-hidden": "true" });
        labelLayer = document.createElement("div");
        labelLayer.className = "inspector-label-layer";
        overlay.append(svg, labelLayer);
        document.body.appendChild(overlay);

        reopenButton = document.createElement("button");
        reopenButton.id = "inspector-reopen";
        reopenButton.type = "button";
        reopenButton.textContent = "Show Panel";
        reopenButton.hidden = true;
        reopenButton.addEventListener("click", () => setPanelHidden(false));
        document.body.appendChild(reopenButton);

        document.querySelectorAll("[data-inspector-labels]").forEach(button => {
            button.addEventListener("click", () => setLabelsEnabled(!labelsEnabled));
        });
        document.querySelectorAll("[data-inspector-hide]").forEach(button => {
            button.addEventListener("click", () => togglePanel());
        });
        document.querySelectorAll("[data-ground-track]").forEach(button => {
            button.addEventListener("click", () => setGroundTrack(!groundTrackVisible));
        });

        const expandButton = document.getElementById("sheet-expand");
        if (expandButton) expandButton.addEventListener("click", toggleSheetExpanded);
        const grabber = document.querySelector(".sheet-grabber");
        if (grabber) {
            let startY = null;
            grabber.addEventListener("pointerdown", event => {
                startY = event.clientY;
                grabber.setPointerCapture(event.pointerId);
            });
            grabber.addEventListener("pointerup", event => {
                if (startY === null) return;
                const delta = event.clientY - startY;
                if (Math.abs(delta) > 18) setSheetExpanded(delta < 0);
                startY = null;
            });
            grabber.addEventListener("pointercancel", () => { startY = null; });
        }

        captureCard = document.getElementById("inspector-capture-card");
        capturePlaceholder = document.getElementById("capture-card-placeholder");
        document.getElementById("refresh-ground-view").addEventListener("click", () => {
            if (selectedSatellite) refreshGroundView(selectedSatellite, true);
        });
        document.getElementById("nadir-cam-img").addEventListener("click", openCaptureLightbox);
        document.querySelector(".cam-viewport").addEventListener("click", event => {
            if (event.target.id !== "nadir-cam-img") openCaptureLightbox();
        });

        syncCapturePlacement();
        window.addEventListener("resize", syncCapturePlacement);
        window.addEventListener("resize", render);
        updateControlButtons();
    }

    function init(options) {
        if (initialized) return;
        initialized = true;
        options = options || {};
        camera = options.camera || null;
        renderer = options.renderer || null;
        setGroundTrackVisible = options.setGroundTrackVisible || setGroundTrackVisible;
        onLayoutChange = options.onLayoutChange || onLayoutChange;
        makeOverlay();
    }

    function syncCapturePlacement() {
        if (!captureCard || !capturePlaceholder) return;
        const slot = window.matchMedia("(max-width: 767px)").matches
            ? document.getElementById("mobile-capture-slot")
            : capturePlaceholder;
        if (slot && captureCard.parentElement !== slot) slot.appendChild(captureCard);
    }

    function updateControlButtons() {
        document.querySelectorAll("[data-inspector-labels]").forEach(button => {
            button.textContent = labelsEnabled ? "Labels ON" : "Labels OFF";
            button.classList.toggle("active", labelsEnabled);
            button.setAttribute("aria-pressed", String(labelsEnabled));
        });
        document.querySelectorAll("[data-ground-track]").forEach(button => {
            button.textContent = groundTrackVisible ? "Ground Track ON" : "Ground Track OFF";
            button.classList.toggle("active", groundTrackVisible);
            button.setAttribute("aria-pressed", String(groundTrackVisible));
        });
        document.querySelectorAll("[data-inspector-hide]").forEach(button => {
            button.textContent = panelHidden ? "Show Panel" : "Hide Panel";
        });
        if (reopenButton) reopenButton.hidden = !panelHidden || !active || window.matchMedia("(max-width: 767px)").matches;
    }

    function setLabelsEnabled(value) {
        labelsEnabled = Boolean(value);
        if (overlay) overlay.classList.toggle("labels-disabled", !labelsEnabled);
        updateControlButtons();
    }

    function setGroundTrack(value) {
        groundTrackVisible = Boolean(value);
        setGroundTrackVisible(groundTrackVisible);
        updateControlButtons();
    }

    function setPanelHidden(value) {
        panelHidden = Boolean(value);
        const panel = document.getElementById("max-dossier");
        const sheet = document.getElementById("mobile-info-sheet");
        const mobile = window.matchMedia("(max-width: 767px)").matches;
        if (mobile && active) {
            sheet.classList.toggle("inspector-collapsed", panelHidden);
        } else {
            panel.classList.toggle("panel-hidden", panelHidden);
        }
        updateControlButtons();
        onLayoutChange();
    }

    function togglePanel() {
        setPanelHidden(!panelHidden);
    }

    function setSheetExpanded(expanded) {
        const sheet = document.getElementById("mobile-info-sheet");
        if (!sheet) return;
        sheet.classList.toggle("expanded", expanded);
        const button = document.getElementById("sheet-expand");
        if (button) button.textContent = expanded ? "Collapse" : "Expand";
        onLayoutChange();
    }

    function toggleSheetExpanded() {
        const sheet = document.getElementById("mobile-info-sheet");
        setSheetExpanded(!sheet.classList.contains("expanded"));
    }

    function setSatellite(satellite) {
        selectedSatellite = satellite || null;
        selectedLabel = null;
        if (labelLayer) buildLabels();
        selectedPhotoKey = "";
        updatePhoto(selectedSatellite);
        if (window.ORBITA_WEATHER) window.ORBITA_WEATHER.onSatelliteSelected(selectedSatellite);
        updateTelemetry(selectedSatellite, "", {});
    }

    function setFocused(satellite, isFocused) {
        focused = Boolean(isFocused && satellite);
        if (satellite && satellite !== selectedSatellite) setSatellite(satellite);
    }

    function setInspecting(isActive, satellite) {
        active = Boolean(isActive && satellite);
        if (satellite && satellite !== selectedSatellite) setSatellite(satellite);
        panelHidden = false;
        const panel = document.getElementById("max-dossier");
        const sheet = document.getElementById("mobile-info-sheet");
        if (panel) panel.classList.remove("panel-hidden");
        if (sheet) sheet.classList.remove("inspector-collapsed");
        document.body.classList.toggle("inspecting-satellite", active);
        if (overlay) overlay.classList.toggle("inspector-active", active);
        if (reopenButton) reopenButton.hidden = true;
        updateControlButtons();
        onLayoutChange();
        if (active && selectedSatellite) {
            updatePhoto(selectedSatellite);
            updateCapture(selectedSatellite, true);
        } else {
            hideCaptureCard();
        }
    }

    function wikipediaTitle(name) {
        const entry = wikiArticles.find(item => item[0].test(name || ""));
        return entry ? entry[1] : (name || "").replace(/\s*\([^)]*\)/g, "").trim().replace(/\s+/g, "_");
    }

    async function wikipediaPhoto(name) {
        const title = wikipediaTitle(name);
        const response = await fetch("https://en.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(title));
        if (!response.ok) throw new Error("Wikipedia summary returned " + response.status);
        const summary = await response.json();
        const image = summary.thumbnail && summary.thumbnail.source || summary.originalimage && summary.originalimage.source;
        return image ? { url: image, largeUrl: summary.originalimage && summary.originalimage.source || image, title: summary.title || name, credit: "Wikipedia", source: "wikipedia" } : null;
    }

    async function nasaPhoto(satellite) {
        const response = await fetch("https://images-api.nasa.gov/search?q=" + encodeURIComponent(satellite.name) + "&media_type=image");
        if (!response.ok) throw new Error("NASA Images API returned " + response.status);
        const result = await response.json();
        const items = result && result.collection && result.collection.items || [];
        for (const item of items) {
            const preview = (item.links || []).find(link => link.rel === "preview" && link.href);
            if (!preview) continue;
            const data = (item.data || [])[0] || {};
            const large = (item.links || []).find(link => link.rel === "alternate" && /~large\.(jpg|png)$/i.test(link.href));
            return { url: preview.href, largeUrl: large ? large.href : preview.href, title: data.title || satellite.name, credit: data.photographer || data.secondary_creator || data.center || "NASA", source: "nasa" };
        }
        return null;
    }

    function resolvePhoto(satellite) {
        if (!satellite || satellite.infoStatus === "NONE") return Promise.resolve(null);
        const key = satellite.name + ":" + satellite.infoStatus;
        if (photoCache.has(key)) return photoCache.get(key);
        const promise = wikipediaPhoto(satellite.name)
            .catch(error => {
                console.warn("Wikipedia spacecraft photo lookup failed for " + satellite.name + ":", error);
                return null;
            })
            .then(photo => photo || nasaPhoto(satellite).catch(error => {
                console.warn("NASA spacecraft photo lookup failed for " + satellite.name + ":", error);
                return null;
            }));
        photoCache.set(key, promise);
        return promise;
    }

    function photoCards() {
        return [
            { button: "photo-open-max", image: "photo-image-max", placeholder: "photo-placeholder-max", status: "photo-status-max", credit: "photo-credit-max" },
            { button: "photo-open-sheet", image: "photo-image-sheet", placeholder: "photo-placeholder-sheet", status: "photo-status-sheet", credit: "photo-credit-sheet" }
        ];
    }

    function setPhotoUnavailable(card, message) {
        const button = document.getElementById(card.button);
        const image = document.getElementById(card.image);
        const placeholder = document.getElementById(card.placeholder);
        const status = document.getElementById(card.status);
        const credit = document.getElementById(card.credit);
        const root = button.closest(".real-photo-card");
        root.classList.add("photo-unavailable");
        image.hidden = true;
        image.removeAttribute("src");
        placeholder.hidden = false;
        placeholder.textContent = message;
        button.disabled = true;
        status.textContent = "No public image";
        credit.textContent = "";
    }

    function setPhotoLoading(card) {
        const button = document.getElementById(card.button);
        const image = document.getElementById(card.image);
        const placeholder = document.getElementById(card.placeholder);
        const root = button.closest(".real-photo-card");
        root.classList.remove("photo-unavailable");
        image.hidden = true;
        image.removeAttribute("src");
        placeholder.hidden = false;
        placeholder.textContent = "Resolving public spacecraft photo…";
        button.disabled = true;
        document.getElementById(card.status).textContent = "Resolving image…";
        document.getElementById(card.credit).textContent = "";
    }

    function showPhoto(card, photo, satellite, request, allowNasaRetry) {
        if (request !== photoRequest || selectedSatellite !== satellite) return;
        if (!photo) {
            setPhotoUnavailable(card, "No public spacecraft photo available.");
            return;
        }
        const image = document.getElementById(card.image);
        const placeholder = document.getElementById(card.placeholder);
        const button = document.getElementById(card.button);
        const status = document.getElementById(card.status);
        const credit = document.getElementById(card.credit);
        image.alt = satellite.name + " spacecraft";
        image.dataset.fullSrc = photo.largeUrl || photo.url;
        image.onload = () => {
            if (request !== photoRequest || selectedSatellite !== satellite) return;
            image.hidden = false;
            placeholder.hidden = true;
            button.disabled = false;
            status.textContent = "Click to expand";
            credit.textContent = (photo.title ? photo.title + " · " : "") + photo.credit;
        };
        image.onerror = () => {
            image.onerror = null;
            if (allowNasaRetry && photo.source === "wikipedia") {
                nasaPhoto(satellite).then(result => showPhoto(card, result, satellite, request, false))
                    .catch(error => {
                        console.warn("NASA spacecraft photo fallback failed for " + satellite.name + ":", error);
                        setPhotoUnavailable(card, "No public spacecraft photo available.");
                    });
            } else {
                setPhotoUnavailable(card, "No public spacecraft photo available.");
            }
        };
        image.src = photo.url;
    }

    function updatePhoto(satellite) {
        if (!satellite) return;
        const key = satellite.name + ":" + satellite.infoStatus;
        if (selectedPhotoKey === key) return;
        selectedPhotoKey = key;
        const cards = photoCards();
        const request = ++photoRequest;
        if (satellite.infoStatus === "NONE") {
            cards.forEach(card => setPhotoUnavailable(card, "Classified / no public imagery."));
            return;
        }
        cards.forEach(setPhotoLoading);
        resolvePhoto(satellite).then(photo => {
            if (request !== photoRequest || selectedSatellite !== satellite) return;
            cards.forEach(card => showPhoto(card, photo, satellite, request, true));
        });
    }

    function updateTelemetry(satellite, region, fallback) {
        if (!satellite) return;
        if (window.ORBITA_WEATHER) window.ORBITA_WEATHER.updateSubSatellite(satellite);
        fallback = fallback || {};
        const values = {
            "d-norad": satellite.norad ? "#" + satellite.norad : "--",
            "d-agency": satellite.agency || fallback.agency || "--",
            "d-orbit-type": fallback.orbit || "Active orbital track",
            "d-altitude": Number.isFinite(satellite.alt) ? satellite.alt.toFixed(1) + " km" : "--",
            "d-velocity": Number.isFinite(satellite.vel) ? satellite.vel.toFixed(2) + " km/s" : "--",
            "d-latlon": Number.isFinite(satellite.lat) ? satellite.lat.toFixed(2) + "°, " + satellite.lon.toFixed(2) + "°" : "--"
        };
        Object.keys(values).forEach(id => {
            const element = document.getElementById(id);
            if (element) element.textContent = values[id];
        });
        const details = document.getElementById("sheet-inspector-details");
        details.replaceChildren();
        [
            ["NORAD", values["d-norad"]],
            ["AGENCY", values["d-agency"]],
            ["MISSION", satellite.details || fallback.details || "--"],
            ["ORBIT", values["d-orbit-type"]],
            ["OVER", region || "SCANNING"]
        ].forEach(item => {
            const row = document.createElement("div");
            const label = document.createElement("b");
            const value = document.createElement("span");
            label.textContent = item[0];
            value.textContent = item[1];
            row.append(label, value);
            details.appendChild(row);
        });
        if (active || (window.matchMedia("(max-width: 767px)").matches && document.getElementById("mobile-info-sheet").classList.contains("open"))) {
            updateCapture(satellite, false);
        }
    }

    function isGroundImager(satellite) {
        return satellite.tags && (satellite.tags.includes("IMAGING") || satellite.tags.includes("WEATHER") || satellite.tags.includes("STATION"));
    }

    function showCaptureCard(title) {
        captureCard.hidden = false;
        document.getElementById("ground-view-title").textContent = title;
    }

    function hideCaptureCard() {
        if (captureCard) captureCard.hidden = true;
        groundKey = "";
    }

    function captureKey(satellite) {
        return satellite.norad + ":" + (Math.round(satellite.lat * 2) / 2).toFixed(1) + ":" + (Math.round(satellite.lon * 2) / 2).toFixed(1);
    }

    function groundSnapshotUrl(lat, lon) {
        const time = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        const bbox = [
            Math.max(-90, lat - 3.5), lon - 4.5,
            Math.min(90, lat + 3.5), lon + 4.5
        ].map(value => value.toFixed(3)).join(",");
        return "https://wvs.earthdata.nasa.gov/api/v1/snapshot?REQUEST=GetSnapshot&TIME=" + time +
            "&BBOX=" + bbox + "&CRS=EPSG:4326&LAYERS=MODIS_Terra_CorrectedReflectance_TrueColor,Coastlines_15m&FORMAT=image/jpeg&WIDTH=512&HEIGHT=300";
    }

    function esriSnapshotUrl(lat, lon) {
        const bbox = [lon - 3, lat - 2, lon + 3, lat + 2].map(value => value.toFixed(3)).join(",");
        return "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=" + bbox +
            "&bboxSR=4326&imageSR=4326&size=512,300&format=jpg&f=image";
    }

    function setGroundImage(satellite, request, useFallback) {
        if (request !== groundRequest || selectedSatellite !== satellite) return;
        const image = document.getElementById("nadir-cam-img");
        image.dataset.fallback = useFallback ? "true" : "false";
        image.onerror = () => {
            image.onerror = null;
            if (!useFallback) setGroundImage(satellite, request, true);
            else document.getElementById("ground-view-stamp").textContent = "Ground view temporarily unavailable.";
        };
        image.onload = () => {
            if (request === groundRequest) document.getElementById("ground-view-stamp").textContent =
                "LIVE POSITION  ·  " + satellite.lat.toFixed(2) + "° / " + satellite.lon.toFixed(2) + (useFallback ? "  ·  ESRI" : "  ·  NASA GIBS");
        };
        image.src = useFallback ? esriSnapshotUrl(satellite.lat, satellite.lon) : groundSnapshotUrl(satellite.lat, satellite.lon);
    }

    function refreshGroundView(satellite, force) {
        const key = captureKey(satellite);
        if (!force && key === groundKey) return;
        groundKey = key;
        const request = ++groundRequest;
        document.getElementById("ground-view-stamp").textContent =
            "LIVE POSITION  ·  " + satellite.lat.toFixed(2) + "° / " + satellite.lon.toFixed(2) + "  ·  UPDATING";
        setGroundImage(satellite, request, false);
    }

    function setTelescopeCapture(satellite, force) {
        const key = "telescope:" + satellite.name;
        showCaptureCard("RECENT TELESCOPE CAPTURE");
        document.getElementById("cam-coords-tag").textContent = "NASA ARCHIVE";
        document.querySelector(".cam-reticle").hidden = true;
        document.getElementById("refresh-ground-view").hidden = true;
        document.querySelector(".cam-modes").hidden = true;
        if (!force && groundKey === key) return;
        groundKey = key;
        const request = ++groundRequest;
        const query = "Hubble Space Telescope nebula galaxy";
        let lookup = nasaCaptureCache.get(query);
        if (!lookup) {
            lookup = fetch("https://images-api.nasa.gov/search?q=" + encodeURIComponent(query) + "&media_type=image")
                .then(response => { if (!response.ok) throw new Error("NASA Images API returned " + response.status); return response.json(); })
                .then(result => {
                    const item = (result.collection && result.collection.items || []).find(entry => (entry.links || []).some(link => link.rel === "preview" && link.href));
                    if (!item) return null;
                    const data = (item.data || [])[0] || {};
                    const preview = item.links.find(link => link.rel === "preview" && link.href);
                    return { url: preview.href, title: data.title || "Hubble Space Telescope image", credit: data.center || data.photographer || "NASA" };
                });
            nasaCaptureCache.set(query, lookup);
        }
        lookup.then(imageData => {
            if (request !== groundRequest || selectedSatellite !== satellite) return;
            const image = document.getElementById("nadir-cam-img");
            if (!imageData) {
                document.getElementById("ground-view-stamp").textContent = "No recent public telescope capture found.";
                image.removeAttribute("src");
                return;
            }
            image.onload = null;
            image.onerror = () => { document.getElementById("ground-view-stamp").textContent = "NASA telescope preview unavailable."; };
            image.alt = imageData.title;
            image.dataset.caption = imageData.title + " · " + imageData.credit;
            image.src = imageData.url;
            document.getElementById("ground-view-stamp").textContent = imageData.title + " · " + imageData.credit;
        }).catch(error => {
            console.warn("NASA telescope capture lookup failed:", error);
            if (request === groundRequest) document.getElementById("ground-view-stamp").textContent = "NASA telescope archive is unavailable.";
        });
    }

    function updateCapture(satellite, force) {
        const kind = modelKind(satellite);
        const telescope = kind === "telescope";
        document.querySelector(".cam-reticle").hidden = telescope;
        document.getElementById("refresh-ground-view").hidden = telescope;
        document.querySelector(".cam-modes").hidden = telescope;
        if (telescope) {
            setTelescopeCapture(satellite, force);
        } else if (isGroundImager(satellite)) {
            showCaptureCard("LIVE GROUND VIEW BELOW SATELLITE");
            document.getElementById("cam-coords-tag").textContent = satellite.lat.toFixed(2) + "°, " + satellite.lon.toFixed(2) + "°";
            document.getElementById("nadir-cam-img").alt = "Earth imagery beneath " + satellite.name;
            document.getElementById("nadir-cam-img").dataset.caption = "Ground view below " + satellite.name + " · " + satellite.lat.toFixed(2) + "°, " + satellite.lon.toFixed(2) + "°";
            refreshGroundView(satellite, force);
        } else {
            hideCaptureCard();
        }
    }

    function openCaptureLightbox() {
        const image = document.getElementById("nadir-cam-img");
        if (!image.src) return;
        const lightbox = document.getElementById("photo-lightbox");
        const lightboxImage = document.getElementById("photo-lightbox-image");
        lightboxImage.src = image.src;
        lightboxImage.alt = image.alt || "Satellite capture";
        document.getElementById("photo-lightbox-caption").textContent = image.dataset.caption || image.alt;
        lightbox.hidden = false;
    }

    function buildLabels() {
        if (!labelLayer || !selectedSatellite) return;
        labelLayer.replaceChildren();
        svg.replaceChildren();
        frameEntries = partsFor(selectedSatellite).map(part => {
            const item = document.createElement("div");
            item.className = "inspector-callout";
            const button = document.createElement("button");
            button.type = "button";
            button.className = "inspector-callout-pill";
            button.textContent = part.name;
            button.setAttribute("aria-label", part.name + ". " + part.explanation);
            const toast = document.createElement("div");
            toast.className = "inspector-callout-toast";
            toast.textContent = part.explanation;
            toast.hidden = true;
            item.append(button, toast);
            const line = createSvgElement("path", { class: "inspector-leader" });
            const dot = createSvgElement("circle", { class: "inspector-anchor", r: "4" });
            button.addEventListener("click", () => {
                selectedLabel = selectedLabel === part.id ? null : part.id;
                frameEntries.forEach(entry => {
                    const selected = entry.part.id === selectedLabel;
                    entry.item.classList.toggle("selected", selected);
                    entry.toast.hidden = !selected;
                    entry.line.classList.toggle("selected", selected);
                    entry.dot.classList.toggle("selected", selected);
                });
            });
            labelLayer.appendChild(item);
            svg.append(line, dot);
            return { part, item, button, toast, line, dot, anchor: new THREE.Vector3(), side: "right", x: 0, y: 0 };
        });
        render();
    }

    function projectedBounds(object, width, height) {
        const box = new THREE.Box3().setFromObject(object);
        if (box.isEmpty()) return { minX: width * .5, maxX: width * .5, minY: height * .5, maxY: height * .5 };
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        const vector = new THREE.Vector3();
        for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) for (let z = 0; z < 2; z++) {
            vector.set(x ? box.max.x : box.min.x, y ? box.max.y : box.min.y, z ? box.max.z : box.min.z).project(camera);
            const sx = (vector.x + 1) * width * .5;
            const sy = (1 - vector.y) * height * .5;
            minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
            minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
        }
        return { minX, maxX, minY, maxY };
    }

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function arrangeLabels(bounds, area, width) {
        const labelWidth = Math.max(130, Math.min(196, area.right - area.left - 16));
        const leftX = clamp(bounds.minX - labelWidth - 16, area.left, area.right - labelWidth);
        const rightX = clamp(bounds.maxX + 16, area.left, area.right - labelWidth);
        const canUseBoth = rightX - leftX >= labelWidth + 8;
        const centerX = (bounds.minX + bounds.maxX) / 2;
        const groups = { left: [], right: [] };
        frameEntries.forEach((entry, index) => {
            const anchorX = entry.anchor.x;
            const wantsLeft = anchorX < centerX;
            entry.side = canUseBoth ? (wantsLeft ? "left" : "right") : "right";
            if (canUseBoth && groups[entry.side].length > Math.ceil(frameEntries.length / 2)) entry.side = entry.side === "left" ? "right" : "left";
            entry.x = entry.side === "left" ? leftX : rightX;
            entry.desiredY = entry.anchor.y - (entry.item.classList.contains("selected") ? 34 : 18);
            groups[entry.side].push(entry);
        });
        Object.keys(groups).forEach(side => {
            const entries = groups[side].sort((a, b) => a.desiredY - b.desiredY);
            const gap = 8;
            let cursor = area.top;
            entries.forEach(entry => {
                const height = entry.item.classList.contains("selected") ? 62 : 34;
                entry.y = Math.max(entry.desiredY, cursor);
                cursor = entry.y + height + gap;
            });
            const finalBottom = entries.length ? entries[entries.length - 1].y + (entries[entries.length - 1].item.classList.contains("selected") ? 62 : 34) : area.bottom;
            if (finalBottom > area.bottom) {
                const shift = finalBottom - area.bottom;
                entries.forEach(entry => { entry.y = Math.max(area.top, entry.y - shift); });
            }
        });
    }

    function drawLeader(entry) {
        const anchorX = entry.anchor.x;
        const anchorY = entry.anchor.y;
        const toastOpen = entry.item.classList.contains("selected");
        const labelHeight = toastOpen ? 62 : 34;
        const edgeX = entry.side === "left" ? entry.x + entry.item.offsetWidth : entry.x;
        const labelY = entry.y + (toastOpen ? 16 : labelHeight / 2);
        const elbowX = entry.side === "left" ? edgeX + 9 : edgeX - 9;
        entry.line.setAttribute("d", "M " + anchorX.toFixed(1) + " " + anchorY.toFixed(1) +
            " L " + elbowX.toFixed(1) + " " + anchorY.toFixed(1) +
            " L " + elbowX.toFixed(1) + " " + labelY.toFixed(1) +
            " L " + edgeX.toFixed(1) + " " + labelY.toFixed(1));
        entry.dot.setAttribute("cx", anchorX.toFixed(1));
        entry.dot.setAttribute("cy", anchorY.toFixed(1));
    }

    function render() {
        if (!initialized || !overlay || !camera || !renderer) return;
        const visible = active && labelsEnabled && selectedSatellite && !document.body.classList.contains("solar-mode");
        overlay.classList.toggle("inspector-active", Boolean(visible));
        if (!visible || !frameEntries.length) return;
        const width = window.innerWidth;
        const height = window.innerHeight;
        svg.setAttribute("viewBox", "0 0 " + width + " " + height);
        svg.setAttribute("width", width);
        svg.setAttribute("height", height);
        const visual = selectedSatellite.mesh && selectedSatellite.mesh.userData.visual;
        if (!visual) return;
        const bounds = projectedBounds(visual, width, height);
        const mobile = window.matchMedia("(max-width: 767px)").matches;
        const panel = document.getElementById("max-dossier");
        const sheet = document.getElementById("mobile-info-sheet");
        const panelIsOpen = active && !panelHidden && !mobile && panel.classList.contains("visible");
        const right = panelIsOpen ? panel.getBoundingClientRect().left - 12 : width - 12;
        const bottom = mobile && active && sheet.classList.contains("open")
            ? sheet.getBoundingClientRect().top - 12
            : height - 58;
        const area = { left: 10, right: Math.max(150, right), top: mobile ? 116 : 62, bottom: Math.max(190, bottom) };
        const projected = new THREE.Vector3();
        frameEntries.forEach(entry => {
            visual.localToWorld(projected.copy(entry.part.offset));
            projected.project(camera);
            entry.anchor.set((projected.x + 1) * width * .5, (1 - projected.y) * height * .5, projected.z);
            const inFront = projected.z > -1 && projected.z < 1;
            entry.item.hidden = !inFront;
            entry.line.style.display = inFront ? "" : "none";
            entry.dot.style.display = inFront ? "" : "none";
        });
        arrangeLabels(bounds, area, width);
        frameEntries.forEach(entry => {
            if (!entry.item.hidden) {
                entry.item.style.left = entry.x + "px";
                entry.item.style.top = entry.y + "px";
                entry.item.style.width = Math.max(130, Math.min(196, area.right - area.left - 16)) + "px";
                drawLeader(entry);
            }
        });
    }

    function getCameraFrame(currentCamera, desiredPosition, targetPosition, canvas) {
        if (!active || panelHidden || !selectedSatellite) return { position: desiredPosition, target: targetPosition };
        const mobile = window.matchMedia("(max-width: 767px)").matches;
        const panel = document.getElementById("max-dossier");
        const sheet = document.getElementById("mobile-info-sheet");
        const panelVisible = !mobile && panel && panel.classList.contains("visible");
        const sheetVisible = mobile && sheet && sheet.classList.contains("open");
        if (!panelVisible && !sheetVisible) return { position: desiredPosition, target: targetPosition };
        const distance = desiredPosition.distanceTo(targetPosition);
        const verticalFov = THREE.MathUtils.degToRad(currentCamera.fov);
        const viewportHeight = canvas.clientHeight || window.innerHeight;
        const cameraRight = new THREE.Vector3().subVectors(targetPosition, desiredPosition).normalize()
            .cross(currentCamera.up).normalize();
        const cameraUp = new THREE.Vector3().crossVectors(cameraRight, new THREE.Vector3().subVectors(targetPosition, desiredPosition).normalize()).normalize();
        let offset = new THREE.Vector3();
        if (panelVisible) {
            const panelWidth = panel.getBoundingClientRect().width;
            offset.addScaledVector(cameraRight, panelWidth * .5 * 2 * Math.tan(verticalFov * .5) * distance / viewportHeight);
        }
        if (sheetVisible) {
            const coveredHeight = viewportHeight - sheet.getBoundingClientRect().top;
            offset.addScaledVector(cameraUp, -coveredHeight * .5 * 2 * Math.tan(verticalFov * .5) * distance / viewportHeight);
        }
        return { position: desiredPosition.clone().add(offset), target: targetPosition.clone().add(offset) };
    }

    window.ORBITA_INSPECTOR = {
        init,
        onSatelliteSelected: setSatellite,
        onSatelliteFocused: setFocused,
        setInspecting,
        updatePhoto,
        updateTelemetry,
        getCameraFrame,
        render,
        setLabelsEnabled,
        setGroundTrack
    };
})();
