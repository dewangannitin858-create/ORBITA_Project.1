(function () {
    "use strict";

    const CACHE_TTL = 5 * 60 * 1000;
    const REQUEST_TIMEOUT = 9000;
    const FORECAST_FIELDS = [
        "temperature_2m",
        "relative_humidity_2m",
        "apparent_temperature",
        "precipitation",
        "rain",
        "weather_code",
        "cloud_cover",
        "pressure_msl",
        "wind_speed_10m",
        "wind_direction_10m",
        "is_day"
    ].join(",");
    const forecastCache = new Map();
    const geocodeCache = new Map();
    const weatherDescriptions = {
        0: ["Clear", "☀️", "aasman saaf hai"],
        1: ["Mostly Clear", "🌤️", "aasman zyaadatar saaf hai"],
        2: ["Partly Cloudy", "⛅", "halke badal hain"],
        3: ["Overcast", "☁️", "aasman mein badal chhaye hain"],
        45: ["Fog", "🌫️", "kohra hai"],
        48: ["Rime Fog", "🌫️", "kohra aur paala hai"],
        51: ["Light Drizzle", "🌦️", "halki boonda-baandi hai"],
        53: ["Drizzle", "🌦️", "boonda-baandi ho rahi hai"],
        55: ["Dense Drizzle", "🌧️", "tez boonda-baandi ho rahi hai"],
        56: ["Freezing Drizzle", "🌧️", "jamne wali halki baarish hai"],
        57: ["Freezing Drizzle", "🌧️", "jamne wali boonda-baandi hai"],
        61: ["Light Rain", "🌦️", "halki baarish ho rahi hai"],
        63: ["Rain", "🌧️", "baarish ho rahi hai"],
        65: ["Heavy Rain", "🌧️", "tez baarish ho rahi hai"],
        66: ["Freezing Rain", "🌧️", "jamne wali baarish hai"],
        67: ["Heavy Freezing Rain", "🌧️", "tez jamne wali baarish hai"],
        71: ["Light Snow", "🌨️", "halki barf gir rahi hai"],
        73: ["Snow", "❄️", "barf gir rahi hai"],
        75: ["Heavy Snow", "❄️", "tez barf gir rahi hai"],
        77: ["Snow Grains", "🌨️", "barf ke chhote dane gir rahe hain"],
        80: ["Rain Showers", "🌦️", "baarish ki bauchharein aa rahi hain"],
        81: ["Rain Showers", "🌧️", "baarish ki bauchharein aa rahi hain"],
        82: ["Heavy Showers", "🌧️", "tez baarish ki bauchharein hain"],
        85: ["Snow Showers", "🌨️", "barf ki bauchharein hain"],
        86: ["Heavy Snow Showers", "❄️", "tez barf ki bauchharein hain"],
        95: ["Thunderstorm", "⛈️", "garaj ke saath baarish ho rahi hai"],
        96: ["Thunderstorm with Hail", "⛈️", "ole aur garaj ke saath baarish hai"],
        99: ["Severe Thunderstorm", "⛈️", "tez aandhi aur ole hain"]
    };

    let app = null;
    let initialized = false;
    let currentRequest = 0;
    let subRequest = 0;
    let selectedSatellite = null;
    let selectedSatelliteKey = "";
    let lastSubPoint = null;
    let lastWeather = null;
    let currentCityPin = null;
    let cloudEnabled = false;
    let pinsEnabled = false;
    let orbitaMode = "earth";
    let weatherGroup = null;
    let stationPinGroup = null;
    let cloudSphere = null;
    let cloudTexture = null;
    let stationPinVersion = 0;
    let stationPinsLoaded = false;
    const telemetryLines = ["d-weather-strip-max", "d-weather-strip-sheet", "d-weather-strip-list"];

    function byId(id) {
        return document.getElementById(id);
    }

    function roundCoordinate(value) {
        return Number(value).toFixed(1);
    }

    function fetchJson(url) {
        const controller = typeof AbortController === "function" ? new AbortController() : null;
        const timeout = window.setTimeout(() => {
            if (controller) controller.abort();
        }, REQUEST_TIMEOUT);
        const options = controller ? { signal: controller.signal } : {};
        return fetch(url, options).then(response => {
            if (!response.ok) throw new Error("Weather service returned " + response.status);
            return response.json();
        }).finally(() => window.clearTimeout(timeout));
    }

    function cacheGet(cache, key) {
        const item = cache.get(key);
        if (!item) return null;
        if (Date.now() - item.time > CACHE_TTL) {
            cache.delete(key);
            return null;
        }
        return item.value;
    }

    function fetchForecast(latitude, longitude) {
        const lat = Number(latitude);
        const lon = Number(longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
            return Promise.reject(new Error("Invalid weather coordinates."));
        }
        const key = roundCoordinate(lat) + "," + roundCoordinate(lon);
        const cached = cacheGet(forecastCache, key);
        if (cached) return Promise.resolve(cached);

        const params = new URLSearchParams({
            latitude: String(lat),
            longitude: String(lon),
            current: FORECAST_FIELDS,
            hourly: "uv_index",
            forecast_days: "1",
            timezone: "auto",
            temperature_unit: "celsius",
            precipitation_unit: "mm",
            wind_speed_unit: "kmh"
        });
        return fetchJson("https://api.open-meteo.com/v1/forecast?" + params.toString()).then(data => {
            const current = data.current;
            if (!current) throw new Error("Weather response did not include current conditions.");
            const hourlyTimes = data.hourly && data.hourly.time || [];
            const uvValues = data.hourly && data.hourly.uv_index || [];
            const currentTime = current.time ? new Date(current.time).getTime() : Date.now();
            let uvIndex = null;
            if (hourlyTimes.length && uvValues.length) {
                let nearest = 0;
                let distance = Infinity;
                hourlyTimes.forEach((time, index) => {
                    const nextDistance = Math.abs(new Date(time).getTime() - currentTime);
                    if (nextDistance < distance) {
                        distance = nextDistance;
                        nearest = index;
                    }
                });
                uvIndex = uvValues[nearest];
            }
            const result = {
                latitude: lat,
                longitude: lon,
                temperature: current.temperature_2m,
                feelsLike: current.apparent_temperature,
                humidity: current.relative_humidity_2m,
                precipitation: current.precipitation,
                rain: current.rain,
                code: current.weather_code,
                cloudCover: current.cloud_cover,
                pressure: current.pressure_msl,
                windSpeed: current.wind_speed_10m,
                windDirection: current.wind_direction_10m,
                isDay: current.is_day,
                uvIndex,
                time: current.time,
                timezone: data.timezone
            };
            forecastCache.set(key, { value: result, time: Date.now() });
            return result;
        });
    }

    function geocodeCity(name) {
        const query = String(name || "").trim();
        if (!query) return Promise.reject(new Error("Enter a city name."));
        const key = query.toLowerCase();
        const cached = cacheGet(geocodeCache, key);
        if (cached) return Promise.resolve(cached);
        const params = new URLSearchParams({ name: query, count: "1", language: "en", format: "json" });
        return fetchJson("https://geocoding-api.open-meteo.com/v1/search?" + params.toString()).then(data => {
            const place = data.results && data.results[0];
            if (!place) throw new Error("No matching city was found.");
            const result = {
                name: place.name,
                admin: place.admin1 || "",
                country: place.country || "",
                latitude: place.latitude,
                longitude: place.longitude
            };
            geocodeCache.set(key, { value: result, time: Date.now() });
            return result;
        });
    }

    function describe(code) {
        return weatherDescriptions[Number(code)] || ["Conditions", "🌤️", "mausam ki jaankari mil gayi hai"];
    }

    function compassDirection(degrees) {
        if (degrees === null || degrees === undefined || degrees === "") return "--";
        if (!Number.isFinite(Number(degrees))) return "--";
        const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
        return directions[Math.round(Number(degrees) / 45) % 8];
    }

    function numberOrDash(value, digits) {
        if (value === null || value === undefined || value === "") return "--";
        return Number.isFinite(Number(value)) ? Number(value).toFixed(digits || 0) : "--";
    }

    function formatTemperature(value) {
        return numberOrDash(value, 0) + "°C";
    }

    function setUpdateStatus(message, failed) {
        const status = byId("weather-update-status");
        if (status) {
            status.textContent = message;
            status.classList.toggle("weather-error", Boolean(failed));
        }
    }

    function setWeatherDetails(weather, title, source) {
        const [condition, icon] = describe(weather.code);
        byId("weather-place-name").textContent = title;
        byId("weather-icon").textContent = icon;
        byId("weather-condition").textContent = condition;
        byId("weather-temperature").textContent = formatTemperature(weather.temperature);
        byId("weather-feels-like").textContent = formatTemperature(weather.feelsLike);
        byId("weather-wind").textContent = numberOrDash(weather.windSpeed, 0) + " km/h " + compassDirection(weather.windDirection);
        byId("weather-humidity").textContent = numberOrDash(weather.humidity) + "%";
        byId("weather-cloud-cover").textContent = numberOrDash(weather.cloudCover) + "%";
        byId("weather-precipitation").textContent = numberOrDash(weather.rain, 1) + " / " + numberOrDash(weather.precipitation, 1) + " mm";
        byId("weather-pressure").textContent = numberOrDash(weather.pressure) + " hPa";
        byId("weather-uv").textContent = numberOrDash(weather.uvIndex, 1);
        byId("weather-day-night").textContent = Number(weather.isDay) === 1 ? "DAY" : "NIGHT";
        const updated = weather.time ? new Date(weather.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
        setUpdateStatus((source || "Open-Meteo") + (updated ? " · Updated " + updated : ""), false);
        lastWeather = { weather, title };
    }

    function renderWeatherFailure(message) {
        byId("weather-icon").textContent = "🌐";
        byId("weather-condition").textContent = "Live weather unavailable";
        byId("weather-temperature").textContent = "--°";
        byId("weather-feels-like").textContent = "--°C";
        ["weather-wind", "weather-humidity", "weather-cloud-cover", "weather-precipitation", "weather-pressure", "weather-uv"].forEach(id => {
            byId(id).textContent = "--";
        });
        byId("weather-day-night").textContent = "--";
        setUpdateStatus(message || "Weather unavailable. Check your connection and try again.", true);
    }

    function setSatelliteWeatherLine(message, status) {
        telemetryLines.forEach(id => {
            const section = byId(id);
            if (!section) return;
            const value = section.querySelector(".satellite-weather-value");
            value.textContent = message;
            value.dataset.status = status || "";
        });
    }

    function satelliteWeatherText(weather) {
        const [condition] = describe(weather.code);
        return numberOrDash(weather.temperature, 0) + "°C · " + condition
            + " · Wind " + numberOrDash(weather.windSpeed, 0) + " km/h"
            + " · Clouds " + numberOrDash(weather.cloudCover) + "%"
            + " · Hum " + numberOrDash(weather.humidity) + "%";
    }

    function updateSubSatellite(satellite, force) {
        if (!satellite || !Number.isFinite(Number(satellite.lat)) || !Number.isFinite(Number(satellite.lon))) {
            selectedSatellite = null;
            selectedSatelliteKey = "";
            lastSubPoint = null;
            subRequest++;
            setSatelliteWeatherLine("Select a satellite to load live ground weather.", "");
            return Promise.resolve(null);
        }
        if (app && app.getMode() !== "earth") return Promise.resolve(null);
        const key = satellite.key || satellite.name;
        const moved = !lastSubPoint || Math.abs(Number(satellite.lat) - lastSubPoint.lat) >= 2
            || Math.abs(Number(satellite.lon) - lastSubPoint.lon) >= 2;
        if (!force && selectedSatelliteKey === key && !moved) return Promise.resolve(null);

        selectedSatellite = satellite;
        selectedSatelliteKey = key;
        lastSubPoint = { lat: Number(satellite.lat), lon: Number(satellite.lon) };
        const request = ++subRequest;
        setSatelliteWeatherLine("Loading live weather below " + satellite.name + "…", "loading");
        return fetchForecast(satellite.lat, satellite.lon).then(weather => {
            if (request !== subRequest || selectedSatelliteKey !== key) return null;
            setSatelliteWeatherLine(satelliteWeatherText(weather), "ready");
            return weather;
        }).catch(error => {
            if (request === subRequest) setSatelliteWeatherLine("Ground weather unavailable · " + (error.name === "AbortError" ? "request timed out" : "check connection"), "error");
            return null;
        });
    }

    function drawRoundedRect(context, x, y, width, height, radius) {
        context.beginPath();
        context.moveTo(x + radius, y);
        context.lineTo(x + width - radius, y);
        context.quadraticCurveTo(x + width, y, x + width, y + radius);
        context.lineTo(x + width, y + height - radius);
        context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        context.lineTo(x + radius, y + height);
        context.quadraticCurveTo(x, y + height, x, y + height - radius);
        context.lineTo(x, y + radius);
        context.quadraticCurveTo(x, y, x + radius, y);
        context.closePath();
    }

    function createBadgeTexture(text, tint) {
        const canvas = document.createElement("canvas");
        canvas.width = 256;
        canvas.height = 80;
        const context = canvas.getContext("2d");
        drawRoundedRect(context, 4, 6, 248, 68, 19);
        context.fillStyle = "rgba(10,15,21,.94)";
        context.fill();
        context.strokeStyle = tint || "#91d7bd";
        context.lineWidth = 3;
        context.stroke();
        const glow = context.createRadialGradient(31, 40, 2, 31, 40, 22);
        glow.addColorStop(0, tint || "#91d7bd");
        glow.addColorStop(1, "rgba(127,163,141,0)");
        context.fillStyle = glow;
        context.beginPath();
        context.arc(31, 40, 22, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = tint || "#91d7bd";
        context.beginPath();
        context.arc(31, 40, 7, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#f3f0e9";
        context.font = "bold 28px Arial, sans-serif";
        context.textAlign = "left";
        context.textBaseline = "middle";
        context.fillText(String(text).slice(0, 15), 52, 41, 186);
        const texture = new THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;
        return texture;
    }

    function makeMarker(label, latitude, longitude, tint) {
        const marker = new THREE.Group();
        marker.position.copy(app.getWeatherPosition(latitude, longitude, 275));
        const dot = new THREE.Mesh(
            new THREE.SphereGeometry(0.055, 12, 8),
            new THREE.MeshBasicMaterial({ color: tint || 0x7fe3c4 })
        );
        marker.add(dot);
        const texture = createBadgeTexture(label, tint || "#91d7bd");
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
            map: texture,
            transparent: true,
            depthTest: true,
            depthWrite: false
        }));
        sprite.position.set(0, 0.2, 0);
        sprite.scale.set(0.82, 0.26, 1);
        marker.add(sprite);
        marker.userData.texture = texture;
        marker.userData.sprite = sprite;
        return marker;
    }

    function updateMarker(marker, label, tint) {
        if (!marker || !marker.userData.sprite) return;
        const oldTexture = marker.userData.texture;
        const texture = createBadgeTexture(label, tint || "#91d7bd");
        marker.userData.sprite.material.map = texture;
        marker.userData.sprite.material.needsUpdate = true;
        marker.userData.texture = texture;
        if (oldTexture) oldTexture.dispose();
    }

    function removeMarker(marker) {
        if (!marker) return;
        if (marker.parent) marker.parent.remove(marker);
        marker.traverse(child => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (child.material.map) child.material.map.dispose();
                child.material.dispose();
            }
        });
    }

    function seededRandom(seed) {
        let value = seed >>> 0;
        return () => {
            value = (value * 1664525 + 1013904223) >>> 0;
            return value / 4294967296;
        };
    }

    function createCloudCanvas() {
        const canvas = document.createElement("canvas");
        canvas.width = 1024;
        canvas.height = 512;
        const context = canvas.getContext("2d");
        const random = seededRandom(84127);
        for (let band = 0; band < 4; band++) {
            for (let i = 0; i < 130; i++) {
                const x = random() * canvas.width;
                const y = random() * canvas.height;
                const radius = 12 + random() * 48;
                const gradient = context.createRadialGradient(x, y, 1, x, y, radius);
                const alpha = 0.06 + random() * 0.11;
                gradient.addColorStop(0, "rgba(246,250,255," + alpha + ")");
                gradient.addColorStop(0.62, "rgba(219,232,245," + (alpha * 0.55) + ")");
                gradient.addColorStop(1, "rgba(205,220,238,0)");
                context.fillStyle = gradient;
                context.beginPath();
                context.ellipse(x, y, radius * (1.3 + random()), radius * 0.36, (random() - 0.5) * 0.45, 0, Math.PI * 2);
                context.fill();
            }
        }
        [
            [220, 170, 72],
            [700, 330, 84],
            [870, 120, 55]
        ].forEach(cyclone => {
            const [cx, cy, radius] = cyclone;
            context.lineWidth = 10;
            context.strokeStyle = "rgba(239,246,255,.16)";
            for (let turn = 0; turn < 4; turn++) {
                context.beginPath();
                for (let step = 0; step <= 120; step++) {
                    const angle = step / 120 * Math.PI * 5 + turn * Math.PI / 2;
                    const distance = radius * (0.12 + step / 120 * 0.82);
                    const x = cx + Math.cos(angle) * distance;
                    const y = cy + Math.sin(angle) * distance * 0.58;
                    if (step === 0) context.moveTo(x, y);
                    else context.lineTo(x, y);
                }
                context.stroke();
            }
            const eye = context.createRadialGradient(cx, cy, 2, cx, cy, radius * 0.32);
            eye.addColorStop(0, "rgba(3,10,20,.34)");
            eye.addColorStop(1, "rgba(235,245,255,0)");
            context.fillStyle = eye;
            context.beginPath();
            context.arc(cx, cy, radius * 0.32, 0, Math.PI * 2);
            context.fill();
        });
        return canvas;
    }

    function setupCloudLayer() {
        const context = app.getWeatherContext();
        weatherGroup = new THREE.Group();
        weatherGroup.name = "ORBITA live weather layers";
        context.earthGroup.add(weatherGroup);

        const fallbackCanvas = createCloudCanvas();
        cloudTexture = new THREE.CanvasTexture(fallbackCanvas);
        cloudTexture.needsUpdate = true;
        const geometry = new THREE.SphereGeometry(context.earthRadius * 1.018, 64, 48);
        const material = new THREE.MeshPhongMaterial({
            map: cloudTexture,
            color: 0xffffff,
            transparent: true,
            opacity: 0.38,
            depthWrite: false,
            side: THREE.DoubleSide
        });
        cloudSphere = new THREE.Mesh(geometry, material);
        cloudSphere.name = "ORBITA procedural and live cloud layer";
        cloudSphere.visible = cloudEnabled;
        weatherGroup.add(cloudSphere);

        stationPinGroup = new THREE.Group();
        stationPinGroup.name = "ORBITA ground station weather pins";
        stationPinGroup.visible = false;
        weatherGroup.add(stationPinGroup);

        const image = new Image();
        image.crossOrigin = "anonymous";
        const date = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        const params = new URLSearchParams({
            SERVICE: "WMS",
            VERSION: "1.3.0",
            REQUEST: "GetMap",
            LAYERS: "MODIS_Terra_Cloud_Optical_Thickness_Day",
            STYLES: "",
            FORMAT: "image/png",
            TRANSPARENT: "true",
            HEIGHT: "512",
            WIDTH: "1024",
            CRS: "EPSG:4326",
            BBOX: "-90,-180,90,180",
            TIME: date
        });
        image.onload = () => {
            const texture = new THREE.Texture(image);
            texture.needsUpdate = true;
            const previous = cloudSphere.material.map;
            cloudSphere.material.map = texture;
            cloudSphere.material.needsUpdate = true;
            if (previous && previous !== cloudTexture) previous.dispose();
        };
        image.onerror = () => {
            setPanelNote("Using procedural global cloud texture · live imagery unavailable.");
        };
        image.src = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?" + params.toString();
    }

    function setPanelNote(message) {
        const note = byId("weather-panel-note");
        if (note) note.textContent = message;
    }

    function setCloudsVisible(value) {
        cloudEnabled = Boolean(value);
        if (cloudSphere) cloudSphere.visible = cloudEnabled && orbitaMode === "earth";
        const button = byId("weather-cloud-toggle");
        if (button) {
            button.textContent = "3D Clouds: " + (cloudEnabled ? "ON" : "OFF");
            button.setAttribute("aria-pressed", String(cloudEnabled));
        }
        return cloudEnabled;
    }

    function setPinsVisible(value) {
        const wasEnabled = pinsEnabled;
        pinsEnabled = Boolean(value);
        if (stationPinGroup) stationPinGroup.visible = pinsEnabled && orbitaMode === "earth";
        const button = byId("weather-pins-toggle");
        if (button) {
            button.textContent = "Live Weather Pins: " + (pinsEnabled ? "ON" : "OFF");
            button.setAttribute("aria-pressed", String(pinsEnabled));
        }
        if (pinsEnabled && stationPinGroup && (!wasEnabled || !stationPinsLoaded)) loadStationPins();
        if (!pinsEnabled) {
            stationPinVersion++;
            stationPinsLoaded = false;
        }
        return pinsEnabled;
    }

    function togglePanel(force) {
        const drawer = byId("drawer-weather");
        const button = byId("weather-dock-button");
        if (!drawer) return false;
        const shouldOpen = force === undefined ? !drawer.classList.contains("open") : Boolean(force);
        if (shouldOpen && !drawer.classList.contains("open")) {
            if (typeof window.toggleDrawer === "function") window.toggleDrawer("drawer-weather", button);
            else drawer.classList.add("open");
        } else if (!shouldOpen && drawer.classList.contains("open")) {
            drawer.classList.remove("open");
            if (button) button.classList.remove("active");
        }
        return shouldOpen;
    }

    function togglePanelByVoice(open) {
        if (open) togglePanel(true);
        else togglePanel(false);
    }

    function focusPin(latitude, longitude) {
        if (!app) return;
        app.focusWeatherLocation(Number(latitude), Number(longitude));
    }

    function showCityPin(name, latitude, longitude) {
        if (!weatherGroup) return;
        removeMarker(currentCityPin);
        currentCityPin = makeMarker(String(name).slice(0, 16), latitude, longitude, "#f5c46e");
        weatherGroup.add(currentCityPin);
        currentCityPin.visible = orbitaMode === "earth";
    }

    function showLocation(name, latitude, longitude, source) {
        const request = ++currentRequest;
        const place = String(name || "Selected location");
        togglePanel(true);
        byId("weather-place-name").textContent = place;
        byId("weather-icon").textContent = "⏳";
        byId("weather-condition").textContent = "Fetching live conditions…";
        byId("weather-temperature").textContent = "--°";
        setUpdateStatus("Connecting to Open-Meteo…", false);
        showCityPin(place, latitude, longitude);
        focusPin(latitude, longitude);
        return fetchForecast(latitude, longitude).then(weather => {
            if (request !== currentRequest) return weather;
            setWeatherDetails(weather, place, source);
            return weather;
        }).catch(error => {
            if (request === currentRequest) {
                renderWeatherFailure(error.name === "AbortError"
                    ? "Open-Meteo timed out. Please try again."
                    : "Weather unavailable. Check your connection and try again.");
            }
            throw error;
        });
    }

    function searchCity(name) {
        const query = String(name || byId("weather-city-search").value || "").trim();
        if (!query) {
            setUpdateStatus("Enter a city name to search.", true);
            return Promise.reject(new Error("Enter a city name."));
        }
        byId("weather-city-search").value = query;
        const request = ++currentRequest;
        byId("weather-place-name").textContent = "Searching " + query + "…";
        setUpdateStatus("Finding city coordinates…", false);
        return geocodeCity(query).then(place => {
            if (request !== currentRequest) return null;
            const fullName = [place.name, place.admin, place.country].filter(Boolean).join(", ");
            return showLocation(fullName, place.latitude, place.longitude, "Open-Meteo · " + place.country);
        }).catch(error => {
            if (request === currentRequest) renderWeatherFailure(error.message === "No matching city was found."
                ? "No matching city found. Try a nearby city name."
                : "City search unavailable. Check your connection and retry.");
            throw error;
        });
    }

    function useMyLocation() {
        if (!navigator.geolocation) {
            renderWeatherFailure("Location is not supported by this browser.");
            return Promise.reject(new Error("Geolocation is not supported."));
        }
        togglePanel(true);
        byId("weather-place-name").textContent = "Locating…";
        setUpdateStatus("Waiting for location permission…", false);
        return new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(position => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                showLocation("My Location · " + lat.toFixed(2) + ", " + lon.toFixed(2), lat, lon, "Open-Meteo · GPS")
                    .then(() => resolve(true), reject);
            }, error => {
                const message = error.code === 1
                    ? "Location permission denied. Search for a city instead."
                    : error.code === 3
                        ? "Location request timed out. Please retry."
                        : "Could not determine location. Search for a city instead.";
                renderWeatherFailure(message);
                reject(new Error(message));
            }, { enableHighAccuracy: false, timeout: REQUEST_TIMEOUT, maximumAge: 300000 });
        });
    }

    function showSelectedGroundPoint() {
        const telemetry = app && app.getSelectedTelemetry();
        if (!telemetry) {
            setUpdateStatus("Select a satellite first, then request its ground point.", true);
            return Promise.reject(new Error("No satellite is selected."));
        }
        const name = telemetry.name + " Ground Point";
        return showLocation(name, telemetry.latitude, telemetry.longitude, "Open-Meteo · Sub-satellite point");
    }

    function createStationChips() {
        const holder = byId("weather-place-chips");
        holder.replaceChildren();
        (app.getGroundStations() || []).forEach(station => {
            const chip = document.createElement("button");
            chip.type = "button";
            chip.textContent = station.name;
            chip.title = station.agency;
            chip.addEventListener("click", () => {
                showLocation(station.name, station.lat, station.lon, "Open-Meteo · " + station.agency)
                    .catch(() => {});
            });
            holder.appendChild(chip);
        });
    }

    function loadStationPins() {
        if (!app || !stationPinGroup) return;
        const version = ++stationPinVersion;
        stationPinsLoaded = false;
        while (stationPinGroup.children.length) removeMarker(stationPinGroup.children[0]);
        const stations = app.getGroundStations() || [];
        stations.forEach(station => stationPinGroup.add(makeMarker(station.name + " · --°", station.lat, station.lon, "#80b5e0")));
        Promise.all(stations.map(station => fetchForecast(station.lat, station.lon).then(weather => ({ station, weather })).catch(() => null)))
            .then(results => {
                if (version !== stationPinVersion || !pinsEnabled) return;
                stationPinsLoaded = true;
                results.forEach(result => {
                    if (!result) return;
                    const index = stations.indexOf(result.station);
                    const marker = stationPinGroup.children[index];
                    updateMarker(marker, result.station.name + " · " + numberOrDash(result.weather.temperature, 0) + "°", "#80b5e0");
                });
            });
    }

    function makeHinglishReply(name, weather) {
        const [condition, , hindiCondition] = describe(weather.code);
        const locationPhrase = /ke neeche$/i.test(name) ? name + " abhi " : name + " mein abhi ";
        return locationPhrase + numberOrDash(weather.temperature, 0) + " degree Celsius hai, "
            + hindiCondition + ", hawa " + numberOrDash(weather.windSpeed, 0)
            + " kilometer per hour chal rahi hai aur humidity " + numberOrDash(weather.humidity)
            + " percent hai. " + condition + ".";
    }

    function extractCity(raw) {
        return String(raw || "")
            .replace(/3d\s*clouds?/gi, " ")
            .replace(/\b(?:ka|ki|ke|mein|me|par|weather|mausam|temperature|temp|barish|baarish|rain|rainfall|badal|clouds?|forecast|batao|bataye|batayiye|dikhao|dikha[o]?|kaisa|kaisi|kaise|ho|rahi|raha|hai|hain|kya|please|today|abhi|live|report|degree|degrees)\b/gi, " ")
            .replace(/[?!.,;:]/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    function handleVoiceQuery(raw) {
        const query = String(raw || "").toLowerCase().replace(/[?!.,;:]/g, " ").replace(/\s+/g, " ").trim();
        const cloudOn = /(?:3d\s*)?clouds?\s*(?:on|dikhao|dikh[a]?o|show)|badal\s*(?:dikhao|dikha[o]?|on\s*karo)/.test(query);
        const cloudOff = /(?:3d\s*)?clouds?\s*(?:off|band|hide)|badal\s*(?:hatao|band\s*karo)/.test(query);
        const pinsOn = /(?:weather\s*)?pins?\s*(?:on|dikhao|dikh[a]?o|show)|pins?\s*dikhao/.test(query);
        const pinsOff = /(?:weather\s*)?pins?\s*(?:off|band|hide)|pins?\s*band\s*karo/.test(query);
        if (cloudOn) {
            setCloudsVisible(true);
            return Promise.resolve("3D badal layer on kar di hai.");
        }
        if (cloudOff) {
            setCloudsVisible(false);
            return Promise.resolve("3D badal layer band kar di hai.");
        }
        if (pinsOn) {
            setPinsVisible(true);
            return Promise.resolve("Live weather pins dikha diye hain.");
        }
        if (pinsOff) {
            setPinsVisible(false);
            return Promise.resolve("Live weather pins band kar diye hain.");
        }
        if (query.includes("weather panel") || query.includes("mausam panel")) {
            const close = /(?:band|close|hide|chhupao|chhupa do)/.test(query);
            togglePanelByVoice(!close);
            return Promise.resolve(close ? "Weather panel band kar diya hai." : "Weather Inspector panel khol diya hai.");
        }

        const belowSatellite = /(?:neeche|beneath|below|sub.?satellite)/.test(query);
        if (belowSatellite) {
            if (app && app.getMode() !== "earth") app.setMode("earth");
            if (/\biss\b/.test(query) && app) app.focusSatellite("ISS");
            const telemetry = app && app.getSelectedTelemetry();
            if (!telemetry) return Promise.resolve("Pehle kisi satellite ko select karein, phir uske neeche ka mausam bataunga.");
            return showLocation(telemetry.name + " Ground Point", telemetry.latitude, telemetry.longitude, "Open-Meteo · Sub-satellite point")
                .then(weather => makeHinglishReply(telemetry.name + " ke neeche", weather))
                .catch(() => "Satellite ke neeche ka live weather abhi nahi mil paaya. Thodi der baad dobara try karein.");
        }

        const city = extractCity(raw);
        if (!city) return Promise.resolve("Shehar ka naam batayein, ya My Location se apne aas-paas ka mausam dekhein.");
        return geocodeCity(city).then(place => {
            const fullName = [place.name, place.admin, place.country].filter(Boolean).join(", ");
            return showLocation(fullName, place.latitude, place.longitude, "Open-Meteo · " + place.country)
                .then(weather => makeHinglishReply(place.name, weather));
        }).catch(() => "Shehar ka live weather abhi nahi mil paaya. Shehar ka naam check karke dobara try karein.");
    }

    function initializeControls() {
        byId("weather-city-submit").addEventListener("click", () => searchCity().catch(() => {}));
        byId("weather-city-search").addEventListener("keydown", event => {
            if (event.key === "Enter") {
                event.preventDefault();
                searchCity().catch(() => {});
            }
        });
        byId("weather-location-button").addEventListener("click", () => useMyLocation().catch(() => {}));
        byId("weather-selected-point").addEventListener("click", () => showSelectedGroundPoint().catch(() => {}));
        byId("weather-cloud-toggle").addEventListener("click", () => setCloudsVisible(!cloudEnabled));
        byId("weather-pins-toggle").addEventListener("click", () => setPinsVisible(!pinsEnabled));
        byId("drawer-weather").querySelector("[data-weather-close]").addEventListener("click", () => togglePanel(false));
        document.addEventListener("click", event => {
            const refresh = event.target.closest("[data-weather-refresh-satellite]");
            if (refresh && selectedSatellite) updateSubSatellite(selectedSatellite, true);
        });
        new MutationObserver(() => {
            const open = byId("drawer-weather").classList.contains("open");
            byId("weather-dock-button").classList.toggle("active", open);
        }).observe(byId("drawer-weather"), { attributes: true, attributeFilter: ["class"] });
    }

    function init(bridge) {
        if (initialized) return;
        if (!bridge) throw new Error("ORBITA weather requires the app bridge.");
        app = bridge;
        setupCloudLayer();
        initializeControls();
        createStationChips();
        setCloudsVisible(cloudEnabled);
        setPinsVisible(pinsEnabled);
        setMode(app.getMode());
        initialized = true;
        if (selectedSatellite && !lastSubPoint) updateSubSatellite(selectedSatellite, true);
    }

    function setMode(mode) {
        orbitaMode = mode === "solar" ? "solar" : "earth";
        if (weatherGroup) weatherGroup.visible = orbitaMode === "earth";
        if (cloudSphere) cloudSphere.visible = cloudEnabled && orbitaMode === "earth";
        if (stationPinGroup) stationPinGroup.visible = pinsEnabled && orbitaMode === "earth";
        if (orbitaMode === "earth" && selectedSatellite) updateSubSatellite(selectedSatellite, false);
    }

    function tick(delta) {
        if (cloudEnabled && cloudSphere && orbitaMode === "earth") cloudSphere.rotation.y += delta * 0.0025;
    }

    window.ORBITA_WEATHER = {
        init,
        setMode,
        tick,
        togglePanel,
        setCloudsVisible,
        setPinsVisible,
        searchCity,
        showLocation,
        onSatelliteSelected(satellite) {
            selectedSatellite = satellite || null;
            selectedSatelliteKey = satellite ? (satellite.key || satellite.name) : "";
            lastSubPoint = null;
            if (!satellite) {
                subRequest++;
                setSatelliteWeatherLine("Select a satellite to load live ground weather.", "");
                return Promise.resolve(null);
            }
            return updateSubSatellite(satellite, true);
        },
        updateSubSatellite,
        handleVoiceQuery,
        getState: () => ({ clouds: cloudEnabled, pins: pinsEnabled, mode: orbitaMode, lastWeather })
    };
})();
