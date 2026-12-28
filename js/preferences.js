(function () {
  const root = document.documentElement;
  const memory = {};
  function read(key) {
    if (key in memory) return memory[key];
    try { return localStorage.getItem(key); } catch (error) { return null; }
  }
  function save(key, value) {
    memory[key] = value;
    try { localStorage.setItem(key, value); } catch (error) { /* Keep this session usable. */ }
  }

  const languages = ["uk", "en", "bg"];
  const themes = ["light", "dark", "accessible"];
  const scheme = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");
  function languageMode() {
    const saved = read("site-locale");
    return languages.includes(saved) ? saved : "system";
  }
  function themeMode() {
    const mode = read("site-theme-mode");
    if (mode === "system" || themes.includes(mode)) return mode;
    if (read("site-accessible") === "true") return "accessible";
    const old = read("site-theme");
    return themes.includes(old) ? old : "system";
  }
  function locale() {
    const mode = languageMode();
    if (mode !== "system") return mode;
    const preferred = (navigator.languages && navigator.languages[0]) || navigator.language || "";
    const language = preferred.toLowerCase().split(/[-_]/)[0];
    if (language === "ru" || language === "uk") return "uk";
    return language === "bg" ? "bg" : "en";
  }
  function applyTheme() {
    const mode = themeMode();
    const theme = mode === "system" ? (scheme && scheme.matches ? "dark" : "light") : mode;
    root.setAttribute("data-theme", theme);
    return theme;
  }
  window.SitePreferences = {
    locale, languageMode, themeMode, applyTheme,
    isSeasonalPeriod() {
      return Boolean(window.SiteSeasonal && window.SiteSeasonal.themeForDate());
    },
    seasonalEnabled: () => read("site-seasonal") !== "off",
    setSeasonal(enabled) {
      save("site-seasonal", enabled ? "on" : "off");
      window.dispatchEvent(new Event("site-seasonal-change"));
    },
    setLanguage(mode) {
      if (languages.includes(mode) || mode === "system") save("site-locale", mode);
    },
    setTheme(mode) {
      if (themes.includes(mode) || mode === "system") save("site-theme-mode", mode);
      return applyTheme();
    }
  };
  const standalone = window.matchMedia && window.matchMedia("(display-mode: standalone)");
  function syncDisplayMode() {
    root.classList.toggle("is-standalone-app", Boolean((standalone && standalone.matches) || navigator.standalone === true));
  }
  syncDisplayMode();
  if (standalone && standalone.addEventListener) standalone.addEventListener("change", syncDisplayMode);
  else if (standalone && standalone.addListener) standalone.addListener(syncDisplayMode);

  root.lang = locale();
  applyTheme();
  function systemThemeChanged() {
    if (themeMode() !== "system") return;
    applyTheme();
    window.dispatchEvent(new Event("site-theme-change"));
  }
  if (scheme && scheme.addEventListener) scheme.addEventListener("change", systemThemeChanged);
  else if (scheme && scheme.addListener) scheme.addListener(systemThemeChanged);
}());
