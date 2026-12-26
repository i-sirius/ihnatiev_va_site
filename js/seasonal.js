(() => {
  const root = document.documentElement;
  const preferences = window.SitePreferences;
  const header = document.querySelector(".site-header");
  if (!header || !preferences) return;

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let snow;
  let lights;
  let midnight;

  function decoration(className, parent) {
    const element = document.createElement("div");
    element.className = className;
    element.setAttribute("aria-hidden", "true");
    if (parent === document.body) parent.insertBefore(element, parent.firstChild);
    else parent.appendChild(element);
    return element;
  }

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
    const winter = (month === 11 && day >= 24) || (month === 0 && day <= 14);
    const newYear = (month === 11 && day >= 30) || (month === 0 && day <= 2);
    const enabled = preferences.seasonalEnabled() && root.dataset.theme !== "accessible" &&
      !root.classList.contains("legacy-browser");
    const showSnow = enabled && winter && !motion.matches;
    const showLights = enabled && newYear;

    if (showSnow && !snow && !document.hidden) snow = makeSnow();
    if (!showSnow && snow) {
      snow.remove();
      snow = null;
    }
    if (snow) snow.toggleAttribute("data-paused", document.hidden);

    if (showLights && !lights && !document.hidden) lights = decoration("seasonal-lights", header);
    if (!showLights && lights) {
      lights.remove();
      lights = null;
    }

    if (!document.hidden) {
      const nextDay = new Date(now.getFullYear(), month, day + 1);
      midnight = setTimeout(refresh, nextDay - now + 50);
    }
  }

  const observer = new MutationObserver(refresh);
  observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  if (motion.addEventListener) motion.addEventListener("change", refresh);
  else motion.addListener(refresh);
  window.addEventListener("site-seasonal-change", refresh);
  window.addEventListener("pageshow", refresh);
  document.addEventListener("visibilitychange", refresh);
  refresh();
})();
