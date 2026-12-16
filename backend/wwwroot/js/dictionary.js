// ========================================
// SmartDictionary — Frontend Logic
// Trie-powered search, suggestions & UI polish
// ========================================
(() => {
    "use strict";

    const API_BASE = "";
    const RECENT_KEY = "smartdictionary_recent_v1";
    const MAX_RECENT = 6;

    const $ = (selector, root = document) => root.querySelector(selector);

    const els = {
        navbar: $("#navbar"),
        navToggle: $("#navToggle"),
        navLinks: $("#navLinks"),
        navLinkItems: Array.from(document.querySelectorAll(".nav-link")),

        searchShell: $("#searchShell"),
        wordInput: $("#wordInput"),
        searchButton: $("#searchButton"),
        clearButton: $("#clearButton"),
        searchHint: $("#searchHint"),
        suggestionBox: $("#suggestionBox"),

        meaningBox: $("#meaningBox"),
        meaningEyebrow: $("#meaningEyebrow"),
        meaningWord: $("#meaningWord"),
        meaningText: $("#meaningText"),
        meaningMeta: $("#meaningMeta"),
        timeBadge: $("#timeBadge"),
        copyButton: $("#copyButton"),
        copyLabel: $("#copyLabel"),

        recentRow: $("#recentRow"),
        recentChips: $("#recentChips"),
        clearRecent: $("#clearRecent"),
        exampleChips: Array.from(document.querySelectorAll(".example-chip")),

        typingWord: $("#typingWord"),
        typingMeaning: $("#typingMeaning"),
    };

    const state = {
        suggestions: [],
        activeIndex: -1,
        debounceTimer: null,
        suggestSeq: 0,
        searchSeq: 0,
        copyTimer: null,
    };

    // ----------------------------------------
    // Small helpers
    // ----------------------------------------
    function formatMs(ms) {
        if (ms < 1) return `${ms.toFixed(2)} ms`;
        if (ms < 100) return `${ms.toFixed(1)} ms`;
        return `${Math.round(ms)} ms`;
    }

    function showHint(message) {
        els.searchHint.textContent = message;
        els.searchHint.hidden = false;
    }

    function hideHint() {
        els.searchHint.hidden = true;
    }

    function shakeSearch() {
        els.searchShell.classList.remove("shake");
        void els.searchShell.offsetWidth;
        els.searchShell.classList.add("shake");
    }

    function updateClearButton() {
        els.clearButton.hidden = els.wordInput.value.trim().length === 0;
    }

    function updateUrlParam(word) {
        try {
            const url = new URL(window.location.href);
            if (word) {
                url.searchParams.set("s", word);
            } else {
                url.searchParams.delete("s");
            }
            window.history.replaceState({}, "", url);
        } catch {
            /* ignore */
        }
    }

    // ----------------------------------------
    // Suggestions
    // ----------------------------------------
    function openSuggestions() {
        if (!els.suggestionBox.childElementCount) return;
        els.suggestionBox.hidden = false;
        els.wordInput.setAttribute("aria-expanded", "true");
    }

    function closeSuggestions() {
        els.suggestionBox.hidden = true;
        els.suggestionBox.innerHTML = "";
        els.wordInput.setAttribute("aria-expanded", "false");
        els.wordInput.removeAttribute("aria-activedescendant");
        state.suggestions = [];
        state.activeIndex = -1;
    }

    function createSuggestionItem(word, query, index) {
        const item = document.createElement("div");
        item.className = "suggestion-item";
        item.id = `suggestion-option-${index}`;
        item.setAttribute("role", "option");
        item.setAttribute("aria-selected", "false");

        const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        icon.setAttribute("viewBox", "0 0 24 24");
        icon.setAttribute("fill", "none");
        icon.setAttribute("stroke", "currentColor");
        icon.setAttribute("stroke-width", "2.2");
        icon.setAttribute("stroke-linecap", "round");
        icon.setAttribute("stroke-linejoin", "round");
        icon.setAttribute("aria-hidden", "true");
        const arrow = document.createElementNS("http://www.w3.org/2000/svg", "path");
        arrow.setAttribute("d", "M5 12h14");
        icon.appendChild(arrow);
        const arrowHead = document.createElementNS("http://www.w3.org/2000/svg", "path");
        arrowHead.setAttribute("d", "m13 6 6 6-6 6");
        icon.appendChild(arrowHead);

        const label = document.createElement("span");
        const lowerWord = word.toLowerCase();
        const lowerQuery = query.toLowerCase();

        if (lowerWord.startsWith(lowerQuery)) {
            const match = document.createElement("span");
            match.className = "match";
            match.textContent = word.slice(0, query.length);
            label.appendChild(match);
            label.appendChild(document.createTextNode(word.slice(query.length)));
        } else {
            label.textContent = word;
        }

        item.appendChild(icon);
        item.appendChild(label);

        item.addEventListener("mouseenter", () => setActiveSuggestion(index));
        item.addEventListener("mousedown", (event) => event.preventDefault());
        item.addEventListener("click", () => selectSuggestion(index));

        return item;
    }

    function renderSuggestions(words, query) {
        els.suggestionBox.innerHTML = "";
        state.suggestions = words;
        state.activeIndex = -1;
        els.wordInput.removeAttribute("aria-activedescendant");

        if (!words.length) {
            const empty = document.createElement("div");
            empty.className = "suggestion-empty";
            empty.textContent = `No suggestions for “${query}”`;
            els.suggestionBox.appendChild(empty);
        } else {
            words.forEach((word, index) => {
                els.suggestionBox.appendChild(createSuggestionItem(word, query, index));
            });
        }

        openSuggestions();
    }

    function setActiveSuggestion(index) {
        const items = els.suggestionBox.querySelectorAll(".suggestion-item");
        if (!items.length) return;

        const next = ((index % items.length) + items.length) % items.length;
        state.activeIndex = next;

        items.forEach((item, itemIndex) => {
            const active = itemIndex === next;
            item.classList.toggle("active", active);
            item.setAttribute("aria-selected", active ? "true" : "false");
        });

        const activeItem = items[next];
        els.wordInput.setAttribute("aria-activedescendant", activeItem.id);
        activeItem.scrollIntoView({ block: "nearest" });
    }

    function selectSuggestion(index) {
        const word = state.suggestions[index];
        if (!word) return;
        els.wordInput.value = word;
        updateClearButton();
        closeSuggestions();
        searchWord(word);
    }

    async function fetchSuggestions(query) {
        const seq = ++state.suggestSeq;

        try {
            const response = await fetch(
                `${API_BASE}/api/word/suggestion?s=${encodeURIComponent(query)}`
            );

            if (!response.ok) throw new Error(`Request failed: ${response.status}`);

            const words = await response.json();
            if (seq !== state.suggestSeq) return;
            if (els.wordInput.value.trim().toLowerCase() !== query.toLowerCase()) return;

            renderSuggestions(Array.isArray(words) ? words : [], query);
        } catch {
            if (seq !== state.suggestSeq) return;
            renderSuggestions([], query);
        }
    }

    // ----------------------------------------
    // Search & meaning
    // ----------------------------------------
    function resetCopyButton() {
        clearTimeout(state.copyTimer);
        els.copyLabel.textContent = "Copy";
        els.copyButton.classList.remove("copied");
    }

    function showMeaning(word, meaning, elapsedMs) {
        els.meaningBox.hidden = false;
        els.meaningBox.classList.remove("is-loading", "is-error");
        els.meaningBox.classList.add("is-ready");

        els.meaningEyebrow.textContent = "Bangla Meaning";
        els.meaningWord.textContent = word;
        els.meaningText.textContent = meaning;
        els.meaningMeta.hidden = false;
        els.timeBadge.textContent = `Found in ${formatMs(elapsedMs)}`;
        els.copyButton.dataset.meaning = meaning;
        resetCopyButton();
    }

    function showMeaningError(word, eyebrow, message) {
        els.meaningBox.hidden = false;
        els.meaningBox.classList.remove("is-loading", "is-ready");
        els.meaningBox.classList.add("is-error");
        els.meaningEyebrow.textContent = eyebrow;
        els.meaningWord.textContent = word;
        els.meaningText.textContent = message;
        els.meaningMeta.hidden = true;
        els.copyButton.dataset.meaning = "";
    }

    async function searchWord(rawWord) {
        const word = rawWord.trim();
        if (!word) return;

        const seq = ++state.searchSeq;
        els.wordInput.value = word;
        updateClearButton();
        hideHint();
        closeSuggestions();
        saveRecent(word);
        updateUrlParam(word);

        // Loading state
        els.meaningBox.hidden = false;
        els.meaningBox.classList.remove("is-error", "is-ready");
        els.meaningBox.classList.add("is-loading");
        els.meaningEyebrow.textContent = "Bangla Meaning";
        els.meaningWord.textContent = word;
        els.meaningText.textContent = "Loading meaning…";
        els.meaningMeta.hidden = false;
        els.timeBadge.textContent = "Measuring…";
        els.copyButton.dataset.meaning = "";

        const startedAt = performance.now();

        try {
            const response = await fetch(
                `${API_BASE}/api/word/find?s=${encodeURIComponent(word)}`
            );

            if (seq !== state.searchSeq) return;

            if (!response.ok) {
                showMeaningError(
                    word,
                    "No Match Found",
                    `“${word}” is not in the dictionary yet. Check the spelling or try another word.`
                );
                return;
            }

            let meaning = (await response.text()).trim();

            // Handle both plain-text and JSON-string responses safely
            if (meaning.startsWith('"') && meaning.endsWith('"')) {
                try {
                    const parsed = JSON.parse(meaning);
                    if (typeof parsed === "string") meaning = parsed;
                } catch {
                    /* keep original */
                }
            }

            if (seq !== state.searchSeq) return;

            const elapsed = performance.now() - startedAt;
            showMeaning(word, meaning, elapsed);
        } catch {
            if (seq !== state.searchSeq) return;
            showMeaningError(
                word,
                "Connection Error",
                "Could not reach the dictionary server. Please check your connection and try again."
            );
        }
    }

    function submitSearch() {
        const word = els.wordInput.value.trim();
        hideHint();

        if (!word) {
            showHint("Type a word first to search.");
            shakeSearch();
            els.wordInput.focus();
            return;
        }

        closeSuggestions();
        searchWord(word);
    }

    // ----------------------------------------
    // Copy to clipboard
    // ----------------------------------------
    async function copyMeaning() {
        const text = els.copyButton.dataset.meaning || "";
        if (!text) return;

        let copied = false;

        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
                copied = true;
            }
        } catch {
            copied = false;
        }

        if (!copied) {
            const textarea = document.createElement("textarea");
            textarea.value = text;
            textarea.setAttribute("readonly", "");
            textarea.style.position = "fixed";
            textarea.style.opacity = "0";
            document.body.appendChild(textarea);
            textarea.select();
            try {
                copied = document.execCommand("copy");
            } catch {
                copied = false;
            }
            textarea.remove();
        }

        if (!copied) {
            els.copyLabel.textContent = "Press Ctrl+C";
            return;
        }

        els.copyLabel.textContent = "Copied!";
        els.copyButton.classList.add("copied");
        clearTimeout(state.copyTimer);
        state.copyTimer = setTimeout(resetCopyButton, 1600);
    }

    // ----------------------------------------
    // Recent searches
    // ----------------------------------------
    function loadRecent() {
        try {
            const raw = localStorage.getItem(RECENT_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(parsed)) return [];
            return parsed
                .filter((item) => typeof item === "string" && item.trim())
                .slice(0, MAX_RECENT);
        } catch {
            return [];
        }
    }

    function saveRecent(word) {
        const key = word.toLowerCase();
        const list = loadRecent().filter((item) => item.toLowerCase() !== key);
        list.unshift(word);
        try {
            localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, MAX_RECENT)));
        } catch {
            /* storage unavailable */
        }
        renderRecent();
    }

    function createRecentChip(word) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "chip recent-chip";

        const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        icon.setAttribute("viewBox", "0 0 24 24");
        icon.setAttribute("fill", "none");
        icon.setAttribute("stroke", "currentColor");
        icon.setAttribute("stroke-width", "2");
        icon.setAttribute("stroke-linecap", "round");
        icon.setAttribute("stroke-linejoin", "round");
        icon.setAttribute("aria-hidden", "true");
        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("cx", "12");
        circle.setAttribute("cy", "12");
        circle.setAttribute("r", "9");
        icon.appendChild(circle);
        const hands = document.createElementNS("http://www.w3.org/2000/svg", "path");
        hands.setAttribute("d", "M12 7v5l3 2");
        icon.appendChild(hands);

        button.appendChild(icon);
        button.appendChild(document.createTextNode(word));

        button.addEventListener("click", () => {
            els.wordInput.value = word;
            updateClearButton();
            searchWord(word);
        });

        return button;
    }

    function renderRecent() {
        const list = loadRecent();
        els.recentChips.innerHTML = "";

        if (!list.length) {
            els.recentRow.hidden = true;
            return;
        }

        list.forEach((word) => els.recentChips.appendChild(createRecentChip(word)));
        els.recentRow.hidden = false;
    }

    // ----------------------------------------
    // Event listeners: search
    // ----------------------------------------
    els.wordInput.addEventListener("input", () => {
        const word = els.wordInput.value.trim();
        updateClearButton();
        hideHint();
        clearTimeout(state.debounceTimer);

        if (word.length < 2) {
            state.suggestSeq++;
            closeSuggestions();
            return;
        }

        state.debounceTimer = setTimeout(() => fetchSuggestions(word), 180);
    });

    els.wordInput.addEventListener("keydown", (event) => {
        const isOpen = !els.suggestionBox.hidden;
        const count = state.suggestions.length;

        if (event.key === "ArrowDown") {
            if (!isOpen || count === 0) return;
            event.preventDefault();
            setActiveSuggestion(state.activeIndex + 1);
        } else if (event.key === "ArrowUp") {
            if (!isOpen || count === 0) return;
            event.preventDefault();
            setActiveSuggestion(state.activeIndex <= 0 ? count - 1 : state.activeIndex - 1);
        } else if (event.key === "Enter") {
            event.preventDefault();
            if (isOpen && state.activeIndex >= 0 && state.suggestions[state.activeIndex]) {
                selectSuggestion(state.activeIndex);
            } else {
                submitSearch();
            }
        } else if (event.key === "Escape") {
            if (isOpen) {
                event.preventDefault();
                closeSuggestions();
            }
        }
    });

    els.searchButton.addEventListener("click", submitSearch);

    els.clearButton.addEventListener("click", () => {
        state.suggestSeq++;
        state.searchSeq++;
        clearTimeout(state.debounceTimer);
        els.wordInput.value = "";
        updateClearButton();
        hideHint();
        closeSuggestions();
        els.meaningBox.hidden = true;
        els.meaningBox.classList.remove("is-loading", "is-error", "is-ready");
        updateUrlParam("");
        els.wordInput.focus();
    });

    els.copyButton.addEventListener("click", copyMeaning);

    els.clearRecent.addEventListener("click", () => {
        try {
            localStorage.removeItem(RECENT_KEY);
        } catch {
            /* ignore */
        }
        renderRecent();
    });

    els.exampleChips.forEach((chip) => {
        chip.addEventListener("click", () => {
            const word = chip.dataset.word || chip.textContent.trim();
            els.wordInput.value = word;
            updateClearButton();
            searchWord(word);
        });
    });

    document.addEventListener("click", (event) => {
        if (!els.searchShell.contains(event.target)) {
            closeSuggestions();
        }
    });

    // Keyboard shortcuts: Ctrl/Cmd + K or "/" focuses the search box
    document.addEventListener("keydown", (event) => {
        const target = event.target;
        const isTyping =
            target instanceof HTMLElement &&
            (target.tagName === "INPUT" ||
                target.tagName === "TEXTAREA" ||
                target.isContentEditable);

        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
            event.preventDefault();
            els.wordInput.focus();
            els.wordInput.select();
            return;
        }

        if (event.key === "/" && !isTyping) {
            event.preventDefault();
            els.wordInput.focus();
            els.wordInput.select();
            return;
        }

        if (event.key === "Escape") {
            els.navLinks.classList.remove("open");
            els.navToggle.setAttribute("aria-expanded", "false");
        }
    });

    // ----------------------------------------
    // Navbar
    // ----------------------------------------
    function onScroll() {
        els.navbar.classList.toggle("is-scrolled", window.scrollY > 8);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    els.navToggle.addEventListener("click", () => {
        const isOpen = els.navLinks.classList.toggle("open");
        els.navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    els.navLinks.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
            els.navLinks.classList.remove("open");
            els.navToggle.setAttribute("aria-expanded", "false");
        });
    });

    // Scroll spy for active nav link
    const navIds = new Set(
        els.navLinkItems
            .map((link) => (link.getAttribute("href") || "").replace(/^#/, ""))
            .filter(Boolean)
    );
    const spySections = Array.from(document.querySelectorAll("main section[id]")).filter(
        (section) => navIds.has(section.id)
    );

    if ("IntersectionObserver" in window && spySections.length) {
        const spy = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const id = entry.target.id;
                    els.navLinkItems.forEach((link) => {
                        link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
                    });
                });
            },
            { rootMargin: "-42% 0px -52% 0px", threshold: 0 }
        );
        spySections.forEach((section) => spy.observe(section));
    }

    // Reveal on scroll
    const revealElements = Array.from(document.querySelectorAll(".reveal"));
    if ("IntersectionObserver" in window && revealElements.length) {
        const revealObserver = new IntersectionObserver(
            (entries, observer) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("visible");
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
        );
        revealElements.forEach((element) => revealObserver.observe(element));
    } else {
        revealElements.forEach((element) => element.classList.add("visible"));
    }

    // ----------------------------------------
    // Feature demo: typewriter search preview
    // ----------------------------------------
    function initTypingDemo() {
        if (!els.typingWord || !els.typingMeaning) return;

        const demoWords = [
            { en: "serendipity", bn: "আকস্মিক সৌভাগ্য" },
            { en: "resilient", bn: "স্থিতিস্থাপক" },
            { en: "luminous", bn: "আলোকময়" },
            { en: "ephemeral", bn: "ক্ষণস্থায়ী" },
        ];

        const reduceMotion =
            window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        if (reduceMotion) {
            els.typingWord.textContent = demoWords[0].en;
            els.typingMeaning.textContent = demoWords[0].bn;
            return;
        }

        let wordIndex = 0;
        let charIndex = demoWords[0].en.length;
        let deleting = true;

        els.typingWord.textContent = demoWords[0].en;
        els.typingMeaning.textContent = demoWords[0].bn;

        const tick = () => {
            const current = demoWords[wordIndex];

            if (deleting) {
                charIndex--;
                els.typingWord.textContent = current.en.slice(0, Math.max(charIndex, 0));

                if (charIndex <= 0) {
                    deleting = false;
                    wordIndex = (wordIndex + 1) % demoWords.length;
                    els.typingMeaning.textContent = "…";
                    charIndex = 0;
                    setTimeout(tick, 340);
                    return;
                }

                setTimeout(tick, 42);
                return;
            }

            charIndex++;
            els.typingWord.textContent = current.en.slice(0, charIndex);

            if (charIndex === current.en.length) {
                els.typingMeaning.textContent = current.bn;
                deleting = true;
                setTimeout(tick, 1900);
                return;
            }

            setTimeout(tick, 85);
        };

        setTimeout(tick, 2200);
    }

    // ----------------------------------------
    // Init
    // ----------------------------------------
    renderRecent();
    initTypingDemo();

    // Deep link support: /?s=word
    try {
        const initialWord = new URLSearchParams(window.location.search).get("s");
        if (initialWord && initialWord.trim()) {
            searchWord(initialWord.trim());
        }
    } catch {
        /* ignore */
    }
})();
