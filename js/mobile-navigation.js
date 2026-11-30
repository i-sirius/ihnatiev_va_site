(() => {
  function initMobileNavigation() {
    const menu = document.getElementById("menu");
    const nav = document.querySelector("#menu nav, .mobile-nav-host nav");
    if (!menu || !nav || document.body.dataset.mobileNavReady === "true") return;

    const host = document.createElement("div");
    host.className = "mobile-nav-host";
    document.body.appendChild(host);

    const mobileQuery = window.matchMedia("(max-width: 900px)");
    function syncNavigationPlacement() {
      const parent = mobileQuery.matches ? host : menu;
      if (nav.parentElement !== parent) parent.appendChild(nav);
    }
    syncNavigationPlacement();
    if (typeof mobileQuery.addEventListener === "function") {
      mobileQuery.addEventListener("change", syncNavigationPlacement);
    } else {
      mobileQuery.addListener(syncNavigationPlacement);
    }

    // Some mobile keyboards shrink only the visual viewport.
    function revealFocusedField() {
      const field = document.activeElement;
      if (!mobileQuery.matches || !field || !field.matches("main input, main textarea")) return;
      const viewport = window.visualViewport;
      const visibleBottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
      const bottom = Math.min(visibleBottom, nav.getBoundingClientRect().top) - 8;
      const rect = field.getBoundingClientRect();
      if (rect.bottom <= bottom) return;
      const top = Math.max(viewport ? viewport.offsetTop : 0, document.querySelector(".site-header").getBoundingClientRect().bottom) + 8;
      const distance = Math.min(rect.bottom - bottom, rect.top - top);
      if (distance > 0) window.scrollBy(0, Math.ceil(distance));
    }
    window.addEventListener("resize", revealFocusedField);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", revealFocusedField);
    document.addEventListener("focusin", revealFocusedField);
    document.body.dataset.mobileNavReady = "true";
  }

  window.SiteMobileNavigation = { init: initMobileNavigation };
})();
