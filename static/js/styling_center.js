(() => {
    const root = document.documentElement;
    const themeSelect = document.getElementById("style-theme");
    const fontScale = document.getElementById("style-font-scale");
    const fontValue = document.getElementById("style-font-value");
    const motionToggle = document.getElementById("style-motion");
    const modeButtons = document.querySelectorAll("[data-color-mode]");

    if (!themeSelect || !fontScale || !fontValue || !motionToggle) return;

    function readPreference(key, fallback) {
        try {
            return localStorage.getItem(key) ?? fallback;
        } catch {
            return fallback;
        }
    }

    function savePreference(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch {}
    }

    function applyFontScale(value, persist = true) {
        const scale = Math.min(200, Math.max(50, Number(value) || 100));
        root.dataset.fontScale = String(scale / 100);
        root.style.setProperty("--font-scale", String(scale / 100));
        fontScale.value = String(scale);
        fontValue.value = `${scale}%`;
        fontValue.textContent = `${scale}%`;
        if (persist) savePreference("font-scale", String(scale));
    }

    function applyMotion(enabled, persist = true) {
        motionToggle.checked = enabled;
        root.dataset.motion = enabled ? "on" : "off";
        if (persist) savePreference("motion-enabled", String(enabled));
    }

    function updateModeButtons(themeId) {
        const theme = window.portfolioThemes?.find((item) => item.id === themeId);
        const mode = theme?.color_schema === "dark" || themeId === "dark" ? "dark" : "light";
        modeButtons.forEach((button) => {
            button.setAttribute("aria-pressed", String(button.dataset.colorMode === mode));
        });
    }

    function setTheme(themeId) {
        if (!themeId) return;
        if (typeof window.setActiveTheme === "function") {
            window.setActiveTheme(themeId);
        } else {
            root.dataset.theme = themeId;
            savePreference("active-theme", themeId);
            document.getElementById("active-custom-theme")?.remove();
            if (themeId !== "light" && themeId !== "dark") {
                const stylesheet = document.createElement("link");
                stylesheet.rel = "stylesheet";
                stylesheet.id = "active-custom-theme";
                stylesheet.href = `/static/css/themes/${encodeURIComponent(themeId)}.css`;
                document.head.appendChild(stylesheet);
            }
        }
        updateModeButtons(themeId);
    }

    applyFontScale(readPreference("font-scale", "100"), false);
    applyMotion(readPreference("motion-enabled", "true") !== "false", false);

    fontScale.addEventListener("input", () => applyFontScale(fontScale.value));
    motionToggle.addEventListener("change", () => applyMotion(motionToggle.checked));
    themeSelect.addEventListener("change", () => setTheme(themeSelect.value));
    modeButtons.forEach((button) => {
        button.addEventListener("click", () => setTheme(button.dataset.colorMode));
    });

    fetch("/api/themes")
        .then((response) => response.ok ? response.json() : Promise.reject(new Error("Theme list unavailable")))
        .then((payload) => {
            const themes = Array.isArray(payload.themes) ? payload.themes : [];
            window.portfolioThemes = themes;
            themeSelect.replaceChildren();
            themes.forEach((theme) => {
                const option = document.createElement("option");
                option.value = theme.id;
                option.textContent = theme.name || theme.id;
                themeSelect.appendChild(option);
            });

            const selected = readPreference("active-theme", root.dataset.theme);
            if (themes.some((theme) => theme.id === selected)) {
                themeSelect.value = selected;
            } else if (themes.length) {
                themeSelect.value = themes[0].id;
            }
            updateModeButtons(themeSelect.value);
        })
        .catch(() => {
            themeSelect.value = root.dataset.theme === "dark" ? "dark" : "light";
            updateModeButtons(themeSelect.value);
        });
})();