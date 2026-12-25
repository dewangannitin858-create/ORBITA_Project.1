(function () {
    "use strict";

    const mobileQuery = window.matchMedia("(max-width: 767px)");
    const sheet = document.getElementById("mobile-info-sheet");
    const grabber = sheet && sheet.querySelector(".sheet-grabber");
    const voiceToggle = document.getElementById("mobile-voice-toggle");
    const voicePill = document.getElementById("voice-pill");
    const solarCard = document.getElementById("solar-dossier");
    const solarContent = solarCard && solarCard.querySelector(".solar-dossier-content");
    const solarSlot = document.getElementById("mobile-solar-content");
    const controls = [
        "station-focus-bar",
        "info-legend",
        "earth-orbit-controls",
        "solar-jump-bar",
        "solar-speed"
    ].map(id => {
        const node = document.getElementById(id);
        if (!node || !node.parentNode) return null;
        const marker = document.createComment("mobile-control-placement");
        node.parentNode.insertBefore(marker, node);
        return { node, marker };
    }).filter(Boolean);

    let state = "half";
    let touchStartY = null;
    let lastTouchEnd = 0;
    let keyboardOffset = 0;
    let isMoving = false;
    let solarContentMarker = null;

    function setSheetState(nextState) {
        if (!sheet) return;
        state = nextState === "peek" || nextState === "expanded" ? nextState : "half";
        sheet.classList.toggle("mobile-sheet-peek", state === "peek");
        sheet.classList.toggle("expanded", state === "expanded");
        sheet.classList.toggle("inspector-collapsed", false);
        document.body.classList.toggle("mobile-sheet-expanded", state === "expanded");
        const expandButton = document.getElementById("sheet-expand");
        if (expandButton) expandButton.textContent = state === "expanded" ? "Collapse" : "Expand";
        syncSheetClasses();
        window.dispatchEvent(new Event("resize"));
    }

    function syncSheetClasses() {
        const open = Boolean(sheet && sheet.classList.contains("open") && mobileQuery.matches);
        const solarOpen = open && document.body.classList.contains("solar-mode");
        document.body.classList.toggle("mobile-sheet-open", open);
        document.body.classList.toggle("mobile-sheet-peek", open && state === "peek");
        document.body.classList.toggle("mobile-solar-sheet", solarOpen);
        document.body.classList.toggle("voice-sheet-open", open && !solarOpen);
        document.body.classList.toggle("voice-sheet-expanded", open && state === "expanded" && !solarOpen);
        document.body.classList.toggle("voice-sheet-collapsed", open && state === "peek" && !solarOpen);
        if (!open) document.body.classList.remove("mobile-voice-open");
    }

    function openSheet(nextState) {
        if (!sheet || !mobileQuery.matches) return;
        sheet.classList.add("open");
        setSheetState(nextState || "half");
    }

    function closeSheet() {
        if (!sheet) return;
        sheet.classList.remove("open");
        document.body.classList.remove("mobile-sheet-expanded", "mobile-voice-open");
        syncSheetClasses();
    }

    function toggleHandle() {
        if (state === "peek") setSheetState("half");
        else if (state === "half") setSheetState("peek");
        else setSheetState("half");
    }

    function stepState(direction) {
        if (direction < 0) {
            setSheetState(state === "peek" ? "half" : "expanded");
        } else {
            setSheetState(state === "expanded" ? "half" : "peek");
        }
    }

    function moveControlsToStrip() {
        const strip = document.getElementById("mobile-control-strip");
        if (!strip) return;
        controls.forEach(entry => {
            if (entry.node.parentNode !== strip) strip.appendChild(entry.node);
        });
    }

    function restoreControls() {
        controls.forEach(entry => {
            if (entry.marker.parentNode) {
                entry.marker.parentNode.insertBefore(entry.node, entry.marker);
                entry.marker.remove();
            }
        });
    }

    function moveSolarContentIntoSheet() {
        if (!solarContent || !solarSlot || !mobileQuery.matches || !document.body.classList.contains("solar-mode")) return;
        if (solarContent.parentNode !== solarSlot) {
            if (!solarContentMarker && solarContent.parentNode) {
                solarContentMarker = document.createComment("solar-dossier-content-placement");
                solarContent.parentNode.insertBefore(solarContentMarker, solarContent);
            }
            solarSlot.appendChild(solarContent);
        }
        if (solarCard && !solarCard.hidden) {
            const title = document.getElementById("solar-name").textContent;
            const bodyChanged = document.getElementById("sheet-name").textContent !== title;
            sheet.classList.add("solar-sheet");
            document.getElementById("sheet-name").textContent = title;
            syncSheetClasses();
            if (!sheet.classList.contains("open")) openSheet("half");
            else if (bodyChanged && state !== "half") setSheetState("half");
        }
    }

    function restoreSolarContent() {
        const hadSolarSheet = Boolean(sheet && sheet.classList.contains("solar-sheet"));
        if (solarContent && solarContentMarker && solarContentMarker.parentNode) {
            solarContentMarker.parentNode.insertBefore(solarContent, solarContentMarker);
            solarContentMarker.remove();
            solarContentMarker = null;
        }
        if (sheet) sheet.classList.remove("solar-sheet");
        document.body.classList.remove("mobile-solar-sheet");
        if (hadSolarSheet && (document.body.classList.contains("solar-mode") && solarCard && solarCard.hidden || !document.body.classList.contains("solar-mode"))) closeSheet();
    }

    function syncViewport() {
        if (mobileQuery.matches) {
            moveControlsToStrip();
            if (solarCard && !solarCard.hidden && document.body.classList.contains("solar-mode")) moveSolarContentIntoSheet();
        } else {
            restoreControls();
            restoreSolarContent();
            closeSheet();
        }
        syncSheetClasses();
    }

    function updateKeyboardOffset() {
        const viewport = window.visualViewport;
        keyboardOffset = viewport
            ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
            : 0;
        document.documentElement.style.setProperty("--keyboard-offset", keyboardOffset + "px");
        document.body.classList.toggle("mobile-keyboard-open", keyboardOffset > 100);
    }

    if (grabber) {
        grabber.addEventListener("click", event => {
            if (Date.now() - lastTouchEnd < 500) {
                event.preventDefault();
                return;
            }
            toggleHandle();
        });
        grabber.addEventListener("touchstart", event => {
            const touch = event.touches[0];
            if (!touch) return;
            touchStartY = touch.clientY;
            isMoving = false;
        }, { passive: true });
        grabber.addEventListener("touchmove", event => {
            if (touchStartY === null || !event.touches[0]) return;
            isMoving = true;
            event.preventDefault();
        }, { passive: false });
        grabber.addEventListener("touchend", event => {
            if (touchStartY === null) return;
            const touch = event.changedTouches[0];
            const delta = touch ? touch.clientY - touchStartY : 0;
            if (Math.abs(delta) > 24) stepState(delta < 0 ? -1 : 1);
            else if (!isMoving) toggleHandle();
            lastTouchEnd = Date.now();
            touchStartY = null;
            isMoving = false;
        }, { passive: true });
        grabber.addEventListener("touchcancel", () => {
            touchStartY = null;
            isMoving = false;
        }, { passive: true });
    }

    const expandButton = document.getElementById("sheet-expand");
    if (expandButton) {
        expandButton.addEventListener("click", event => {
            event.stopImmediatePropagation();
            setSheetState(state === "expanded" ? "half" : "expanded");
        });
    }
    if (grabber) ["pointerdown", "pointerup", "pointercancel"].forEach(type => {
        grabber.addEventListener(type, event => event.stopImmediatePropagation());
    });

    if (voiceToggle) {
        voiceToggle.addEventListener("click", () => {
            const opening = !document.body.classList.contains("mobile-voice-open");
            document.body.classList.toggle("mobile-voice-open", opening);
            if (opening) {
                const input = document.getElementById("voice-command-input");
                if (input) input.focus();
            } else if (document.activeElement && voicePill && voicePill.contains(document.activeElement)) {
                document.activeElement.blur();
            }
        });
    }

    if (voicePill) {
        voicePill.addEventListener("focusin", () => {
            if (sheet && sheet.classList.contains("open")) document.body.classList.add("mobile-voice-open");
        });
    }

    if (solarCard && solarContent) {
        const observer = new MutationObserver(() => {
            if (mobileQuery.matches && document.body.classList.contains("solar-mode") && !solarCard.hidden) {
                moveSolarContentIntoSheet();
                const solarName = document.getElementById("solar-name");
                if (solarName) document.getElementById("sheet-name").textContent = solarName.textContent;
            } else if (solarCard.hidden || !document.body.classList.contains("solar-mode")) {
                restoreSolarContent();
            }
        });
        observer.observe(solarCard, { attributes: true, attributeFilter: ["hidden"], childList: true, subtree: true, characterData: true });
    }

    document.body.addEventListener("click", event => {
        if (event.target.closest(".solar-close") && sheet && sheet.classList.contains("open")) closeSheet();
    });

    if (typeof mobileQuery.addEventListener === "function") mobileQuery.addEventListener("change", syncViewport);
    else mobileQuery.addListener(syncViewport);
    window.addEventListener("resize", syncViewport);
    if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", updateKeyboardOffset);
        window.visualViewport.addEventListener("scroll", updateKeyboardOffset);
    }
    updateKeyboardOffset();
    syncViewport();

    window.ORBITA_MOBILE = {
        open: openSheet,
        close: closeSheet,
        setState: setSheetState,
        getState: () => state,
        isOpen: () => Boolean(sheet && sheet.classList.contains("open"))
    };
})();
