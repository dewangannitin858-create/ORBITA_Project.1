(function () {
    "use strict";

    const DEG = Math.PI / 180;
    const RAD = 180 / Math.PI;
    const PASS_LIMIT_MINUTES = 24 * 60;
    const MIN_ELEVATION = 10;
    const PASS_STEP_SECONDS = 60;
    const REFINEMENT_SECONDS = 10;
    const CITY_LIGHTS = [
        ["Raipur", 21.25, 81.63, 0.9], ["Delhi", 28.61, 77.21, 1.5], ["Mumbai", 19.08, 72.88, 1.45],
        ["Bengaluru", 12.97, 77.59, 1.2], ["Kolkata", 22.57, 88.36, 1.15], ["Chennai", 13.08, 80.27, 1.1],
        ["Tokyo", 35.68, 139.69, 1.65], ["Seoul", 37.57, 126.98, 1.25], ["Shanghai", 31.23, 121.47, 1.35],
        ["Beijing", 39.90, 116.41, 1.2], ["Hong Kong", 22.32, 114.17, 1.1], ["Singapore", 1.35, 103.82, 1.1],
        ["London", 51.51, -0.13, 1.55], ["Paris", 48.86, 2.35, 1.45], ["Berlin", 52.52, 13.40, 1.15],
        ["Moscow", 55.76, 37.62, 1.25], ["Istanbul", 41.01, 28.98, 1.0], ["Rome", 41.90, 12.50, 0.95],
        ["New York", 40.71, -74.01, 1.7], ["Washington", 38.91, -77.04, 1.2], ["Chicago", 41.88, -87.63, 1.1],
        ["Los Angeles", 34.05, -118.24, 1.25], ["San Francisco", 37.77, -122.42, 0.95], ["Mexico City", 19.43, -99.13, 1.2],
        ["Sao Paulo", -23.55, -46.63, 1.35], ["Rio de Janeiro", -22.91, -43.17, 1.0], ["Buenos Aires", -34.60, -58.38, 1.05],
        ["Cairo", 30.04, 31.24, 1.1], ["Lagos", 6.52, 3.38, 0.95], ["Johannesburg", -26.20, 28.04, 1.0],
        ["Dubai", 25.20, 55.27, 1.0], ["Riyadh", 24.71, 46.68, 0.9], ["Sydney", -33.87, 151.21, 1.15],
        ["Melbourne", -37.81, 144.96, 0.95], ["Perth", -31.95, 115.86, 0.75]
    ];
    const QUICK_CITIES = [
        { name: "Raipur", lat: 21.2514, lon: 81.6296 },
        { name: "Bengaluru", lat: 12.9716, lon: 77.5946 },
        { name: "New Delhi", lat: 28.6139, lon: 77.2090 },
        { name: "Mumbai", lat: 19.0760, lon: 72.8777 },
        { name: "Tokyo", lat: 35.6762, lon: 139.6503 },
        { name: "New York", lat: 40.7128, lon: -74.0060 }
    ];
    const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

    let app = null;
    let earthGroup = null;
    let earthRadius = 0;
    let sunLight = null;
    let overlayMesh = null;
    let sunUniform = null;
    let cityTexture = null;
    let overlayEnabled = true;
    let mode = "earth";
    let currentObserver = { name: "Raipur", latitude: 21.2514, longitude: 81.6296 };
    let predictionSequence = 0;
    let countdownTimer = null;
    let lastSunUpdate = 0;
    let activePasses = [];

    function byId(id) {
        return document.getElementById(id);
    }

    function radians(value) {
        return value * DEG;
    }

    function wrapLongitude(value) {
        return ((value + 180) % 360 + 360) % 360 - 180;
    }

    function vectorForLatLon(latitude, longitude) {
        const lat = radians(latitude);
        const lon = radians(longitude);
        return new THREE.Vector3(
            Math.cos(lat) * Math.cos(lon),
            Math.sin(lat),
            -Math.cos(lat) * Math.sin(lon)
        ).normalize();
    }

    function solarCoordinates(date) {
        const julianDay = date.getTime() / 86400000 + 2440587.5;
        const centuries = (julianDay - 2451545.0) / 36525;
        const meanLongitude = (280.46646 + centuries * (36000.76983 + centuries * 0.0003032)) % 360;
        const meanAnomaly = radians(357.52911 + centuries * (35999.05029 - 0.0001537 * centuries));
        const eccentricity = 0.016708634 - centuries * (0.000042037 + 0.0000001267 * centuries);
        const equationOfCenter =
            Math.sin(meanAnomaly) * (1.914602 - centuries * (0.004817 + 0.000014 * centuries))
            + Math.sin(2 * meanAnomaly) * (0.019993 - 0.000101 * centuries)
            + Math.sin(3 * meanAnomaly) * 0.000289;
        const omega = radians(125.04 - 1934.136 * centuries);
        const apparentLongitude = radians(meanLongitude + equationOfCenter - 0.00569 - 0.00478 * Math.sin(omega));
        const meanObliquity = 23 + (26 + (21.448 - centuries * (46.815 + centuries * (0.00059 - centuries * 0.001813))) / 60) / 60;
        const obliquity = radians(meanObliquity + 0.00256 * Math.cos(omega));
        const rightAscension = Math.atan2(Math.cos(obliquity) * Math.sin(apparentLongitude), Math.cos(apparentLongitude));
        const declination = Math.asin(Math.sin(obliquity) * Math.sin(apparentLongitude));
        const gmst = window.satellite.gstime(date);
        const subsolarLongitude = wrapLongitude((rightAscension - gmst) * RAD);

        return {
            rightAscension,
            declination,
            latitude: declination * RAD,
            longitude: subsolarLongitude,
            direction: vectorForLatLon(declination * RAD, subsolarLongitude),
            eciDirection: new THREE.Vector3(
                Math.cos(declination) * Math.cos(rightAscension),
                Math.cos(declination) * Math.sin(rightAscension),
                Math.sin(declination)
            ).normalize()
        };
    }

    function makeCityLightsTexture() {
        const canvas = document.createElement("canvas");
        canvas.width = 2048;
        canvas.height = 1024;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas 2D context is unavailable for procedural city lights.");
        context.fillStyle = "#000";
        context.fillRect(0, 0, canvas.width, canvas.height);

        let seed = 0x4f524249;
        const random = function () {
            seed = (seed * 1664525 + 1013904223) >>> 0;
            return seed / 4294967296;
        };
        context.globalCompositeOperation = "lighter";

        CITY_LIGHTS.forEach((city, cityIndex) => {
            const x = ((city[2] + 180) / 360) * canvas.width;
            const y = ((90 - city[1]) / 180) * canvas.height;
            const intensity = city[3];
            const glow = context.createRadialGradient(x, y, 0, x, y, 18 + intensity * 12);
            glow.addColorStop(0, "rgba(255, 185, 87," + Math.min(0.72, 0.28 * intensity) + ")");
            glow.addColorStop(0.25, "rgba(255, 153, 55," + Math.min(0.36, 0.13 * intensity) + ")");
            glow.addColorStop(1, "rgba(255, 128, 38,0)");
            context.fillStyle = glow;
            context.fillRect(x - 34, y - 34, 68, 68);

            const count = Math.round(24 + intensity * 34);
            for (let point = 0; point < count; point++) {
                const angle = random() * Math.PI * 2;
                const spread = Math.pow(random(), 0.68) * (8 + intensity * 13);
                const px = x + Math.cos(angle) * spread;
                const py = y + Math.sin(angle) * spread * 0.72;
                const alpha = 0.22 + random() * 0.7;
                const radius = 0.55 + random() * (cityIndex % 4 === 0 ? 1.15 : 0.8);
                context.beginPath();
                context.fillStyle = "rgba(255, " + Math.round(159 + random() * 82) + ", " + Math.round(67 + random() * 90) + ", " + alpha + ")";
                context.arc(px, py, radius, 0, Math.PI * 2);
                context.fill();
                if (px < 14) {
                    context.beginPath();
                    context.arc(px + canvas.width, py, radius, 0, Math.PI * 2);
                    context.fill();
                } else if (px > canvas.width - 14) {
                    context.beginPath();
                    context.arc(px - canvas.width, py, radius, 0, Math.PI * 2);
                    context.fill();
                }
            }
        });

        context.globalCompositeOperation = "source-over";
        cityTexture = new THREE.CanvasTexture(canvas);
        cityTexture.wrapS = THREE.RepeatWrapping;
        cityTexture.minFilter = THREE.LinearMipmapLinearFilter;
        cityTexture.magFilter = THREE.LinearFilter;
        cityTexture.generateMipmaps = true;
        if (THREE.SRGBColorSpace !== undefined && "colorSpace" in cityTexture) {
            cityTexture.colorSpace = THREE.SRGBColorSpace;
        } else if (THREE.sRGBEncoding !== undefined) {
            cityTexture.encoding = THREE.sRGBEncoding;
        }
        cityTexture.needsUpdate = true;
        return cityTexture;
    }

    function createTerminatorOverlay() {
        const material = new THREE.ShaderMaterial({
            uniforms: {
                uSunDirection: { value: new THREE.Vector3(1, 0, 0) },
                uCityLights: { value: cityTexture }
            },
            vertexShader: [
                "varying vec3 vLocalPosition;",
                "varying vec2 vUv;",
                "void main() {",
                "  vLocalPosition = normalize(position);",
                "  vUv = uv;",
                "  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);",
                "}"
            ].join("\n"),
            fragmentShader: [
                "uniform vec3 uSunDirection;",
                "uniform sampler2D uCityLights;",
                "varying vec3 vLocalPosition;",
                "varying vec2 vUv;",
                "void main() {",
                "  float sunDot = dot(normalize(vLocalPosition), normalize(uSunDirection));",
                "  float day = smoothstep(-0.035, 0.075, sunDot);",
                "  float night = 1.0 - day;",
                "  float twilight = 1.0 - smoothstep(0.015, 0.19, abs(sunDot));",
                "  float lights = texture2D(uCityLights, vUv).r * (1.0 - smoothstep(-0.08, 0.12, sunDot));",
                "  vec3 nightTint = vec3(0.008, 0.021, 0.055);",
                "  vec3 twilightTint = mix(vec3(0.95, 0.29, 0.08), vec3(0.12, 0.34, 0.58), smoothstep(-0.15, 0.15, sunDot));",
                "  vec3 cityGlow = vec3(1.0, 0.48, 0.12) * lights * 2.4;",
                "  float alpha = clamp(night * 0.34 + twilight * 0.22 + lights * 0.84, 0.0, 0.94);",
                "  vec3 color = nightTint * night + twilightTint * twilight * 0.62 + cityGlow;",
                "  gl_FragColor = vec4(color, alpha);",
                "}"
            ].join("\n"),
            transparent: true,
            depthWrite: false,
            depthTest: true,
            side: THREE.FrontSide
        });
        sunUniform = material.uniforms.uSunDirection;
        overlayMesh = new THREE.Mesh(
            new THREE.SphereGeometry(earthRadius * 1.004, 96, 64),
            material
        );
        overlayMesh.name = "ORBITA real-time day-night terminator and city lights";
        overlayMesh.renderOrder = 2;
        overlayMesh.visible = overlayEnabled && mode === "earth";
        earthGroup.add(overlayMesh);
    }

    function updateSolarState(force) {
        const now = Date.now();
        if (!force && now - lastSunUpdate < 1000) return;
        lastSunUpdate = now;
        const sun = solarCoordinates(new Date(now));
        if (sunUniform) sunUniform.value.copy(sun.direction);
        if (earthGroup && sunLight) {
            earthGroup.updateMatrixWorld(true);
            const worldDirection = sun.direction.clone().multiplyScalar(earthRadius * 2);
            earthGroup.localToWorld(worldDirection);
            sunLight.position.copy(worldDirection);
        }
    }

    function setDayNight(enabled) {
        overlayEnabled = Boolean(enabled);
        if (overlayMesh) overlayMesh.visible = overlayEnabled && mode === "earth";
        const button = byId("day-night-toggle");
        if (button) {
            button.dataset.tip = "Day/Night: " + (overlayEnabled ? "ON" : "OFF");
            button.setAttribute("aria-label", "Toggle day/night terminator and city lights. Currently " + (overlayEnabled ? "on" : "off"));
            button.title = "Day/Night: " + (overlayEnabled ? "ON" : "OFF");
            button.setAttribute("aria-pressed", String(overlayEnabled));
            button.classList.toggle("active", overlayEnabled);
        }
        return overlayEnabled;
    }

    function setMode(nextMode) {
        mode = nextMode === "solar" ? "solar" : "earth";
        if (overlayMesh) overlayMesh.visible = overlayEnabled && mode === "earth";
        const dayButton = byId("day-night-toggle");
        const passButton = byId("pass-dock-button");
        const mobilePassButton = byId("pass-mobile-floating");
        if (dayButton) dayButton.hidden = mode === "solar";
        if (passButton) passButton.hidden = mode === "solar";
        if (mobilePassButton) mobilePassButton.hidden = mode === "solar";
        if (mode === "solar") closePanel();
    }

    function updateStatus(text, isError) {
        const status = byId("pass-status");
        if (!status) return;
        status.textContent = text;
        status.classList.toggle("error", Boolean(isError));
    }

    function setObserver(observer) {
        currentObserver = {
            name: observer.name,
            latitude: Number(observer.latitude),
            longitude: Number(observer.longitude)
        };
        const label = byId("pass-observer-name");
        if (label) label.textContent = currentObserver.name;
        updateStatus("Observer: " + currentObserver.name + " · " + currentObserver.latitude.toFixed(2) + "°, " + currentObserver.longitude.toFixed(2) + "°", false);
        return currentObserver;
    }

    function openPanel() {
        if (!app) return;
        if (app.getMode() !== "earth") app.setMode("earth");
        if (window.matchMedia("(max-width: 767px)").matches
            && window.ORBITA_MOBILE
            && window.ORBITA_MOBILE.isOpen()) {
            window.ORBITA_MOBILE.setState("peek");
        }
        if (typeof window.closeAllDrawers === "function") window.closeAllDrawers();
        const panel = byId("drawer-passes");
        const button = byId("pass-dock-button");
        if (panel) panel.classList.add("open");
        if (button) button.classList.add("active");
        startCountdown();
    }

    function closePanel() {
        const panel = byId("drawer-passes");
        const button = byId("pass-dock-button");
        if (panel) panel.classList.remove("open");
        if (button) button.classList.remove("active");
        if (countdownTimer !== null) {
            window.clearInterval(countdownTimer);
            countdownTimer = null;
        }
    }

    function togglePanel() {
        const panel = byId("drawer-passes");
        if (panel && panel.classList.contains("open")) closePanel();
        else openPanel();
    }

    function formatCountdown(timestamp) {
        const remaining = Math.max(0, Math.ceil((timestamp - Date.now()) / 1000));
        if (remaining <= 0) return "OVERHEAD NOW";
        const hours = Math.floor(remaining / 3600);
        const minutes = Math.floor((remaining % 3600) / 60);
        const seconds = remaining % 60;
        if (hours) return "in " + hours + "h " + minutes + "m " + seconds + "s";
        if (minutes) return "in " + minutes + "m " + seconds + "s";
        return "in " + seconds + "s";
    }

    function updateCountdowns() {
        document.querySelectorAll(".pass-countdown[data-aos]").forEach(node => {
            node.textContent = formatCountdown(Number(node.dataset.aos));
        });
    }

    function startCountdown() {
        if (countdownTimer !== null) window.clearInterval(countdownTimer);
        countdownTimer = window.setInterval(() => {
            const panel = byId("drawer-passes");
            if (!panel || !panel.classList.contains("open")) {
                window.clearInterval(countdownTimer);
                countdownTimer = null;
                return;
            }
            updateCountdowns();
        }, 1000);
    }

    function createQuickPicks() {
        const container = byId("pass-quick-picks");
        if (!container) return;
        container.textContent = "";
        const stations = app.getGroundStations();
        QUICK_CITIES.concat(stations).forEach(place => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "pass-chip";
            button.textContent = place.name;
            button.addEventListener("click", () => {
                setObserver({
                    name: place.name,
                    latitude: place.latitude !== undefined ? place.latitude : place.lat,
                    longitude: place.longitude !== undefined ? place.longitude : place.lon
                });
                runPrediction();
            });
            container.appendChild(button);
        });
    }

    function geocodeObserver(query) {
        const url = "https://geocoding-api.open-meteo.com/v1/search?name="
            + encodeURIComponent(query) + "&count=1&language=en&format=json";
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 8000);
        return fetch(url, { signal: controller.signal }).then(response => {
            if (!response.ok) throw new Error("City search returned HTTP " + response.status + ".");
            return response.json();
        }).then(data => {
            if (!data.results || !data.results.length) throw new Error("No matching city was found.");
            const result = data.results[0];
            const name = [result.name, result.admin1, result.country].filter(Boolean).join(", ");
            return {
                name,
                latitude: Number(result.latitude),
                longitude: Number(result.longitude)
            };
        }).finally(() => window.clearTimeout(timeout));
    }

    function searchObserver() {
        const input = byId("pass-city-search");
        const query = input ? input.value.trim() : "";
        if (!query) {
            updateStatus("Enter a city name to search.", true);
            return Promise.resolve(false);
        }
        updateStatus("Searching for " + query + "…", false);
        return geocodeObserver(query).then(observer => {
            setObserver(observer);
            return runPrediction();
        }).catch(error => {
            updateStatus(error.message || "City search is unavailable right now.", true);
            return false;
        });
    }

    function useGps() {
        if (!navigator.geolocation) {
            updateStatus("Location access is not available in this browser.", true);
            return;
        }
        updateStatus("Waiting for location permission…", false);
        navigator.geolocation.getCurrentPosition(position => {
            setObserver({
                name: "My Location",
                latitude: position.coords.latitude,
                longitude: position.coords.longitude
            });
            runPrediction();
        }, error => {
            const message = error.code === error.PERMISSION_DENIED
                ? "Location permission was denied. Choose a city or ground station instead."
                : error.code === error.TIMEOUT
                    ? "Location request timed out. Choose a city or ground station instead."
                    : "Could not determine your location. Choose a city or ground station instead.";
            updateStatus(message, true);
        }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
    }

    function resolveTargetSet(selection) {
        const satellites = app.getSatellites();
        const selected = app.getSelectedTelemetry();
        const find = predicate => satellites.find(predicate);
        const keyTarget = (key, namePart) => find(item => item.key === key || item.name.toUpperCase().includes(namePart));
        const targets = [];
        const add = item => {
            if (item && item.satrec && !targets.includes(item)) targets.push(item);
        };

        if (selection === "selected") {
            add(selected && find(item => item.name === selected.name));
        } else if (selection === "ISS") {
            add(keyTarget("ISS", "ISS"));
        } else if (selection === "TIANGONG") {
            add(keyTarget("TIANGONG", "TIANGONG"));
        } else if (selection === "HUBBLE") {
            add(keyTarget("HUBBLE", "HUBBLE"));
        } else if (selection === "CARTOSAT") {
            add(keyTarget("CARTOSAT", "CARTOSAT-3"));
        } else if (selection === "INSAT") {
            add(find(item => /INSAT|EOS-06|OCEANSAT/.test(item.name.toUpperCase())));
        } else if (selection === "STARLINK") {
            add(find(item => item.name.toUpperCase().includes("STARLINK")));
        } else {
            add(keyTarget("ISS", "ISS"));
            add(keyTarget("TIANGONG", "TIANGONG"));
            add(keyTarget("HUBBLE", "HUBBLE"));
            add(keyTarget("CARTOSAT", "CARTOSAT-3"));
            add(find(item => item.name.toUpperCase().includes("INSAT")));
            add(find(item => item.name.toUpperCase().includes("EOS-06")));
            add(find(item => item.name.toUpperCase().includes("STARLINK")));
            add(selected && find(item => item.name === selected.name));
        }
        return targets;
    }

    function targetSelection() {
        const select = byId("pass-target-select");
        return select ? select.value : "all";
    }

    function lookAt(satrec, observer, timestamp) {
        const date = new Date(timestamp);
        const propagated = window.satellite.propagate(satrec, date);
        if (!propagated || !propagated.position || !Number.isFinite(propagated.position.x)) return null;
        const gmst = window.satellite.gstime(date);
        const ecf = window.satellite.eciToEcf(propagated.position, gmst);
        const observerGd = {
            latitude: radians(observer.latitude),
            longitude: radians(observer.longitude),
            height: 0
        };
        const look = window.satellite.ecfToLookAngles(observerGd, ecf);
        if (!look || !Number.isFinite(look.elevation) || !Number.isFinite(look.azimuth)) return null;
        return {
            elevation: look.elevation * RAD,
            azimuth: (look.azimuth * RAD + 360) % 360,
            position: propagated.position
        };
    }

    function refineThreshold(satrec, observer, low, high, wantAbove) {
        let lo = low;
        let hi = high;
        while (hi - lo > REFINEMENT_SECONDS * 1000) {
            const middle = Math.floor((lo + hi) / 2);
            const sample = lookAt(satrec, observer, middle);
            const above = Boolean(sample && sample.elevation >= MIN_ELEVATION);
            if (above === wantAbove) hi = middle;
            else lo = middle;
        }
        return wantAbove ? hi : lo;
    }

    function isSatelliteSunlit(position, sunDirection) {
        const alongSun = position.x * sunDirection.x + position.y * sunDirection.y + position.z * sunDirection.z;
        if (alongSun >= 0) return true;
        const perpendicularX = position.x - sunDirection.x * alongSun;
        const perpendicularY = position.y - sunDirection.y * alongSun;
        const perpendicularZ = position.z - sunDirection.z * alongSun;
        return Math.hypot(perpendicularX, perpendicularY, perpendicularZ) > 6378.137;
    }

    function isNightForObserver(observer, sun) {
        const observerLat = radians(observer.latitude);
        const observerLon = radians(observer.longitude);
        const cosZenith = Math.sin(observerLat) * Math.sin(sun.declination)
            + Math.cos(observerLat) * Math.cos(sun.declination) * Math.cos(observerLon - radians(sun.longitude));
        return cosZenith < Math.cos(radians(96));
    }

    function visibilityForPass(observer, sun, satellitePosition) {
        if (!isNightForObserver(observer, sun)) return "Daylight Pass";
        return isSatelliteSunlit(satellitePosition, sun.eciDirection)
            ? "Visual / Night Pass"
            : "Night Pass · satellite eclipsed";
    }

    function refinePeak(satrec, observer, start, end, around) {
        const from = Math.max(start, around - 60000);
        const to = Math.min(end, around + 60000);
        let peakTime = around;
        let peak = lookAt(satrec, observer, around);
        for (let time = from; time <= to; time += REFINEMENT_SECONDS * 1000) {
            const sample = lookAt(satrec, observer, time);
            if (sample && (!peak || sample.elevation > peak.elevation)) {
                peak = sample;
                peakTime = time;
            }
        }
        return peak ? { time: peakTime, sample: peak } : null;
    }

    function findPreviousRise(satrec, observer, timestamp) {
        let aboveTime = timestamp;
        const samplesToCheck = 3 * 60;
        for (let index = 1; index <= samplesToCheck; index++) {
            const time = timestamp - index * PASS_STEP_SECONDS * 1000;
            const sample = lookAt(satrec, observer, time);
            if (!sample || sample.elevation < MIN_ELEVATION) {
                return refineThreshold(satrec, observer, time, aboveTime, true);
            }
            aboveTime = time;
        }
        return null;
    }

    function predictSatellite(satelliteItem, observer, startTime) {
        const satrec = satelliteItem.satrec;
        const endTime = startTime + PASS_LIMIT_MINUTES * 60000;
        let previousTime = startTime;
        let previous = lookAt(satrec, observer, previousTime);
        let inside = Boolean(previous && previous.elevation >= MIN_ELEVATION);
        const previousRise = inside ? findPreviousRise(satrec, observer, startTime) : null;
        let riseTime = inside ? previousRise || startTime : null;
        let risingNow = inside;
        let peakTime = inside ? startTime : null;
        let peakSample = previous;
        const passes = [];

        for (let time = startTime + PASS_STEP_SECONDS * 1000; time <= endTime; time += PASS_STEP_SECONDS * 1000) {
            const current = lookAt(satrec, observer, time);
            const above = Boolean(current && current.elevation >= MIN_ELEVATION);
            if (!inside && above) {
                riseTime = refineThreshold(satrec, observer, previousTime, time, true);
                risingNow = false;
                peakTime = time;
                peakSample = current;
                inside = true;
            } else if (inside && above && current.elevation > peakSample.elevation) {
                peakTime = time;
                peakSample = current;
            } else if (inside && !above) {
                const setTime = refineThreshold(satrec, observer, previousTime, time, false);
                const refined = refinePeak(satrec, observer, riseTime, setTime, peakTime);
                if (refined) {
                    const sun = solarCoordinates(new Date(refined.time));
                    passes.push({
                        satellite: satelliteItem,
                        name: satelliteItem.name,
                        riseTime,
                        peakTime: refined.time,
                        setTime,
                        maxElevation: refined.sample.elevation,
                        azimuth: refined.sample.azimuth,
                        durationMinutes: (setTime - riseTime) / 60000,
                        visibility: visibilityForPass(observer, sun, refined.sample.position),
                        ongoing: risingNow
                    });
                }
                inside = false;
                riseTime = null;
                peakTime = null;
                peakSample = null;
            }
            previous = current;
            previousTime = time;
        }
        if (inside && risingNow && peakTime !== null) {
            const refined = refinePeak(satrec, observer, startTime, endTime, peakTime);
            if (refined) {
                const sun = solarCoordinates(new Date(refined.time));
                passes.push({
                    satellite: satelliteItem,
                    name: satelliteItem.name,
                    riseTime: startTime,
                    peakTime: refined.time,
                    setTime: endTime,
                    maxElevation: refined.sample.elevation,
                    azimuth: refined.sample.azimuth,
                    durationMinutes: PASS_LIMIT_MINUTES,
                    durationLabel: "≥ 24 h · still visible",
                    visibility: visibilityForPass(observer, sun, refined.sample.position),
                    ongoing: true,
                    continuous: true
                });
            }
        }
        return passes;
    }

    function createPassCard(pass) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "pass-result";
        button.addEventListener("click", () => {
            app.setMode("earth");
            app.focusSatellite(pass.satellite.name);
            closePanel();
        });

        const top = document.createElement("span");
        top.className = "pass-result-top";
        const name = document.createElement("b");
        name.textContent = pass.name;
        const countdown = document.createElement("strong");
        countdown.className = "pass-countdown";
        countdown.dataset.aos = String(pass.riseTime);
        countdown.textContent = pass.ongoing ? "OVERHEAD NOW" : formatCountdown(pass.riseTime);
        top.append(name, countdown);

        const details = document.createElement("span");
        details.className = "pass-result-details";
        const aosLabel = pass.continuous
            ? "Continuous visibility"
            : pass.ongoing
                ? new Date(pass.riseTime).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + " · ongoing"
                : new Date(pass.riseTime).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
        details.textContent = "AOS " + aosLabel
            + " · Max " + pass.maxElevation.toFixed(1) + "° " + COMPASS[Math.round(pass.azimuth / 45) % 8]
            + " · " + (pass.durationLabel || pass.durationMinutes.toFixed(1) + " min");
        const visibility = document.createElement("span");
        visibility.className = "pass-visibility" + (pass.visibility.includes("Night Pass") ? " night" : "");
        visibility.textContent = pass.visibility;
        button.append(top, details, visibility);
        return button;
    }

    function renderPasses(passes, requestId) {
        if (requestId !== predictionSequence) return;
        activePasses = passes;
        const list = byId("pass-results");
        if (!list) return;
        list.textContent = "";
        if (!passes.length) {
            updateStatus("No passes above 10° found in the next 24 hours for " + currentObserver.name + ".", false);
            return;
        }
        passes.slice(0, 12).forEach(pass => list.appendChild(createPassCard(pass)));
        updateStatus(passes.length + " pass" + (passes.length === 1 ? "" : "es") + " found · " + currentObserver.name, false);
        updateCountdowns();
    }

    function runPrediction(targetOverride) {
        if (!app) return Promise.resolve([]);
        const requestId = ++predictionSequence;
        const selection = targetOverride || targetSelection();
        const targets = resolveTargetSet(selection);
        const list = byId("pass-results");
        if (list) list.textContent = "";
        openPanel();
        if (!targets.length) {
            updateStatus("No matching SGP4 satellite is available in the current catalog.", true);
            return Promise.resolve([]);
        }
        updateStatus("Scanning 24 hours of SGP4 positions for " + currentObserver.name + "…", false);
        const start = Date.now();
        const allPasses = [];
        targets.forEach(item => allPasses.push.apply(allPasses, predictSatellite(item, currentObserver, start)));
        allPasses.sort((a, b) => a.riseTime - b.riseTime);
        renderPasses(allPasses, requestId);
        return Promise.resolve(allPasses);
    }

    function resolveNamedSatellite(query) {
        const q = query.toLowerCase();
        if (/\biss\b|international space station/.test(q)) return "ISS";
        if (/tiangong|css/.test(q)) return "TIANGONG";
        if (/hubble/.test(q)) return "HUBBLE";
        if (/cartosat/.test(q)) return "CARTOSAT";
        if (/insat|eos|oceansat/.test(q)) return "INSAT";
        if (/starlink/.test(q)) return "STARLINK";
        if (/selected satellite|current satellite|is satellite/.test(q)) return "selected";
        return null;
    }

    function extractObserverCity(query) {
        const known = [
            ["new york", "New York"], ["new delhi", "New Delhi"], ["bengaluru", "Bengaluru"],
            ["bangalore", "Bengaluru"], ["raipur", "Raipur"], ["delhi", "New Delhi"],
            ["mumbai", "Mumbai"], ["tokyo", "Tokyo"], ["houston", "Houston"],
            ["darmstadt", "Darmstadt"], ["hassan", "Hassan"], ["sriharikota", "Sriharikota"],
            ["shadnagar", "Shadnagar"], ["port blair", "Port Blair"], ["tsukuba", "Tsukuba"]
        ];
        const q = query.toLowerCase();
        for (let index = 0; index < known.length; index++) {
            if (q.includes(known[index][0])) return known[index][1];
        }
        const cleaned = q.replace(/\b(?:international space station|space telescope|iss|zarya|tiangong|css|hubble|cartosat|insat|eos|oceansat|starlink|next|pass|passes|prediction|predict|satellite|satellites|kaunsa|kaun|mere|upar|over|kab|aayega|aayegi|dikhega|dikhegi|batao|bataye|show|when|will|is|the|ke|par|ka|ki|mein|me|my|above|for|of|please|selected|current)\b/g, " ")
            .replace(/\b\d+\b/g, " ")
            .replace(/\s+/g, " ").trim();
        return cleaned.length >= 2 ? cleaned : "";
    }

    function speakablePass(pass, observerName) {
        const minutesUntil = Math.max(0, Math.floor((pass.riseTime - Date.now()) / 60000));
        const hours = Math.floor(minutesUntil / 60);
        const minutes = minutesUntil % 60;
        const when = pass.ongoing ? "abhi overhead hai" : "agli baar " + (hours ? hours + " ghante " : "") + minutes + " minute mein dikhega";
        return pass.name + " " + observerName + " ke upar " + when + ", maximum elevation "
            + Math.round(pass.maxElevation) + " degree " + COMPASS[Math.round(pass.azimuth / 45) % 8]
            + " direction mein hoga.";
    }

    function handleVoiceQuery(raw) {
        const query = String(raw || "").toLowerCase().replace(/[?!.,;:]/g, " ").replace(/\s+/g, " ").trim();
        const lightsCommand = /day\s*night|city\s*lights|raat\s*(?:ki\s*)?lights/.test(query);
        if (lightsCommand) {
            const turnOff = /(?:off|band|hide|chhupao|chhupa do|hatao)/.test(query);
            setDayNight(!turnOff);
            return Promise.resolve(turnOff ? "Day/night terminator aur city lights band kar di hain." : "Day/night terminator aur city lights on kar di hain.");
        }

        const passCommand = /next\s*pass|pass\s*(?:batao|dikhao|prediction)|kab\s*(?:aayega|aayegi|dikhega|dikhegi)|mere\s*upar\s*kaunsa\s*satellite/.test(query);
        if (!passCommand) return Promise.resolve("Pass prediction ke liye satellite aur shehar ka naam boliye.");

        const satelliteTarget = resolveNamedSatellite(query);
        const cityName = extractObserverCity(query);
        const loadObserver = cityName
            ? geocodeObserver(cityName).then(setObserver)
            : Promise.resolve(currentObserver);
        openPanel();
        return loadObserver.then(observer => {
            const target = satelliteTarget || "all";
            const select = byId("pass-target-select");
            if (select) select.value = target;
            return runPrediction(target).then(passes => {
                if (!passes.length) return "Agle 24 ghante mein " + observer.name + " ke upar 10 degree se zyada elevation wala pass nahi mila.";
                return speakablePass(passes[0], observer.name.split(",")[0]);
            });
        }).catch(error => {
            updateStatus(error.message || "Pass prediction is unavailable right now.", true);
            return "Observer city nahi mil paaya. City ka naam check karke dobara try karein.";
        });
    }

    function initializeControls() {
        const dayButton = byId("day-night-toggle");
        const passButton = byId("pass-dock-button");
        const mobilePassButton = byId("pass-mobile-floating");
        const closeButton = byId("pass-close");
        const searchButton = byId("pass-city-submit");
        const gpsButton = byId("pass-gps-button");
        const runButton = byId("pass-run-button");
        const input = byId("pass-city-search");

        if (dayButton) dayButton.addEventListener("click", () => setDayNight(!overlayEnabled));
        if (passButton) passButton.addEventListener("click", togglePanel);
        if (mobilePassButton) mobilePassButton.addEventListener("click", togglePanel);
        if (closeButton) closeButton.addEventListener("click", closePanel);
        if (searchButton) searchButton.addEventListener("click", searchObserver);
        if (gpsButton) gpsButton.addEventListener("click", useGps);
        if (runButton) runButton.addEventListener("click", () => runPrediction());
        if (input) input.addEventListener("keydown", event => {
            if (event.key === "Enter") searchObserver();
        });
        createQuickPicks();
        setObserver(currentObserver);
    }

    function init(options) {
        app = options.app;
        earthGroup = options.earthGroup;
        earthRadius = options.earthRadius;
        sunLight = options.sunLight;
        mode = app.getMode();
        cityTexture = makeCityLightsTexture();
        createTerminatorOverlay();
        initializeControls();
        updateSolarState(true);
        setDayNight(true);
        setMode(mode);
    }

    function tick() {
        if (mode === "earth") updateSolarState(false);
    }

    window.ORBITA_ENHANCE = {
        init,
        tick,
        setMode,
        setDayNight,
        openPanel,
        closePanel,
        runPrediction,
        handleVoiceQuery,
        getState: () => ({
            mode,
            dayNight: overlayEnabled,
            subsolar: solarCoordinates(new Date()),
            observer: Object.assign({}, currentObserver),
            passes: activePasses.slice()
        })
    };
})();
