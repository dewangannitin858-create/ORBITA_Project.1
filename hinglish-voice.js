(function () {
    const solarTargets = [
        { id: "sun", aliases: ["sun", "suraj", "surya"] },
        { id: "mercury", aliases: ["mercury", "budh"] },
        { id: "venus", aliases: ["venus", "shukra"] },
        { id: "earth", aliases: ["earth", "prithvi", "dharti"] },
        { id: "luna", aliases: ["moon", "chaand", "chand", "chandra", "luna"] },
        { id: "mars", aliases: ["mars", "mangal grah", "mangal"] },
        { id: "jupiter", aliases: ["jupiter", "brihaspati", "brishpati", "guru"] },
        { id: "saturn", aliases: ["saturn", "shani grah", "shani"] },
        { id: "uranus", aliases: ["uranus", "arun"] },
        { id: "neptune", aliases: ["neptune", "varun"] },
        { id: "pluto", aliases: ["pluto", "yam"] },
        { id: "voyager1", aliases: ["voyager 1"] },
        { id: "voyager2", aliases: ["voyager 2"] },
        { id: "voyager1", aliases: ["voyager", "voyager one"] },
        { id: "voyager2", aliases: ["voyager two"] },
        { id: "jwst", aliases: ["jwst", "james webb", "webb"] },
        { id: "parker", aliases: ["parker solar probe", "parker"] },
        { id: "juno", aliases: ["juno"] },
        { id: "chandrayaan3", aliases: ["chandrayaan 3", "chandrayaan-3", "chandrayaan", "chandrayan"] },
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
        ["सैटेलाइट", "satellite"], ["ग्रह", "grah"],
        ["चंद्रयान", "chandrayaan"], ["चन्द्रयान", "chandrayaan"], ["टाइटन", "titan"],
        ["यूरोपा", "europa"], ["फोबोस", "phobos"], ["चारोन", "charon"], ["सूरज", "suraj"],
        ["सूर्य", "surya"], ["बुध", "budh"],
        ["शुक्र", "shukra"], ["पृथ्वी", "prithvi"], ["धरती", "dharti"], ["चाँद", "chaand"],
        ["चांद", "chaand"], ["चन्द्र", "chandra"], ["चंद्र", "chandra"], ["मंगल", "mangal"],
        ["बृहस्पति", "brihaspati"], ["गुरु", "guru"], ["शनि", "shani"], ["अरुण", "arun"],
        ["वरुण", "varun"], ["प्लूटो", "pluto"], ["यम", "yam"], ["कक्षा", "orbit"],
        ["खोलो", "kholo"], ["वापस", "wapas"], ["जाओ", "jao"], ["छुपाओ", "chupao"],
        ["हटाओ", "hatao"], ["बंद", "band"], ["चालू", "on"], ["करो", "karo"], ["रुको", "roko"],
        ["और", "aur"], ["फिर", "phir"], ["क्या", "kya"], ["क्यों", "kyun"], ["कैसा", "kaisa"],
        ["कैसी", "kaisi"], ["होता", "hota"], ["है", "hai"], ["हैं", "hain"], ["बादल", "badal"],
        ["बारिश", "barish"], ["रात", "raat"], ["उड़ता", "udta"], ["गिरते", "girte"]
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
    let languageMode = "auto";
    let lastDetectedLanguage = "english";
    let language = "en-IN";
    let voices = [];
    let responseTimer = 0;
    let placeholderTimer = 0;
    let initialized = false;
    let micButton, input, response, understoodNode, replyNode, suggestionsNode, modeToggle;
    let waveform, helpPopover, helpButton, muteButton;
    let currentCommand = "";
    let batchContext = null;

    function normalize(raw) {
        let value = String(raw || "").toLowerCase().normalize("NFC");
        hindiTerms.forEach(term => { value = value.split(term[0]).join(term[1]); });
        return value
            .replace(/[.,!?;:"'`(){}\[\]<>/\\|_-]+/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    const hinglishMarkers = new Set([
        "kahan", "kahaan", "dikhao", "dikha", "batao", "bataye", "kaisa", "kaisi", "kaise",
        "kab", "karo", "hai", "hain", "grah", "mausam", "badal", "chaand", "chand",
        "raat", "suraj", "shani", "mangal", "brihaspati", "dharti", "prithvi", "upar",
        "neeche", "chhupao", "hatao", "band", "kholo", "dikhega", "aayega", "barish",
        "baarish", "kyun", "kya", "kitni", "kitne", "gati", "tez", "dheere", "aur"
    ]);

    function detectLanguage(raw) {
        if (languageMode === "hinglish") return "hinglish";
        if (languageMode === "english") return "english";
        const text = String(raw || "");
        if (/[\u0900-\u097f]/.test(text)) return "hinglish";
        const words = normalize(text).split(/\s+/);
        return words.some(word => hinglishMarkers.has(word)) ? "hinglish" : "english";
    }

    function responseLanguage() {
        return batchContext ? batchContext.language : detectLanguage(currentCommand);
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

    function editDistance(left, right) {
        if (left === right) return 0;
        if (!left.length) return right.length;
        if (!right.length) return left.length;
        let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
        for (let row = 1; row <= left.length; row++) {
            const current = [row];
            for (let column = 1; column <= right.length; column++) {
                current[column] = Math.min(
                    current[column - 1] + 1,
                    previous[column] + 1,
                    previous[column - 1] + (left[row - 1] === right[column - 1] ? 0 : 1)
                );
            }
            previous = current;
        }
        return previous[right.length];
    }

    const commandFillers = /\b(?:please|show|display|focus|track|open|close|turn|switch|set|enable|disable|hide|start|stop|on|off|to|the|a|an|in|for|me|my|about|tell|me|what|is|are|how|why|does|do|can|you|could|would|now|current|currently|abhi|kahan|kahaan|dikhao|dikha|batao|bataye|kaisa|kaisi|kaise|kab|karo|hai|hain|grah|mausam|badal|chaand|chand|raat|upar|neeche|ke|ki|ka|mein|me|par|aur|phir|hota|kyun|kya|kitni|kitne|degree|orbit|orbits|satellite|satellites|planet|planets|body|bodies|please|view|max|ground|station|weather|temp|temperature|cloud|clouds|badal|lights|city|day|night|labels|label|parts|diagram|panel|pass|passes|next|kab|aayega|aayegi|dikhega|dikhegi|batao|prediction|predict|skywatch|overhead)\b/g;

    function commandSubject(query) {
        return normalize(query).replace(commandFillers, " ").replace(/\s+/g, " ").trim();
    }

    function fuzzyScore(subject, candidates) {
        if (!subject) return Infinity;
        let best = Infinity;
        for (const candidate of candidates) {
            const value = normalize(candidate);
            if (!value) continue;
            if (subject === value) return 0;
            if ((" " + subject + " ").includes(" " + value + " ")) best = Math.min(best, 1);
            if (value.includes(subject) && subject.length >= 3) best = Math.min(best, 2);
            const queryWords = subject.split(/\s+/);
            const valueWords = value.split(/\s+/);
            for (const queryWord of queryWords) {
                for (const valueWord of valueWords) {
                    if (queryWord.length < 3 || valueWord.length < 3) continue;
                    best = Math.min(best, editDistance(queryWord, valueWord) + 2);
                }
            }
        }
        return best;
    }

    function solarCandidates() {
        const candidates = solarTargets.map(target => ({
            target,
            label: target.aliases[0],
            aliases: target.aliases
        }));
        const bodies = app.getSolarBodies();
        bodies.forEach(body => {
            const alias = body.id === "luna" ? ["moon", "chaand", "chand", "chandra", body.name] : [body.name, body.id];
            const existing = candidates.find(item => item.target.id === body.id);
            if (existing) existing.aliases = Array.from(new Set(existing.aliases.concat(alias)));
            else candidates.push({ target: { id: body.id, aliases: alias }, label: body.name, aliases: alias });
        });
        return candidates;
    }

    function matchSolarTarget(query) {
        const subject = commandSubject(query);
        const candidates = solarCandidates();
        for (const candidate of candidates) {
            if (candidate.aliases.some(alias => hasTerm(normalize(query), normalize(alias)))) return candidate;
        }
        const ranked = candidates.map(candidate => ({
            candidate,
            score: fuzzyScore(subject, candidate.aliases.concat(candidate.label, candidate.target.id))
        })).sort((left, right) => left.score - right.score);
        return ranked[0] && ranked[0].score <= 4 ? ranked[0].candidate : null;
    }

    const stationAliases = [
        { aliases: ["istrac", "bengaluru", "bangalore"], name: "ISTRAC Bengaluru" },
        { aliases: ["hassan", "mcf"], name: "MCF Hassan" },
        { aliases: ["sriharikota", "shar", "sdsc"], name: "SDSC Sriharikota" },
        { aliases: ["shadnagar", "nrsc"], name: "NRSC Shadnagar" },
        { aliases: ["port blair"], name: "ISTRAC Port Blair" },
        { aliases: ["houston", "nasa houston"], name: "NASA Houston MCC" },
        { aliases: ["darmstadt", "esa esoc"], name: "ESA ESOC Darmstadt" },
        { aliases: ["tsukuba", "jaxa"], name: "JAXA Tsukuba" }
    ];

    function matchStation(query) {
        const stations = app.getGroundStations();
        const subject = commandSubject(query);
        if (!subject) return null;
        const queryHasStationContext = /\b(?:station|ground|mcc|esoc|tsukuba|hassan|sriharikota|shadnagar|bengaluru|houston|darmstadt)\b/.test(normalize(query));
        if (!queryHasStationContext && stations.some(station => normalize(station.agency || "") === subject)) return null;
        for (const station of stations) {
            const name = normalize(station.name);
            const agency = normalize(station.agency || "");
            if ((name.includes(subject) || subject.includes(name)) && !(agency && agency.includes(subject))) return station;
        }
        for (const entry of stationAliases) {
            if (entry.aliases.some(alias => hasTerm(normalize(query), normalize(alias)))) {
                return stations.find(station => station.name === entry.name) || null;
            }
        }
        const ranked = stations.map(station => ({
            station,
            score: fuzzyScore(subject, [station.name, station.agency])
        })).sort((left, right) => left.score - right.score);
        return ranked[0] && ranked[0].score <= 4 ? ranked[0].station : null;
    }

    function matchSatellite(query) {
        const subject = commandSubject(query);
        const satellites = app.getSatellites();
        const familyAliases = {
            spacex: ["starlink"],
            nasa: ["iss", "hubble"],
            roscosmos: ["iss"],
            isro: ["cartosat", "insat", "navic", "gsat", "resourcesat", "risat", "oceansat"],
            esa: ["sentinel"],
            cnes: ["spot"],
            navic: ["navic", "irnss"]
        };
        const family = familyAliases[subject];
        if (family) {
            const matches = satellites.filter(item => family.some(alias =>
                normalize(item.name).includes(alias)
                || normalize(item.key || "").includes(alias)
                || item.tags.some(tag => normalize(tag).includes(alias))
            ));
            if (matches.length) return { satellite: matches[0], family: subject };
        }
        let best = null;
        let bestScore = Infinity;
        satellites.forEach(satellite => {
            const values = [satellite.name, satellite.key, satellite.norad, satellite.agency, satellite.badge, satellite.orbit]
                .concat(satellite.tags || [])
                .filter(Boolean);
            const score = fuzzyScore(subject, values);
            if (score < bestScore) {
                best = satellite;
                bestScore = score;
            }
        });
        return best && bestScore <= 4 ? { satellite: best, family: null } : null;
    }

    function englishReplyFor(understood, reply) {
        const label = String(understood || "").toLowerCase();
        const telemetry = app && app.getSelectedTelemetry();
        if (/live satellite telemetry/.test(label) && telemetry) {
            return `${telemetry.name} is currently over ${telemetry.region}, at ${Number(telemetry.altitude).toFixed(1)} km altitude and moving at ${Number(telemetry.velocity).toFixed(2)} km/s.`;
        }
        if (/par focus|on focus|focus/.test(label)) {
            const name = understood.replace(/\s+par focus|\s+par\s+focus|\s+par focus/i, "").trim();
            if (name && telemetry && normalize(name).includes(normalize(telemetry.name).split(" ")[0])) {
                return `Focused on ${telemetry.name} in Earth Orbit. It is over ${telemetry.region} at ${Number(telemetry.altitude).toFixed(1)} km altitude.`;
            }
            return `Focused on ${name || "the selected object"} in the 3D view.`;
        }
        if (/orbits off/.test(label)) return "Orbit paths are now hidden.";
        if (/orbits on/.test(label)) return "Orbit paths are now visible.";
        if (/labels on/.test(label)) return "3D spacecraft component labels are now visible.";
        if (/labels off/.test(label)) return "3D spacecraft component labels are now hidden.";
        if (/view max/.test(label)) return /band|close/i.test(reply) ? "VIEW MAX is closed; the satellite remains selected." : "The satellite's VIEW MAX inspector is open.";
        if (/earth orbit mode/.test(label)) return "Returned to Earth Orbit tracking.";
        if (/solar system mode/.test(label)) return "The Solar System view is open. Choose a planet, moon, or probe.";
        if (/altitude shells/.test(label)) return "LEO, MEO, and GEO altitude shells are visible.";
        if (/weather satellite filter/.test(label)) return "Showing weather satellites such as INSAT and NOAA.";
        if (/space station filter/.test(label)) return "Showing only space stations.";
        if (/full info filter/.test(label)) return "Showing satellites with full information.";
        if (/partial info filter/.test(label)) return "Showing satellites with partial information.";
        if (/no info filter/.test(label)) return "Showing satellites with no information and classified objects.";
        if (/isro satellite filter/.test(label)) return "Showing ISRO satellites.";
        if (/imaging satellite view/.test(label)) return "Showing Earth-imaging satellites and opening the selected spacecraft dossier.";
        if (/satellite filters reset/.test(label)) return `All ${app.getCounts().satellites} Earth satellites are visible.`;
        if (/satellite count|orbita status/.test(label)) {
            const counts = app.getCounts();
            return `${counts.satellites} Earth satellites and ${counts.groundStations} ground stations are available; the Solar System catalog contains ${counts.solarBodies} bodies.`;
        }
        if (/ground station/.test(label)) return "Focused the selected ground station on Earth.";
        if (/weather/.test(label)) return "I updated the live weather panel and focused the requested location.";
        if (/pass predictor|next pass/.test(label)) return "I opened the 24-hour satellite pass predictor and loaded the next pass.";
        if (/day.?night|city lights/.test(label)) {
            return /off|hidden|band/i.test(reply) ? "The day/night overlay and city lights are off." : "The day/night terminator and city lights are on.";
        }
        if (/india/.test(label)) return "Focused the globe on India.";
        if (/simulation paused/.test(label)) return "The Solar System simulation is paused.";
        if (/simulation speed/.test(label)) return /10x/.test(label) ? "The Solar System is running at 10× speed." : "The Solar System is running at normal speed.";
        if (/no public|not available/.test(reply)) return "That item is not available in the current catalog.";
        return "Done — I updated the requested ORBITA view.";
    }

    function scheduleHide() {
        window.clearTimeout(responseTimer);
        responseTimer = window.setTimeout(() => {
            if (!window.speechSynthesis || !window.speechSynthesis.speaking) response.hidden = true;
        }, 9500);
    }

    function showResponse(understood, reply, suggestions, replyLanguage) {
        window.clearTimeout(responseTimer);
        const englishHeading = String(understood || "")
            .replace(/\s+par focus/gi, " focus")
            .replace(/\s+ki live telemetry/gi, " live telemetry")
            .replace(/\s+par focus/gi, " focus");
        understoodNode.textContent = understood
            ? (replyLanguage === "english" ? "Understood: " + englishHeading : "Samjha: " + understood)
            : "ORBITA";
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

    function finish(understood, reply, suggestions, shouldSpeak, englishReply) {
        const replyLanguage = responseLanguage();
        const english = englishReply || englishReplyFor(understood, reply);
        if (batchContext) {
            batchContext.replies.push({
                hinglish: reply,
                english,
                shouldSpeak: shouldSpeak !== false
            });
            return { understood, reply };
        }
        const localizedReply = replyLanguage === "english" ? english : reply;
        showResponse(understood, localizedReply, suggestions, replyLanguage);
        if (shouldSpeak !== false) speak(localizedReply, replyLanguage);
        return { understood, reply: localizedReply };
    }

    function refreshVoices() {
        if ("speechSynthesis" in window) voices = window.speechSynthesis.getVoices();
    }

    function preferredVoice(replyLanguage) {
        if (replyLanguage === "english") {
            return voices.find(voice => /^en-IN$/i.test(voice.lang || ""))
                || voices.find(voice => /^en-US$/i.test(voice.lang || ""))
                || voices.find(voice => /^en/i.test(voice.lang || ""))
                || voices[0]
                || null;
        }
        return voices.find(voice => /google.*हिन्दी|google.*hindi/i.test(voice.name))
            || voices.find(voice => /^hi-IN$/i.test(voice.lang || ""))
            || voices.find(voice => /^(hi|en)-IN$/i.test(voice.lang || "") && /heera|neerja|prabhat|google/i.test(voice.name))
            || voices.find(voice => /^en-IN$/i.test(voice.lang || ""))
            || voices.find(voice => /^hi/i.test(voice.lang || ""))
            || voices[0]
            || null;
    }

    function speak(text, replyLanguage) {
        if (muted || !("speechSynthesis" in window) || typeof window.SpeechSynthesisUtterance !== "function") return;
        window.speechSynthesis.cancel();
        refreshVoices();
        const utterance = new window.SpeechSynthesisUtterance(text);
        const voice = preferredVoice(replyLanguage);
        if (voice) {
            utterance.voice = voice;
            utterance.lang = voice.lang;
        } else {
            utterance.lang = replyLanguage === "english" ? "en-IN" : "hi-IN";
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
            `${telemetry.name} abhi ${telemetry.region} ke upar ${Number(telemetry.altitude).toFixed(1)} km ki unchai par ${Number(telemetry.velocity).toFixed(2)} km/s ki speed se move kar raha hai.`,
            [],
            true,
            `${telemetry.name} is currently over ${telemetry.region}, at ${Number(telemetry.altitude).toFixed(1)} km altitude and moving at ${Number(telemetry.velocity).toFixed(2)} km/s.`
        );
    }

    function focusNamedSatellite(query) {
        if (!commandSubject(query)) return null;
        const match = matchSatellite(query);
        if (!match) return null;
        if (match.family === "spacex" || match.family === "starlink") app.setCategory("STARLINK");
        else if (match.family === "isro") app.setCategory("ISRO");
        return app.focusSatellite(match.satellite.norad || match.satellite.key || match.satellite.name);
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
            `${body.name} yani ${body.type === "Moon" ? "chaand" : body.type === "Deep-Space Probe" ? "deep-space probe" : body.type.toLowerCase()} par focus kar diya hai — ${facts}.`,
            [],
            true,
            body.type === "Moon"
                ? `Focused on ${body.name}, a natural moon of ${body.parent}.`
                : body.type === "Star"
                    ? "Focused on the Sun, the star at the center of the Solar System."
                : `Focused on ${body.name}, ${body.type.toLowerCase()}, ${distanceAu.toFixed(2)} AU from the Sun.${moons.length ? ` It has ${moons.length} major moons.` : ""}`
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
            `${satellite.name} ko Earth Orbit mein focus kiya hai. Abhi yeh ${telemetry.region} ke upar ${Number(telemetry.altitude).toFixed(1)} km altitude par hai, speed ${Number(telemetry.velocity).toFixed(2)} km/s hai.`,
            [],
            true,
            `Focused on ${satellite.name} in Earth Orbit. It is over ${telemetry.region} at ${Number(telemetry.altitude).toFixed(1)} km altitude, moving at ${Number(telemetry.velocity).toFixed(2)} km/s.`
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
            const text = typeof reply === "string" ? reply : "Orbital enhancement update ho gaya hai.";
            return finish("Pass predictor / Day-Night", text, [], true, englishPassReply(text));
        }, () => finish("Pass predictor / Day-Night", "Orbital enhancement abhi response nahi de paaya. Baad mein dobara try karein.", [], false,
            "The orbital enhancement could not respond. Please try again later."));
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
                const english = englishWeatherReply();
                return finish("Weather query", reply || "Weather query weather module ko bhej di hai.", [], true, english);
            }, () => finish("Weather query", "Weather module abhi response nahi de paaya. Baad mein dobara try karein.", [], false, "The weather service did not respond. Please try again shortly."));
        }
        app.setWeatherCategory();
        return finish(
            "Weather query",
            "Abhi live weather module next update mein connect hoga, tab tak main weather satellites jaise INSAT aur NOAA dikha sakta hoon!",
            ["INSAT dikhao", "Weather satellites dikhao"],
            true,
            "The live weather module is unavailable. I can still show weather satellites such as INSAT and NOAA."
        );
    }

    function englishWeatherReply() {
        const state = window.ORBITA_WEATHER && window.ORBITA_WEATHER.getState();
        const last = state && state.lastWeather;
        const weather = last && last.weather;
        if (!weather) return "I opened the live weather panel. Search a city or use My Location to load current conditions.";
        const condition = document.getElementById("weather-condition");
        const conditionText = condition ? condition.textContent : "current conditions";
        const title = last.title || "Selected location";
        return `${title}: ${Number(weather.temperature).toFixed(0)}°C, ${conditionText.toLowerCase()}, wind ${Number(weather.windSpeed).toFixed(0)} km/h, and humidity ${Number(weather.humidity).toFixed(0)}%.`;
    }

    function englishPassReply(moduleReply) {
        const state = window.ORBITA_ENHANCE && window.ORBITA_ENHANCE.getState();
        const pass = state && state.passes && state.passes[0];
        if (!pass) {
            return /nahi mila|no pass/i.test(moduleReply || "")
                ? "No pass above 10° elevation was found in the next 24 hours for this observer."
                : "I opened the 24-hour satellite pass predictor. Choose an observer location to calculate upcoming passes.";
        }
        const observer = state.observer && state.observer.name ? state.observer.name.split(",")[0] : "your location";
        const remaining = Math.max(0, Math.floor((pass.riseTime - Date.now()) / 60000));
        const when = pass.ongoing ? "now" : remaining >= 60
            ? `in ${Math.floor(remaining / 60)} hours and ${remaining % 60} minutes`
            : `in ${remaining} minutes`;
        const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
        const direction = directions[Math.round(pass.azimuth / 45) % 8];
        return `${pass.name} will pass over ${observer} ${when}, reaching ${pass.maxElevation.toFixed(0)}° elevation toward ${direction}.`;
    }

    function answerKnowledge(raw, query) {
        const question = /\?|(?:^|\s)(?:what|how|why|who|kya|kyun|kaise|kitni|kitne|kitna|hota|hai)\b/.test(raw.toLowerCase())
            || /(?:what|how|why|who|kya|kyun|kaise|kitni|kitne|kitna|meaning|explain)/.test(query);
        if (!question) return false;
        const lower = query;
        const counts = app.getCounts();
        if (/\b(?:leo|meo|geo)\b/.test(lower) && /\b(?:kya|what|meaning|explain|hota|hai)\b/.test(lower)) {
            app.setMode("earth");
            app.setOrbitMode("shells");
            return finish(
                "LEO / MEO / GEO",
                "LEO, MEO aur GEO alag orbital height zones hain: LEO Earth ke paas, MEO navigation satellites ka region, aur GEO mein satellite ka period Earth ke rotation ke barabar hota hai.",
                [],
                true,
                "LEO, MEO, and GEO are orbital altitude regions: LEO is close to Earth, MEO hosts many navigation satellites, and GEO satellites orbit once per day and appear fixed over the equator."
            );
        }
        if (/\bsgp4\b/.test(lower)) {
            return finish(
                "SGP4",
                "SGP4 ek orbital propagation model hai jo satellite ke TLE data se uski estimated position aur velocity nikalta hai.",
                [],
                true,
                "SGP4 is an orbital propagation model that uses a satellite's Two-Line Element data to estimate its position and velocity over time."
            );
        }
        if (/\biss\b/.test(lower) && /\b(?:speed|fast|tez|kitni|gati|move|travel|orbit|ghum)\b/.test(lower)) {
            const satellite = app.focusSatellite("ISS");
            const telemetry = app.getSelectedTelemetry();
            const speed = telemetry ? Number(telemetry.velocity) * 3600 : 27720;
            return finish(
                "ISS orbital speed",
                `ISS lagbhag ${Math.round(speed / 10) * 10} kilometer per hour, ya kareeb 7.7 kilometer per second ki speed se Earth ka chakkar lagata hai; ek orbit mein lagbhag 90 minute lagte hain.`,
                [],
                true,
                `The ISS travels at about ${Math.round(speed / 10) * 10} km/h (roughly 7.7 km/s) and completes an orbit in about 90 minutes.`
            );
        }
        if (/voyager/.test(lower) && /\b(?:where|kahan|abhi|position)\b/.test(lower)) {
            app.setMode("solar");
            app.focusSolarBody("voyager1");
            return finish(
                "Voyager 1",
                "Voyager 1 par Solar System view mein focus kiya hai. ORBITA ka probe marker modeled hai; yeh live spacecraft telemetry feed nahi hai.",
                [],
                true,
                "Focused on Voyager 1 in the Solar System view. ORBITA's probe marker is a visualization, not a live spacecraft telemetry feed."
            );
        }
        if (/who built|who made|creator|developer|kisne banaya|kisne banai/.test(lower)) {
            return finish(
                "ORBITA project",
                "ORBITA ko Nitin Kumar Dewangan ne banaya hai.",
                [],
                true,
                "ORBITA was built by Nitin Kumar Dewangan."
            );
        }
        if (/why.*(?:satellite|fall)|satellite.*(?:fall|gir)|kyun.*(?:gir|fall)|why do satellites/.test(lower)) {
            return finish(
                "Why satellites stay in orbit",
                "Satellites gravity ki wajah se lagataar free-fall mein hote hain, lekin unki aage ki speed itni hoti hai ki woh Earth se takraane ke bajay uske around girte rehte hain.",
                [],
                true,
                "Satellites are continuously falling under gravity, but their forward speed is high enough that they keep falling around Earth instead of hitting it."
            );
        }
        if (/how does orbita work|what problem does orbita solve|orbita.*work|orbita.*solve/.test(lower)) {
            return finish(
                "About ORBITA",
                `ORBITA real-time SGP4 tracking, 3D spacecraft views, ground stations, weather aur Solar System visualization ko ek interface mein jodta hai. Ismein ${counts.satellites} satellites aur ${counts.solarBodies} Solar System bodies available hain.`,
                [],
                true,
                `ORBITA combines SGP4 satellite tracking, 3D spacecraft views, ground stations, live weather, and Solar System visualization in one interface. It currently includes ${counts.satellites} satellites and ${counts.solarBodies} Solar System bodies.`
            );
        }
        if (/how many satellites|satellite count|kitne satellites|kitne hain/.test(lower)) {
            return finish(
                "Live ORBITA catalog",
                `Abhi ${counts.satellites} Earth satellites, ${counts.groundStations} ground stations aur ${counts.solarBodies} Solar System bodies track ho rahe hain.`,
                [],
                true,
                `ORBITA currently tracks ${counts.satellites} Earth satellites, ${counts.groundStations} ground stations, and ${counts.solarBodies} Solar System bodies.`
            );
        }
        if (/why.*(?:orbit|fall)|satellite.*fall|satellites.*fall|kyun.*gir/.test(lower)) {
            return finish(
                "Orbital motion",
                "Gravity satellite ko Earth ki taraf kheenchti hai, aur uski sideways speed use zameen par girne ke bajay orbit mein rakhti hai.",
                [],
                true,
                "Gravity pulls a satellite toward Earth while its sideways speed keeps it in orbit rather than letting it hit the ground."
            );
        }
        return false;
    }

    function handleFeatureCommand(raw, query) {
        const q = normalize(query);
        const isOff = hasAny(q, ["off", "band", "hide", "chhupao", "hatao", "remove"]);
        const isOn = hasAny(q, ["on", "show", "dikhao", "karo", "enable", "open", "turn"]);

        if (hasAny(q, ["weather satellites", "weather satellite", "mausam satellites", "mausam satellite"])
            || hasAny(q, ["noaa", "insat"]) && hasAny(q, ["weather", "mausam"])) return false;
        if (hasAny(q, ["clouds", "cloud", "badal"]) && (isOn || isOff || !commandSubject(q))) {
            const enabled = !isOff;
            app.setMode("earth");
            if (window.ORBITA_WEATHER) window.ORBITA_WEATHER.setCloudsVisible(enabled);
            return finish("3D Clouds", enabled ? "3D badal layer on kar di hai." : "3D badal layer band kar di hai.", [], true,
                enabled ? "The 3D cloud layer is on." : "The 3D cloud layer is off.");
        }
        if (hasAny(q, ["weather pins", "pins"]) && (isOn || isOff || !commandSubject(q))) {
            const enabled = !isOff;
            app.setMode("earth");
            if (window.ORBITA_WEATHER) window.ORBITA_WEATHER.setPinsVisible(enabled);
            return finish("Weather Pins", enabled ? "Live weather pins dikha diye hain." : "Live weather pins band kar diye hain.", [], true,
                enabled ? "Live weather pins are on." : "Live weather pins are off.");
        }
        if (hasAny(q, ["day night", "city lights", "raat", "terminator"]) && (isOn || isOff || !commandSubject(q))) {
            const enabled = !isOff;
            app.setMode("earth");
            if (window.ORBITA_ENHANCE) window.ORBITA_ENHANCE.setDayNight(enabled);
            return finish("Day/Night and City Lights", enabled ? "Day/night terminator aur city lights on kar diye hain." : "Day/night terminator aur city lights band kar diye hain.", [], true,
                enabled ? "The day/night terminator and city lights are on." : "The day/night terminator and city lights are off.");
        }
        if (hasAny(q, ["weather panel", "mausam panel"])) {
            const close = hasAny(q, ["off", "band", "close", "hide", "chhupao"]);
            if (window.ORBITA_WEATHER) window.ORBITA_WEATHER.togglePanel(!close);
            return finish("Weather Inspector", close ? "Weather panel band kar diya hai." : "Weather panel khol diya hai.", [], true,
                close ? "The Weather Inspector is closed." : "The Weather Inspector is open.");
        }
        if (hasAny(q, ["next pass", "pass", "skywatch", "overhead", "kab aayega", "kab dikhega"])) {
            return enhancementQuery(raw);
        }
        if (hasAny(q, ["weather", "mausam", "rain", "rainfall", "barish", "baarish", "temp", "temperature", "cyclone"])) {
            if (!commandSubject(q) || /^(?:weather|mausam|rain|barish|baarish|temp|temperature)$/.test(commandSubject(q))) {
                if (window.ORBITA_WEATHER) window.ORBITA_WEATHER.togglePanel(true);
                return finish("Weather Inspector", "Weather panel khol diya hai. Shehar ka naam bolkar live mausam dekhein.", [], true,
                    "The live weather panel is open. Say a city name to load its current conditions.");
            }
            return weatherQuery(raw);
        }
        if (hasAny(q, ["constellation"])) {
            app.setMode("earth");
            app.setOrbitMode("constellation");
            return finish("Constellation orbits", "Filtered constellation orbit paths dikha raha hoon.", [], true,
                "Showing representative orbit paths for the current constellation filter.");
        }
        if (hasAny(q, ["leo", "meo", "geo", "shells"]) && (isOn || !commandSubject(q))) {
            app.setMode("earth");
            app.setOrbitMode("shells");
            return finish("Altitude Shells mode", "LEO, MEO aur GEO altitude shells dikha raha hoon.", [], true,
                "LEO, MEO, and GEO altitude shells are visible.");
        }
        if (hasAny(q, ["orbits off", "orbit off", "hide orbits", "orbits band", "orbits chhupao"])
            || hasAny(q, ["orbits", "orbit"]) && isOff) {
            if (app.getMode() === "solar") app.setSolarOrbits(false);
            else app.setOrbitMode("off");
            return finish("Orbits OFF", "Orbit paths chhupa diye hain.", [], true, "Orbit paths are now hidden.");
        }
        if (hasAny(q, ["orbits on", "orbit on", "show orbits", "orbits dikhao"])
            || hasAny(q, ["orbits", "orbit"]) && isOn) {
            if (app.getMode() === "solar") app.setSolarOrbits(true);
            else app.setOrbitMode("selected");
            return finish("Orbits ON", "Orbit paths dikha raha hoon.", [], true, "Orbit paths are now visible.");
        }
        if (hasAny(q, ["view max", "zoom", "closeup", "close up", "inspect satellite"])
            && !isOff
            && (isOn || !commandSubject(q) || commandSubject(q) === "zoom" || commandSubject(q) === "closeup" || commandSubject(q) === "close up")) {
            focusNamedSatellite(q);
            app.setViewMax(true);
            return finish("VIEW MAX", "Satellite ka VIEW MAX inspector khol diya hai.", [], true, "The satellite's VIEW MAX inspector is open.");
        }
        if (hasAny(q, ["normal view", "view max off", "view max close", "view max band", "view max hide"])
            || hasAny(q, ["view max"]) && isOff) {
            app.setViewMax(false);
            return finish("VIEW MAX", "VIEW MAX band kar diya hai; satellite selection bani rahegi.", [], true, "VIEW MAX is closed; the satellite remains selected.");
        }
        if (hasAny(q, ["labels off", "label off", "labels band", "hide labels"])) {
            app.setLabels(false);
            return finish("3D labels OFF", "3D component labels chhupa diye hain.", [], true, "3D spacecraft component labels are hidden.");
        }
        if (hasAny(q, ["labels", "label", "parts", "diagram"]) && (isOn || !commandSubject(q))) {
            focusNamedSatellite(q);
            app.setLabels(true);
            return finish("3D labels ON", "Spacecraft ke 3D component labels dikha raha hoon.", [], true, "3D spacecraft component labels are visible.");
        }
        if (hasAny(q, ["hide panel", "panel hide", "panel chhupao"])) {
            focusNamedSatellite(q);
            app.setInspectorPanelHidden(true);
            return finish("Inspector panel", "Inspector panel collapse kar diya hai; 3D satellite screen par visible rahega.", [], true, "The inspector panel is hidden; the 3D satellite remains visible.");
        }
        if (hasAny(q, ["show panel", "panel dikhao", "panel wapas"])) {
            focusNamedSatellite(q);
            app.setInspectorPanelHidden(false);
            return finish("Inspector panel", "Inspector panel wapas dikha diya hai.", [], true, "The inspector panel is visible again.");
        }
        if (hasAny(q, ["ground track off", "hide ground track", "ground track band"])) {
            focusNamedSatellite(q);
            app.setGroundTrack(false);
            return finish("Ground Track OFF", "Satellite ground track chhupa diya hai.", [], true, "The satellite ground track is hidden.");
        }
        if (hasAny(q, ["ground track", "ground track on"]) && (isOn || !commandSubject(q) || commandSubject(q) === "track")) {
            focusNamedSatellite(q);
            app.setGroundTrack(true);
            return finish("Ground Track ON", "Satellite ground track dikha raha hoon.", [], true, "The satellite ground track is visible.");
        }
        if (hasAny(q, ["photo", "real photo"])) {
            focusNamedSatellite(q);
            app.openSatellitePhoto();
            return finish("Real spacecraft photo", "Satellite ka real photo viewer khol diya hai.", [], true, "The selected satellite's real photo viewer is open.");
        }
        if (hasAny(q, ["ground view", "live ground view", "earth view"])) {
            focusNamedSatellite(q);
            app.setViewMax(true);
            return finish("Live Ground View", "Satellite ka live ground view khol diya hai.", [], true, "The selected satellite's live ground view is open.");
        }
        if (hasAny(q, ["stations", "space stations", "station filter"])) {
            app.setCategory("ALL");
            app.setInfoFilter("STATION");
            return finish("Space Station filter", "Sirf space stations filter kar diye hain.", [], true, "Showing only space stations.");
        }
        if (hasAny(q, ["full info", "full information", "full"])) {
            app.setCategory("ALL");
            app.setInfoFilter("FULL");
            return finish("Full Info filter", "Full information wale satellites filter kar diye hain.", [], true, "Showing satellites with full information.");
        }
        if (hasAny(q, ["partial info", "partial information", "partial"])) {
            app.setCategory("ALL");
            app.setInfoFilter("PARTIAL");
            return finish("Partial Info filter", "Partial information wale satellites filter kar diye hain.", [], true, "Showing satellites with partial information.");
        }
        if (hasAny(q, ["no info", "classified"])) {
            app.setCategory("ALL");
            app.setInfoFilter("NONE");
            return finish("No Info filter", "No Info aur classified objects filter kar diye hain.", [], true, "Showing no-information and classified objects.");
        }
        if (hasAny(q, ["all", "show all", "all satellites", "sab dikhao", "sab satellites dikhao"])) {
            app.setInfoFilter("ALL");
            app.setCategory("ALL");
            const counts = app.getCounts();
            return finish("Satellite filters reset", `Saare ${counts.satellites} Earth satellites dikh rahe hain.`, [], true,
                `All ${counts.satellites} Earth satellites are visible.`);
        }
        if (hasAny(q, ["isro"])) {
            app.setCategory("ISRO");
            return finish("ISRO satellite filter", "ISRO satellites filter kar diye hain.", [], true, "Showing ISRO satellites.");
        }
        if (hasAny(q, ["solar system", "solar mode"])) {
            app.setMode("solar");
            return finish("Solar System mode", "Solar System khol diya hai. Ab planet, moon ya probe ka naam boliye.", [], true,
                "The Solar System view is open. Choose a planet, moon, or probe.");
        }
        if (hasAny(q, ["earth orbit", "earth"])) {
            if (hasAny(q, ["reset", "back", "wapas", "tracker", "mode", "orbit"])) {
                app.setMode("earth");
                return finish("Earth Orbit mode", "Earth Orbit Tracker par wapas aa gaye hain.", [], true, "Earth Orbit tracking is active.");
            }
        }
        if (hasAny(q, ["reset"])) {
            app.setMode("earth");
            app.setInfoFilter("ALL");
            app.setCategory("ALL");
            app.setOrbitMode("selected");
            app.setViewMax(false);
            return finish("ORBITA reset", "ORBITA ko default Earth Orbit view par reset kar diya hai.", [], true,
                "ORBITA is reset to the default Earth Orbit view.");
        }
        if (hasAny(q, ["pause", "pause karo", "roko", "simulation pause"])) {
            app.setMode("solar");
            app.setSpeed(0);
            return finish("Simulation paused", "Solar System simulation pause kar di hai.", [], true, "The Solar System simulation is paused.");
        }
        if (hasAny(q, ["fast", "faster", "10x", "speed badhao", "fast karo"])) {
            app.setMode("solar");
            app.setSpeed(10);
            return finish("Simulation speed 10x", "Solar System simulation 10x speed par kar di hai.", [], true,
                "The Solar System simulation is running at 10× speed.");
        }
        if (hasAny(q, ["slow", "slower"])) {
            app.setMode("solar");
            app.setSpeed(1);
            return finish("Simulation speed 1x", "Solar System simulation normal speed par kar di hai.", [], true,
                "The Solar System simulation is running at normal speed.");
        }
        if (hasAny(q, ["normal speed", "1x"])) {
            app.setMode("solar");
            app.setSpeed(1);
            return finish("Simulation speed 1x", "Solar System simulation normal speed par kar di hai.", [], true,
                "The Solar System simulation is running at normal speed.");
        }
        return false;
    }

    function focusMatchedSatellite(match) {
        const satellite = match.satellite;
        if (match.family === "spacex" || match.family === "starlink") app.setCategory("STARLINK");
        else if (match.family === "isro") app.setCategory("ISRO");
        const focused = app.focusSatellite(satellite.norad || satellite.key || satellite.name);
        if (!focused) return false;
        const telemetry = app.getSelectedTelemetry();
        return finish(
            focused.name + " par focus",
            `${focused.name} ko Earth Orbit mein focus kiya hai. Abhi yeh ${telemetry.region} ke upar ${Number(telemetry.altitude).toFixed(1)} km altitude par hai, speed ${Number(telemetry.velocity).toFixed(2)} km/s hai.`,
            [],
            true,
            `Focused on ${focused.name} in Earth Orbit. It is over ${telemetry.region} at ${Number(telemetry.altitude).toFixed(1)} km altitude, moving at ${Number(telemetry.velocity).toFixed(2)} km/s.`
        );
    }

    function focusMatchedStation(station) {
        const focused = app.focusGroundStation(station.name);
        if (!focused) return false;
        return finish(
            focused.name + " ground station",
            `${focused.name}, ${focused.agency} ki ground station, ${focused.latitude.toFixed(2)} degree latitude aur ${focused.longitude.toFixed(2)} degree longitude par hai. Globe ko station par focus kiya hai.`,
            [],
            true,
            `${focused.name} (${focused.agency}) is a ground station at ${focused.latitude.toFixed(2)}° latitude, ${focused.longitude.toFixed(2)}° longitude. The globe is focused on it.`
        );
    }

    const suggestionExamples = [
        "ISS kahan hai", "Mangal dikhao", "LEO shells", "Raipur weather",
        "Next pass", "3D clouds on", "City lights on", "Ground stations",
        "View Max", "Satellite count"
    ];

    function closestSuggestions(query) {
        const candidates = [];
        solarCandidates().forEach(item => candidates.push(item.label));
        app.getSatellites().forEach(item => candidates.push(item.name));
        app.getGroundStations().forEach(item => candidates.push(item.name));
        suggestionExamples.forEach(item => candidates.push(item));
        const subject = commandSubject(query);
        const unique = Array.from(new Set(candidates));
        return unique.map(label => ({ label, score: fuzzyScore(subject, [label]) }))
            .sort((left, right) => left.score - right.score)
            .slice(0, 3)
            .map(item => item.label);
    }

    function canHandlePart(raw) {
        const query = normalize(raw);
        if (!query) return false;
        if (/\b(?:show|display|focus|track|open|close|turn|switch|set|enable|disable|hide|start|stop|dikhao|batao|karo|kholo|chhupao|hatao|band|on|off)\b/.test(query)) return true;
        if (/\b(?:clouds?|badal|city lights|day night|raat|terminator|weather pins|pins|weather|mausam|rain|barish|baarish|pass|skywatch|overhead|view max|zoom|closeup|labels?|parts|diagram|panel|ground track|photo|ground view|orbits?|constellation|leo|meo|geo|shells|stations|full|partial|classified|no info|solar system|earth orbit|reset|pause|fast|slow|normal speed|isro|starlink)\b/.test(query)) return true;
        return Boolean(matchSolarTarget(query) || matchSatellite(query) || matchStation(query));
    }

    function splitCommands(raw) {
        const parts = String(raw || "").split(/[,;]|\b(?:and|then|aur|phir)\b|और/gi).map(part => part.trim()).filter(Boolean);
        if (parts.length < 2 || parts.length > 6 || !parts.every(canHandlePart)) return null;
        return parts;
    }

    async function executeCommandChain(parts, raw) {
        const context = { language: detectLanguage(raw), replies: [] };
        const previousBatch = batchContext;
        batchContext = context;
        try {
            for (const part of parts) {
                try {
                    await Promise.resolve(handleSingleCommand(part));
                } catch (error) {
                    const message = error instanceof Error ? error.message : String(error);
                    context.replies.push({
                        hinglish: `Command process nahi hui: ${message}`,
                        english: `That command could not be completed: ${message}`,
                        shouldSpeak: false
                    });
                }
            }
        } finally {
            batchContext = previousBatch;
        }
        currentCommand = raw;
        const localizedReplies = context.replies
            .map(item => context.language === "english" ? item.english : item.hinglish)
            .filter(Boolean);
        const reply = localizedReplies.join(" ");
        const understood = context.language === "english" ? "Multi-command complete" : "Multi-command poora hua";
        const suggestions = [];
        showResponse(understood, reply, suggestions, context.language);
        if (context.replies.some(item => item.shouldSpeak)) speak(reply, context.language);
        return { understood, reply };
    }

    function handleCommand(raw) {
        const parts = splitCommands(raw);
        if (parts) return executeCommandChain(parts, raw);
        return handleSingleCommand(raw);
    }

    function handleSingleCommand(raw) {
        currentCommand = raw;
        if (languageMode === "auto") {
            lastDetectedLanguage = detectLanguage(raw);
            updateLanguageControls();
        }
        const query = normalize(raw);
        if (!query) return false;

        const knowledge = answerKnowledge(raw, query);
        if (knowledge) return knowledge;

        const feature = handleFeatureCommand(raw, query);
        if (feature) return feature;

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
        const solarMatch = matchSolarTarget(query);
        if (solarMatch) return showSolarTarget(solarMatch.target);
        const stationMatch = matchStation(query);
        if (stationMatch) return focusMatchedStation(stationMatch);
        const satelliteMatch = matchSatellite(query);
        if (satelliteMatch) return focusMatchedSatellite(satelliteMatch);
        if (hasAny(query, ["what", "details", "details batao", "mission batao", "kya karta hai"])) {
            const telemetry = app.getSelectedTelemetry();
            if (telemetry) return finish(telemetry.name + " mission details", `${telemetry.name} mein ${telemetry.camera} payload hai. ${telemetry.details}`, [], true,
                `${telemetry.name} carries a ${telemetry.camera} payload. ${telemetry.details}`);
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
            "Command samajh nahi aayi. Shayad aap inmein se kuch kehna chahte the:",
            closestSuggestions(raw),
            true,
            "I couldn't match that command. Try one of these closest options:"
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
        const value = String(nextLanguage || "").toLowerCase();
        languageMode = value === "auto" || value === "automatic"
            ? "auto"
            : value === "hi-in" || value === "hi" || value === "hinglish"
                ? "hinglish"
                : "english";
        updateLanguageControls();
    }

    function updateLanguageControls() {
        const label = languageMode === "auto" ? "AUTO" : languageMode === "hinglish" ? "HINGLISH" : "ENGLISH";
        if (modeToggle) {
            modeToggle.textContent = label;
            modeToggle.setAttribute("aria-label", "Reply language: " + label);
            modeToggle.title = "Cycle reply language (AUTO, HINGLISH, ENGLISH)";
        }
        const recognitionLanguage = languageMode === "hinglish"
            ? "hi-IN"
            : languageMode === "english" || lastDetectedLanguage === "english"
                ? "en-IN"
                : "hi-IN";
        language = recognitionLanguage;
        if (recognition && !listening) recognition.lang = language;
        document.querySelectorAll("[data-voice-mode]").forEach(button => {
            button.classList.toggle("active", button.dataset.voiceMode === languageMode);
        });
    }

    function cycleLanguageMode() {
        const modes = ["auto", "hinglish", "english"];
        setLanguage(modes[(modes.indexOf(languageMode) + 1) % modes.length]);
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
        modeToggle = document.getElementById("voice-mode-toggle");

        micButton.addEventListener("click", startListening);
        modeToggle.addEventListener("click", cycleLanguageMode);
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
        document.querySelectorAll("[data-voice-mode]").forEach(button => {
            button.addEventListener("click", () => setLanguage(button.dataset.voiceMode));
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
        updateLanguageControls();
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
        getLanguageMode: () => languageMode,
        detectLanguage,
        setLanguage
    };
})();
