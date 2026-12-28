(() => {
  function orthodoxEaster(year) {
    // Julian computus, followed by the century-dependent Gregorian offset.
    const moon = (19 * (year % 19) + 15) % 30;
    const weekday = (2 * (year % 4) + 4 * (year % 7) - moon + 34) % 7;
    const paschalDay = moon + weekday + 114;
    const offset = Math.floor(year / 100) - Math.floor(year / 400) - 2;
    const easter = new Date(0);
    easter.setUTCFullYear(year, Math.floor(paschalDay / 31) - 1, paschalDay % 31 + 1 + offset);
    return easter;
  }

  function themeForDate(date = new Date()) {
    const year = date.getFullYear();
    const month = date.getMonth();
    const day = date.getDate();

    // Remembrance takes precedence, including May 8 during the Easter period.
    if (month === 4 && day === 8) return "poppy";
    if (month === 10 && day >= 22 && day <= 28 && date.getDay() === 6) return "candle";
    if ((month === 11 && day >= 24) || (month === 0 && day <= 14)) return "christmas";
    if ((month === 0 && day === 22) || (month === 5 && day === 28) ||
        (month === 6 && day === 15) || (month === 7 && (day === 23 || day === 24)) ||
        (month === 9 && day === 1)) return "state";
    // Compare the local calendar dates as UTC day numbers so DST cannot shorten a day.
    const civilDay = new Date(0);
    civilDay.setUTCFullYear(year, month, day);
    const daysAfterEaster = (civilDay - orthodoxEaster(year)) / 86400000;
    return daysAfterEaster >= 0 && daysAfterEaster <= 7 ? "easter" : null;
  }

  window.SiteSeasonal = { themeForDate };

  const root = document.documentElement;
  const preferences = window.SitePreferences;
  const header = document.querySelector(".site-header");
  if (!header || !preferences) return;

  const previewKey = "site-seasonal-preview";
  const previewOptions = Object.freeze(["auto", "none", "christmas", "easter", "state", "poppy", "candle"]);
  let previewStorageAvailable = true;
  let preview = null;

  function restorePreview() {
    if (!previewStorageAvailable) return;
    try {
      const stored = sessionStorage.getItem(previewKey);
      preview = previewOptions.includes(stored) ? stored : null;
    } catch (error) {
      previewStorageAvailable = false;
    }
  }

  function setPreview(value) {
    if (value === preview || (value !== null && !previewOptions.includes(value))) return;
    preview = value;
    if (previewStorageAvailable) {
      try {
        if (value === null) sessionStorage.removeItem(previewKey);
        else sessionStorage.setItem(previewKey, value);
      } catch (error) {
        previewStorageAvailable = false;
      }
    }
    window.dispatchEvent(new Event("site-seasonal-preview-change"));
  }

  Object.assign(window.SiteSeasonal, { previewOptions, getPreview: () => preview, setPreview });
  restorePreview();
  const url = new URL(window.location.href);
  const debug = url.searchParams.getAll("debug");
  if (debug.includes("seasonal")) {
    if (preview === null) setPreview("auto");
    url.searchParams.delete("debug");
    debug.filter((value) => value !== "seasonal").forEach((value) => url.searchParams.append("debug", value));
    window.history.replaceState(window.history.state, "", url);
  }

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let snow;
  let midnight;
  let currentTheme;

  function decoration(className, parent) {
    const element = document.createElement("div");
    element.className = className;
    element.setAttribute("aria-hidden", "true");
    if (parent === document.body) parent.insertBefore(element, parent.firstChild);
    else parent.appendChild(element);
    return element;
  }

  // Keep the header node stable so its layout observer does not remeasure on date changes.
  const headerDecoration = decoration("", header);
  headerDecoration.hidden = true;
  const easterGreeting = document.createElement("div");
  easterGreeting.className = "seasonal-easter-greeting";
  easterGreeting.innerHTML = '<span lang="uk">Христос воскрес!</span><span lang="en">Christ is risen!</span><span lang="bg">Христос воскресе!</span>';
  headerDecoration.appendChild(easterGreeting);
  const memorialText = document.createElement("div");
  memorialText.className = "seasonal-memorial-text";
  const memorialLabels = {"uk":"Пам’яті жертв Голодоморів","en":"In Memory of the Victims of the Holodomors","bg":"В памет на жертвите на Голодоморите"};
  headerDecoration.appendChild(memorialText);

  function makeSnow() {
    const layer = decoration("seasonal-snow", document.body);
    for (let i = 0; i < 48; i += 1) {
      const flake = document.createElement("span");
      flake.style.setProperty("--flake-x", (i * 37 % 100) + "%");
      flake.style.setProperty("--flake-size", (1 + i * 7 % 5) + "px");
      flake.style.setProperty("--flake-duration", (18 + i * 11 % 21) + "s");
      flake.style.setProperty("--flake-delay", (-i * 13 % 39) + "s");
      flake.style.setProperty("--flake-drift", (i * 19 % 54 - 27) + "px");
      layer.appendChild(flake);
    }
    return layer;
  }

  function refresh() {
    clearTimeout(midnight);
    const now = new Date();
    const month = now.getMonth();
    const day = now.getDate();
    const calendarTheme = themeForDate(now);
    if (calendarTheme !== currentTheme) {
      currentTheme = calendarTheme;
      window.dispatchEvent(new Event("site-seasonal-period-change"));
    }
    const forced = preview !== null && preview !== "auto";
    const theme = forced ? (preview === "none" ? null : preview) : calendarTheme;
    const enabled = (forced || preferences.seasonalEnabled()) && root.dataset.theme !== "accessible" &&
      !root.classList.contains("legacy-browser");
    const showHeader = enabled && Boolean(theme);
    const showSnow = showHeader && theme === "christmas" && !motion.matches;
    const headerClass = theme === "christmas" ? "seasonal-lights" : "seasonal-mark seasonal-" + theme;

    if (showSnow && !snow && !document.hidden) snow = makeSnow();
    if (!showSnow && snow) {
      snow.remove();
      snow = null;
    }
    if (snow) snow.toggleAttribute("data-paused", document.hidden);

    headerDecoration.className = showHeader ? headerClass : "";
    if (theme === "candle") memorialText.textContent = memorialLabels[root.lang] || memorialLabels.uk;
    headerDecoration.hidden = !showHeader;

    if (!document.hidden) {
      const nextDay = new Date(now.getFullYear(), month, day + 1);
      midnight = setTimeout(refresh, nextDay - now + 50);
    }
  }

  const observer = new MutationObserver(refresh);
  observer.observe(root, { attributes: true, attributeFilter: ["data-theme", "lang"] });
  if (motion.addEventListener) motion.addEventListener("change", refresh);
  else motion.addListener(refresh);
  window.addEventListener("site-seasonal-change", refresh);
  window.addEventListener("site-seasonal-preview-change", refresh);
  window.addEventListener("pageshow", (event) => {
    const previous = preview;
    if (event.persisted) restorePreview();
    if (preview !== previous) window.dispatchEvent(new Event("site-seasonal-preview-change"));
    else refresh();
  });
  window.addEventListener("focus", refresh);
  document.addEventListener("visibilitychange", refresh);
  refresh();
  window.dispatchEvent(new Event("site-seasonal-ready"));
})();
