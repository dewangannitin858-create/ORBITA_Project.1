(function () {
    const solarTargets = [
        { id: "sun", aliases: ["sun", "suraj", "surya"] },
        { id: "mercury", aliases: ["mercury", "budh"] },
        { id: "venus", aliases: ["venus", "shukra"] },
        { id: "earth", aliases: ["earth", "prithvi", "dharti"] },
        { id: "luna", aliases: ["moon", "chaand", "chand", "chandra", "luna"] },
        { id: "mars", aliases: ["mars", "mangal grah", "mangal"] },
        { id: "jupiter", aliases: ["jupiter", "brihaspati", "guru"] },
        { id: "saturn", aliases: ["saturn", "shani grah", "shani"] },
        { id: "uranus", aliases: ["uranus", "arun"] },
        { id: "neptune", aliases: ["neptune", "varun"] },
        { id: "pluto", aliases: ["pluto", "yam"] },
        { id: "voyager1", aliases: ["voyager 1"] },
        { id: "voyager2", aliases: ["voyager 2"] },
        { id: "voyager1", aliases: ["voyager"] },
        { id: "jwst", aliases: ["jwst", "james webb", "webb"] },
        { id: "parker", aliases: ["parker solar probe", "parker"] },
        { id: "juno", aliases: ["juno"] },
        { id: "chandrayaan3", aliases: ["chandrayaan 3", "chandrayaan-3", "chandrayaan"] },
        { id: "mom", aliases: ["mangalyaan", "mars orbiter mission"] },
        { id: "mro", aliases: ["mars reconnaissance orbiter", "mro"] },
        { id: "lro", aliases: ["lro", "lunar reconnaissance orbiter"] },
        { id: "titan", aliases: ["titan"] },
        { id: "europa", aliases: ["europa"] },
        { id: "io", aliases: ["io"] },
        { id: "ganymede", aliases: ["ganymede"] },
        { id: "phobos", aliases: ["phobos"] },
        { id: "deimos", aliases: ["deimos"] },
        { id: "enceladus", aliases: ["enceladus"] },
        { id: "triton", aliases: ["triton"] },
        { id: "charon", aliases: ["charon"] },
        { id: "callisto", aliases: ["callisto"] },
        { id: "rhea", aliases: ["rhea"] },
        { id: "mimas", aliases: ["mimas"] },
        { id: "iapetus", aliases: ["iapetus"] },
        { id: "titania", aliases: ["titania"] },
        { id: "oberon", aliases: ["oberon"] },
        { id: "miranda", aliases: ["miranda"] },
        { id: "ariel", aliases: ["ariel"] },
        { id: "umbriel", aliases: ["umbriel"] },
        { id: "proteus", aliases: ["proteus"] }
    ];
    const satelliteTargets = [
        { query: "TIANGONG", aliases: ["tiangong", "css"] },
        { query: "ISS", aliases: ["iss", "international space station"] },
        { query: "HUBBLE", aliases: ["hubble", "hubble space telescope"] },
        { query: "STARLINK", category: "STARLINK", aliases: ["starlink"] },
        { query: "CARTOSAT", aliases: ["cartosat"] },
        { query: "INSAT", aliases: ["insat"] },
        { query: "NAVIC", aliases: ["navic", "irnss"] },
        { query: "GSAT", aliases: ["gsat"] },
        { query: "GPS", category: "GPS", aliases: ["gps", "navstar"] },
        { query: "RESOURCESAT", aliases: ["resourcesat"] },
        { query: "RISAT", aliases: ["risat"] },
        { query: "SENTINEL", aliases: ["sentinel"] },
        { query: "LANDSAT", aliases: ["landsat"] },
        { query: "GOES", aliases: ["goes"] },
        { query: "NOAA", aliases: ["noaa"] }
    ];
    const hindiTerms = [
        ["दिखा दो", "dikhao"], ["दिखाओ", "dikhao"], ["बताइए", "batao"], ["बताओ", "batao"],
        ["कहाँ", "kahan"], ["कहां", "kahan"], ["ऊँचाई", "height"], ["ऊंचाई", "height"],
        ["गति", "speed"], ["कितने", "kitne"], ["मौसम", "mausam"], ["उपग्रह", "satellite"],
        ["सैटेलाइट", "satellite"], ["सूरज", "suraj"], ["सूर्य", "surya"], ["बुध", "budh"],
        ["शुक्र", "shukra"], ["पृथ्वी", "prithvi"], ["धरती", "dharti"], ["चाँद", "chaand"],
        ["चांद", "chaand"], ["चन्द्र", "chandra"], ["चंद्र", "chandra"], ["मंगल", "mangal"],
        ["बृहस्पति", "brihaspati"], ["गुरु", "guru"], ["शनि", "shani"], ["अरुण", "arun"],
        ["वरुण", "varun"], ["प्लूटो", "pluto"], ["यम", "yam"], ["कक्षा", "orbit"],
        ["खोलो", "kholo"], ["वापस", "wapas"], ["जाओ", "jao"], ["छुपाओ", "chupao"],
        ["हटाओ", "hatao"], ["बंद", "band"], ["चालू", "on"], ["करो", "karo"], ["रुको", "roko"]
    ];
    const placeholders = [
        'Type or speak: "ISS kahan hai?", "Mangal grah dikhao", "LEO shells on karo"',
        'Try: "Voyager 1 dikhao" or "Earth orbit me wapas jao"',
        'Ask: "Sirf space stations dikhao" or "Raipur ka mausam kaisa hai"'
    ];
    let app = null;
    let recognition = null;
    let listening = false;
    let muted = false;
    let language = "en-IN";
    let voices = [];
    let responseTimer = 0;
    let placeholderTimer = 0;
    let initialized = false;
    let micButton, input, response, understoodNode, replyNode, suggestionsNode;
    let waveform, helpPopover, helpButton, muteButton;

    function normalize(raw) {
        let value = String(raw || "").toLowerCase().normalize("NFC");
        hindiTerms.forEach(term => { value = value.split(term[0]).join(term[1]); });
        return value
            .replace(/[.,!?;:"'`(){}\[\]<>/\\|_-]+/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    function hasTerm(query, term) {
        return (" " + query + " ").includes(" " + term + " ");
    }

    function hasAny(query, terms) {
        return terms.some(term => hasTerm(query, term));
    }

    function findTarget(query, targets) {
        for (const target of targets) {
            if (target.aliases.some(alias => hasTerm(query, alias))) return target;
        }
        return null;
    }

    function scheduleHide() {
        window.clearTimeout(responseTimer);
        responseTimer = window.setTimeout(() => {
            if (!window.speechSynthesis || !window.speechSynthesis.speaking) response.hidden = true;
        }, 9500);
    }

    function showResponse(understood, reply, suggestions) {
        window.clearTimeout(responseTimer);
        understoodNode.textContent = understood ? "Samjha: " + understood : "ORBITA";
        replyNode.textContent = reply;
        suggestionsNode.replaceChildren();
        (suggestions || []).forEach(text => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "voice-suggestion";
            button.textContent = text;
            button.addEventListener("click", () => handleCommand(text));
            suggestionsNode.appendChild(button);
        });
        response.hidden = false;
        const chat = document.getElementById("voice-chat-box");
        if (chat) chat.textContent = "ORBITA: " + reply;
        scheduleHide();
    }

    function setSpeaking(value) {
        waveform.hidden = !value;
        document.body.classList.toggle("voice-speaking", Boolean(value));
        if (!value && !response.hidden) scheduleHide();
    }

    function finish(understood, reply, suggestions, shouldSpeak) {
        showResponse(understood, reply, suggestions);
        if (shouldSpeak !== false) speak(reply);
        return { understood, reply };
    }

    function refreshVoices() {
        if ("speechSynthesis" in window) voices = window.speechSynthesis.getVoices();
    }

    function preferredVoice() {
        const isIndian = voice => /^(hi|en)-IN$/i.test(voice.lang || "");
        return voices.find(voice => /google.*हिन्दी|google.*hindi/i.test(voice.name))
            || voices.find(voice => /^hi-IN$/i.test(voice.lang || ""))
            || voices.find(voice => isIndian(voice) && /heera|neerja|prabhat|google/i.test(voice.name))
            || voices.find(voice => /^en-IN$/i.test(voice.lang || ""))
            || voices.find(voice => /^en/i.test(voice.lang || ""))
            || voices[0]
            || null;
    }

    function speak(text) {
        if (muted || !("speechSynthesis" in window) || typeof window.SpeechSynthesisUtterance !== "function") return;
        window.speechSynthesis.cancel();
        refreshVoices();
        const utterance = new window.SpeechSynthesisUtterance(text);
        const voice = preferredVoice();
        if (voice) {
            utterance.voice = voice;
            utterance.lang = voice.lang;
        } else {
            utterance.lang = language;
        }
        utterance.rate = 1.02;
        utterance.pitch = 0.96;
        utterance.volume = 1;
        utterance.onstart = () => setSpeaking(true);
        utterance.onend = () => setSpeaking(false);
        utterance.onerror = () => setSpeaking(false);
        window.speechSynthesis.speak(utterance);
    }

    function setListeningUi(value) {
        listening = Boolean(value);
        if (listening) document.getElementById("voice-pill").classList.remove("voice-error");
        micButton.classList.toggle("listening", listening);
        micButton.textContent = listening ? "Listening…" : "🎙️ Talk [V]";
        micButton.setAttribute("aria-label", listening ? "Stop voice command" : "Start voice command");
    }

    function startListening() {
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
        setSpeaking(false);
        if (!recognition) {
            input.focus();
            document.getElementById("voice-pill").classList.add("voice-error");
            finish("Voice input unavailable", "Is browser mein mic speech recognition available nahi hai. Aap yahin command type kar sakte hain.", ["ISS kahan hai", "Mangal grah dikhao"], false);
            window.setTimeout(() => document.getElementById("voice-pill").classList.remove("voice-error"), 3500);
            return;
        }
        if (listening) {
            recognition.stop();
            return;
        }
        try {
            recognition.lang = language;
            recognition.start();
        } catch (error) {
            setListeningUi(false);
            document.getElementById("voice-pill").classList.add("voice-error");
            finish("Mic start nahi hua", "Microphone start nahi ho paaya. Browser permission check karke command type karein.", [], false);
            window.setTimeout(() => document.getElementById("voice-pill").classList.remove("voice-error"), 3500);
        }
    }

    function chooseCategory(category) {
        app.setInfoFilter("ALL");
        app.setCategory(category);
    }

    function currentTelemetryReply() {
        const telemetry = app.getSelectedTelemetry();
        if (!telemetry) {
            return finish("Live satellite telemetry", "Pehle kisi satellite ko select karein; phir main uski height, speed aur current region bataunga.", ["ISS kahan hai", "Tiangong track karo"]);
        }
        return finish(
            telemetry.name + " ki live telemetry",
            `${telemetry.name} abhi ${telemetry.region} ke upar ${Number(telemetry.altitude).toFixed(1)} km ki unchai par ${Number(telemetry.velocity).toFixed(2)} km/s ki speed se move kar raha hai.`
        );
    }

    function showSolarTarget(target) {
        app.focusSolarBody(target.id);
        const bodies = app.getSolarBodies();
        const body = bodies.find(item => item.id === target.id);
        if (!body) return finish(target.id, "Is celestial body ki details abhi available nahi hain.", ["Earth orbit me wapas jao"]);
        const distanceAu = Number(body.km || 0) / 149597870.7;
        const moons = body.type === "Moon"
            ? []
            : bodies.filter(item => item.type === "Moon" && item.parentId === body.id);
        let facts = body.type === "Moon"
            ? `${body.name}, ${body.parent} ka natural moon hai`
            : `${distanceAu.toFixed(2)} AU door hai`;
        if (moons.length) facts += ` aur iske ${moons.length} bade chaand hain: ${moons.map(moon => moon.name.replace(" (The Moon)", "")).join(", ")}`;
        if (body.agency) facts += `; mission agency ${body.agency} hai`;
        return finish(
            body.name + " par focus",
            `${body.name} yani ${body.type === "Moon" ? "chaand" : body.type === "Deep-Space Probe" ? "deep-space probe" : body.type.toLowerCase()} par focus kar diya hai — ${facts}.`
        );
    }

    function focusSatelliteTarget(target) {
        if (target.category) chooseCategory(target.category);
        const satellite = app.focusSatellite(target.query);
        if (!satellite) {
            return finish(target.query + " satellite", `${target.query} naam ka satellite abhi loaded list mein nahi mila.`, ["ISS kahan hai", "Sab satellites dikhao"]);
        }
        const telemetry = app.getSelectedTelemetry();
        return finish(
            satellite.name + " par focus",
            `${satellite.name} ko Earth Orbit mein focus kiya hai. Abhi yeh ${telemetry.region} ke upar ${Number(telemetry.altitude).toFixed(1)} km altitude par hai, speed ${Number(telemetry.velocity).toFixed(2)} km/s hai.`
        );
    }

    function enhancementQuery(raw) {
        if (!window.ORBITA_ENHANCE || typeof window.ORBITA_ENHANCE.handleVoiceQuery !== "function") {
            return finish("Orbital enhancement", "Pass predictor abhi available nahi hai. Thodi der baad dobara try karein.", [], false);
        }
        let result;
        try {
            result = window.ORBITA_ENHANCE.handleVoiceQuery(raw);
        } catch (error) {
            return finish("Orbital enhancement", "Pass prediction process nahi ho paayi. Observer city check karke dobara try karein.", [], false);
        }
        return Promise.resolve(result).then(reply => {
            return finish("Pass predictor / Day-Night", typeof reply === "string" ? reply : "Orbital enhancement update ho gaya hai.");
        }, () => finish("Pass predictor / Day-Night", "Orbital enhancement abhi response nahi de paaya. Baad mein dobara try karein.", [], false));
    }

    function weatherQuery(raw) {
        if (window.ORBITA_WEATHER && typeof window.ORBITA_WEATHER.handleVoiceQuery === "function") {
            let result;
            try {
                result = window.ORBITA_WEATHER.handleVoiceQuery(raw);
            } catch (error) {
                return finish("Weather query", "Weather module query process nahi kar paaya. Thodi der baad dobara try karein.", [], false);
            }
            return Promise.resolve(result).then(value => {
                const reply = typeof value === "string" ? value : value && (value.reply || value.message);
                return finish("Weather query", reply || "Weather query weather module ko bhej di hai.");
            }, () => finish("Weather query", "Weather module abhi response nahi de paaya. Baad mein dobara try karein.", [], false));
        }
        app.setWeatherCategory();
        return finish(
            "Weather query",
            "Abhi live weather module next update mein connect hoga, tab tak main weather satellites jaise INSAT aur NOAA dikha sakta hoon!",
            ["INSAT dikhao", "Weather satellites dikhao"]
        );
    }

    function handleCommand(raw) {
        const query = normalize(raw);
        if (!query) return false;

        const enhancementIntent = /\bnext pass\b|\bpass (?:batao|dikhao|prediction)\b|\bkab (?:aayega|aayegi|dikhega|dikhegi)\b|\bmere upar kaunsa satellite\b|\bday night\b|\bcity lights\b|\braat ki lights\b/.test(query);
        if (enhancementIntent) return enhancementQuery(raw);

        const weatherSatellite = hasAny(query, ["weather satellite", "weather satellites", "mausam satellite", "mausam satellites"])
            || hasAny(query, ["insat", "noaa"]);
        if (hasAny(query, ["weather", "mausam", "cyclone", "temperature", "temp", "barish", "baarish", "cloud", "clouds", "badal"])
            && !weatherSatellite
            && !hasAny(query, ["weather satellites", "mausam satellites"])) {
            return weatherQuery(raw);
        }

        if (hasAny(query, ["earth orbit me wapas", "earth orbit kholo", "dharti orbit kholo", "earth orbit tracker", "launch earth orbit", "back to earth orbit"])
            || (hasTerm(query, "earth orbit") && hasAny(query, ["wapas", "back", "return"]))) {
            app.setMode("earth");
            return finish("Earth Orbit mode", "Earth Orbit Tracker par wapas aa gaye hain. Satellite tracking aur telemetry active hai.");
        }
        if (hasAny(query, ["solar system", "solar mode"]) && hasAny(query, ["kholo", "dikhao", "open", "show", "jao"])) {
            app.setMode("solar");
            return finish("Solar System mode", "Solar System khol diya hai. Ab planet, moon ya probe ka naam boliye.");
        }

        if (hasAny(query, ["view max kholo", "view max open", "view max dikhao", "inspect satellite"])) {
            app.setViewMax(true);
            return finish("VIEW MAX", "Satellite ka VIEW MAX inspector khol diya hai.");
        }
        if (hasAny(query, ["view max band", "view max close", "view max chhupao", "view max hide", "normal view"])) {
            app.setViewMax(false);
            return finish("VIEW MAX", "VIEW MAX band kar diya hai; satellite selection bani rahegi.");
        }
        if (hasAny(query, ["labels on", "label on", "diagram dikhao", "labels dikhao"])) {
            app.setLabels(true);
            return finish("3D labels ON", "Spacecraft ke 3D component labels dikha raha hoon.");
        }
        if (hasAny(query, ["labels off", "label off", "labels band", "diagram band"])) {
            app.setLabels(false);
            return finish("3D labels OFF", "3D component labels chhupa diye hain.");
        }
        if (hasAny(query, ["panel chhupao", "panel hide", "hide panel", "panel dikhao", "show panel", "panel wapas"])) {
            const hidden = hasAny(query, ["chhupao", "hide"]);
            app.setInspectorPanelHidden(hidden);
            return finish("Inspector panel", hidden ? "Inspector panel collapse kar diya hai; 3D satellite screen par visible rahega." : "Inspector panel wapas dikha diya hai.");
        }

        if (hasAny(query, ["leo meo geo shells", "altitude shells", "shells", "leo meo geo"]) && hasAny(query, ["dikhao", "show", "on", "karo", "rakho"])) {
            app.setMode("earth");
            app.setOrbitMode("shells");
            return finish("Altitude Shells mode", "LEO, MEO aur GEO altitude shells dikha raha hoon.");
        }
        if (hasTerm(query, "constellation") && hasAny(query, ["orbit", "orbits", "dikhao", "show", "on"])) {
            app.setMode("earth");
            app.setOrbitMode("constellation");
            return finish("Constellation orbits", "Filtered satellite constellation ke representative orbit paths dikha raha hoon.");
        }
        if (hasAny(query, ["selected orbit", "sirf selected orbit"]) && hasAny(query, ["rakho", "dikhao", "show", "selected"])) {
            app.setMode("earth");
            app.setOrbitMode("selected");
            return finish("Selected orbit", "Selected satellite ka live SGP4 orbit path dikha raha hoon.");
        }
        if (hasAny(query, ["orbits band", "orbits chhupao", "hide orbits", "orbits off", "orbit off"])) {
            if (app.getMode() === "solar") app.setSolarOrbits(false);
            else app.setOrbitMode("off");
            return finish("Orbits OFF", "Orbit paths chhupa diye hain.");
        }
        if (hasAny(query, ["orbits dikhao", "orbits on", "show orbits", "orbit on"])) {
            if (app.getMode() === "solar") app.setSolarOrbits(true);
            else app.setOrbitMode("selected");
            return finish("Orbits ON", "Orbit paths dikha raha hoon.");
        }

        if (hasAny(query, ["pause", "pause karo", "roko", "simulation pause"])) {
            app.setMode("solar");
            app.setSpeed(0);
            return finish("Simulation paused", "Solar System simulation pause kar di hai.");
        }
        if (hasAny(query, ["normal speed", "1x", "normal speed karo"])) {
            app.setMode("solar");
            app.setSpeed(1);
            return finish("Simulation speed 1x", "Simulation normal 1x speed par hai.");
        }
        if (hasAny(query, ["fast karo", "speed badhao", "faster", "10x"])) {
            app.setMode("solar");
            app.setSpeed(10);
            return finish("Simulation speed 10x", "Solar System simulation 10x speed par kar di hai.");
        }

        if (hasAny(query, ["sab dikhao", "sab satellites dikhao", "filter hatao", "show all", "all satellites"])) {
            app.setInfoFilter("ALL");
            app.setCategory("ALL");
            const counts = app.getCounts();
            return finish("Satellite filters reset", `Saare ${counts.satellites} Earth satellites dikh rahe hain; ${counts.groundStations} ground stations aur ${counts.solarBodies} Solar System bodies bhi available hain.`);
        }
        if (hasAny(query, ["space stations", "sirf stations", "stations dikhao", "station filter"])) {
            app.setCategory("ALL");
            app.setInfoFilter("STATION");
            return finish("Space Station filter", "Sirf space stations filter kar diye hain. ISS aur Tiangong par focus karne ke liye unka naam boliye.");
        }
        if (hasAny(query, ["full info", "full information", "full info wale"])) {
            app.setCategory("ALL");
            app.setInfoFilter("FULL");
            return finish("Full Info filter", "Full information wale satellites filter kar diye hain.");
        }
        if (hasAny(query, ["partial info", "partial information"])) {
            app.setCategory("ALL");
            app.setInfoFilter("PARTIAL");
            return finish("Partial Info filter", "Partial information wale satellites filter kar diye hain.");
        }
        if (hasAny(query, ["no info", "classified", "classified satellites"])) {
            app.setCategory("ALL");
            app.setInfoFilter("NONE");
            return finish("No Info filter", "No Info aur classified objects filter kar diye hain.");
        }
        if (hasAny(query, ["weather satellites", "weather satellite", "mausam satellites", "mausam satellite"])) {
            app.setWeatherCategory();
            return finish("Weather satellite filter", "Weather satellites filter kiye hain, jaise INSAT aur NOAA.");
        }
        if (hasAny(query, ["isro satellites", "isro satellite", "isro dikhao"])) {
            chooseCategory("ISRO");
            return finish("ISRO satellite filter", "ISRO satellites filter kar diye hain.");
        }
        if (hasAny(query, ["imaging satellites", "land mapping", "mapping satellites", "camera satellites", "imaging dikhao"])) {
            chooseCategory("IMAGING");
            const satellite = app.focusSatellite("CARTOSAT");
            app.setViewMax(true);
            return finish("Imaging satellite view", satellite
                ? `${satellite.name} par focus karke VIEW MAX khol diya hai. Iska Earth-observation camera land mapping ke liye hai.`
                : "Earth-imaging satellites filter karke VIEW MAX khol diya hai.");
        }

        if (hasAny(query, ["kitne satellites", "satellite count", "status batao", "kitne hain", "status summary"])) {
            const counts = app.getCounts();
            return finish("Live ORBITA status", `Abhi ${counts.satellites} Earth Orbit satellites track ho rahe hain, ${counts.groundStations} ground stations hain aur Solar System mein ${counts.solarBodies} bodies hain.`);
        }
        if (hasAny(query, ["satellite info", "height aur speed", "height speed", "telemetry batao", "is satellite ki height"])
            || (hasAny(query, ["height", "altitude"]) && hasAny(query, ["speed", "velocity"]))) {
            return currentTelemetryReply();
        }

        if (hasAny(query, ["earthquake", "quake"])) {
            toggleQuakes(true);
            return finish("Earthquake layer", "Live global earthquake layer activate kar diya hai.");
        }
        if (hasAny(query, ["flight", "aircraft"])) {
            toggleFlights(true);
            return finish("Flight layer", "India sector flight layer activate kar diya hai.");
        }
        if (hasAny(query, ["india", "bharat"])) {
            app.setMode("earth");
            app.focusIndia();
            return finish("India par focus", "Globe ko India sector par focus kiya hai.");
        }
        if (hasAny(query, ["hello", "namaste", "kaise ho"]) || query === "hi") {
            const counts = app.getCounts();
            return finish("Namaste", `Namaste! ORBITA par ${counts.satellites} satellites, ${counts.groundStations} ground stations aur ${counts.solarBodies} Solar System bodies track ho rahe hain.`);
        }
        if (hasAny(query, ["unlock", "chalao"])) {
            app.setLocked(false);
            return finish("Globe rotation", "Earth rotation resume kar di hai.");
        }
        if (hasAny(query, ["lock", "rotation stop"])) {
            app.setLocked(true);
            return finish("Globe rotation", "Earth rotation lock kar di hai.");
        }

        const solarTarget = findTarget(query, solarTargets);
        if (solarTarget) return showSolarTarget(solarTarget);

        const satelliteTarget = findTarget(query, satelliteTargets);
        if (satelliteTarget) return focusSatelliteTarget(satelliteTarget);
        if (hasAny(query, ["what", "details", "details batao", "mission batao", "kya karta hai"])) {
            const telemetry = app.getSelectedTelemetry();
            if (telemetry) return finish(telemetry.name + " mission details", `${telemetry.name} mein ${telemetry.camera} payload hai. ${telemetry.details}`);
            return currentTelemetryReply();
        }
        if (hasAny(query, ["where", "kahan", "current position", "abhi kahan"])) return currentTelemetryReply();
        if (hasAny(query, ["next", "agla"])) {
            const list = app.getSatellites();
            const current = app.getSelectedTelemetry();
            const index = list.findIndex(item => current && item.norad === current.norad);
            const next = list[(index + 1 + list.length) % list.length];
            const selected = app.focusSatellite(next.key || next.norad);
            return finish("Next satellite", `${selected.name} par focus kar diya hai.`);
        }

        return finish(
            "Command samajh nahi aaya",
            "Maaf kijiye, command clear nahi hui. Aap satellite, planet, orbit mode ya filter ka naam bol sakte hain.",
            ["ISS kahan hai", "Mangal grah dikhao", "LEO shells dikhao"]
        );
    }

    function submitInput(field) {
        const text = field.value.trim();
        if (!text) return;
        field.value = "";
        handleCommand(text);
    }

    function toggleHelp(force) {
        const open = force === undefined ? helpPopover.hidden : Boolean(force);
        helpPopover.hidden = !open;
        helpButton.setAttribute("aria-expanded", String(open));
    }

    function setLanguage(nextLanguage) {
        language = nextLanguage === "hi-IN" ? "hi-IN" : "en-IN";
        if (recognition) recognition.lang = language;
        document.querySelectorAll("[data-voice-language]").forEach(button => {
            button.classList.toggle("active", button.dataset.voiceLanguage === language);
        });
    }

    function updateMuteButton() {
        muteButton.textContent = muted ? "🔇" : "🔊";
        muteButton.setAttribute("aria-label", muted ? "Unmute voice replies" : "Mute voice replies");
        muteButton.title = muted ? "Unmute voice replies" : "Mute voice replies";
        muteButton.classList.toggle("active", muted);
    }

    function syncMobileSheetState() {
        const sheet = document.getElementById("mobile-info-sheet");
        const mobile = window.matchMedia("(max-width: 767px)").matches;
        const sheetVisible = mobile && !document.body.classList.contains("solar-mode") && sheet.classList.contains("open");
        document.body.classList.toggle("voice-sheet-open", sheetVisible);
        document.body.classList.toggle("voice-sheet-expanded", sheetVisible && sheet.classList.contains("expanded"));
        document.body.classList.toggle("voice-sheet-collapsed", sheetVisible && sheet.classList.contains("inspector-collapsed"));
    }

    function init(bridge) {
        if (initialized) return;
        if (!bridge) throw new Error("ORBITA voice requires the app bridge.");
        app = bridge;
        micButton = document.getElementById("mic-pill-btn");
        input = document.getElementById("voice-command-input");
        response = document.getElementById("voice-response");
        understoodNode = document.getElementById("voice-understood");
        replyNode = document.getElementById("voice-reply");
        suggestionsNode = document.getElementById("voice-suggestions");
        waveform = document.getElementById("voice-speaking-wave");
        helpPopover = document.getElementById("voice-help-popover");
        helpButton = document.getElementById("voice-help-btn");
        muteButton = document.getElementById("voice-mute-btn");

        micButton.addEventListener("click", startListening);
        document.getElementById("voice-send-btn").addEventListener("click", () => submitInput(input));
        input.addEventListener("keydown", event => {
            event.stopPropagation();
            if (event.key === "Enter") {
                event.preventDefault();
                submitInput(input);
            }
        });
        const drawerInput = document.getElementById("voice-input");
        drawerInput.addEventListener("keydown", event => {
            event.stopPropagation();
            if (event.key === "Enter") {
                event.preventDefault();
                submitInput(drawerInput);
            }
        });
        document.getElementById("voice-response-close").addEventListener("click", () => { response.hidden = true; });
        helpButton.addEventListener("click", () => toggleHelp());
        muteButton.addEventListener("click", () => {
            muted = !muted;
            if (muted && "speechSynthesis" in window) window.speechSynthesis.cancel();
            setSpeaking(false);
            updateMuteButton();
        });
        document.querySelectorAll("[data-voice-example]").forEach(button => {
            button.addEventListener("click", () => {
                toggleHelp(false);
                handleCommand(button.dataset.voiceExample);
            });
        });
        document.querySelectorAll("[data-voice-language]").forEach(button => {
            button.addEventListener("click", () => setLanguage(button.dataset.voiceLanguage));
        });

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            recognition = new SpeechRecognition();
            recognition.lang = language;
            recognition.interimResults = true;
            recognition.continuous = false;
            recognition.onstart = () => {
                setListeningUi(true);
                input.placeholder = "Listening… boliye, main sun raha hoon";
            };
            recognition.onresult = event => {
                let finalTranscript = "";
                let interimTranscript = "";
                for (let index = event.resultIndex; index < event.results.length; index++) {
                    if (event.results[index].isFinal) finalTranscript += event.results[index][0].transcript;
                    else interimTranscript += event.results[index][0].transcript;
                }
                if (interimTranscript) input.value = interimTranscript;
                if (finalTranscript.trim()) {
                    input.value = finalTranscript.trim();
                    submitInput(input);
                }
            };
            recognition.onerror = event => {
                setListeningUi(false);
                document.getElementById("voice-pill").classList.add("voice-error");
                finish("Mic error", `Microphone error (${event.error}). Permission check karein ya command type karein.`, [], false);
                window.setTimeout(() => document.getElementById("voice-pill").classList.remove("voice-error"), 3500);
            };
            recognition.onend = () => {
                setListeningUi(false);
                input.placeholder = placeholders[0];
            };
        }

        if ("speechSynthesis" in window) {
            refreshVoices();
            window.speechSynthesis.addEventListener("voiceschanged", refreshVoices);
        }
        let placeholderIndex = 0;
        placeholderTimer = window.setInterval(() => {
            if (document.activeElement === input || listening) return;
            placeholderIndex = (placeholderIndex + 1) % placeholders.length;
            input.placeholder = placeholders[placeholderIndex];
        }, 5000);
        const sheet = document.getElementById("mobile-info-sheet");
        new MutationObserver(syncMobileSheetState).observe(sheet, { attributes: true, attributeFilter: ["class"] });
        new MutationObserver(syncMobileSheetState).observe(document.body, { attributes: true, attributeFilter: ["class"] });
        window.addEventListener("resize", syncMobileSheetState);
        syncMobileSheetState();
        updateMuteButton();
        initialized = true;
    }

    window.ORBITA_VOICE = {
        init,
        handleCommand,
        toggleListening: startListening,
        setMuted: value => {
            muted = Boolean(value);
            if (muted && "speechSynthesis" in window) window.speechSynthesis.cancel();
            setSpeaking(false);
            updateMuteButton();
        },
        isMuted: () => muted,
        getLanguage: () => language,
        setLanguage
    };
})();
