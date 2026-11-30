(() => {
  function getDocumentFileType(href) {
    const match = String(href || "").match(/\.(pdf|docx?|djvu?)(?:$|[?#])/i);
    return match ? match[1].toUpperCase() : "";
  }

  const documentGlyphs = {
    PDF: "M5.8 17.5v-5.4h1.6a1.35 1.35 0 0 1 0 2.7H5.8 M10.6 17.5v-5.4h.9a2.05 2.05 0 0 1 2.05 2.05v1.3a2.05 2.05 0 0 1-2.05 2.05z M15.6 17.5v-5.4h2.8m-2.8 2.7h2.4",
    DOC: "M5.8 17.5v-5.4h.9a2.05 2.05 0 0 1 2.05 2.05v1.3a2.05 2.05 0 0 1-2.05 2.05z M12.1 12.1a1.45 1.45 0 0 1 1.45 1.45v2.5a1.45 1.45 0 0 1-2.9 0v-2.5a1.45 1.45 0 0 1 1.45-1.45z M18.4 12.1H17a1.45 1.45 0 0 0-1.45 1.45v2.5A1.45 1.45 0 0 0 17 17.5h1.4",
    DOCX: "M5.1 17.5v-5.4h.55q1.75 0 1.75 1.8v1.8q0 1.8-1.75 1.8z M10.2 12.1q1.15 0 1.15 1.25v2.9a1.15 1.25 0 0 1-2.3 0v-2.9q0-1.25 1.15-1.25z M15.3 12.1h-.9q-1.3 0-1.3 1.25v2.9q0 1.25 1.3 1.25h.9 M16.8 12.1l2.2 5.4m0-5.4-2.2 5.4",
    DJVU: "M5.1 17.5v-5.4h.55q1.75 0 1.75 1.8v1.8q0 1.8-1.75 1.8z M11.1 12.1v4.1q0 1.3-1.2 1.3h-.8 M12.5 12.1l1.1 5.4 1.1-5.4 M16.3 12.1v4.1a1.2 1.3 0 0 0 2.4 0v-4.1",
    FILE: "M7 13h10M7 17h8"
  };

  function getDocumentIconMarkup(type) {
    const format = String(type || "").toUpperCase();
    const glyph = format === "WORD" ? "DOC" : format === "DJV" ? "DJVU" : format;
    const path = documentGlyphs[glyph] || documentGlyphs.FILE;
    const palette = glyph === "DOCX" ? "doc" : documentGlyphs[glyph] ? glyph.toLowerCase() : "file";
    return `<svg class="document-format-icon is-${palette}" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"
        fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
      <path stroke-width="1.5" d="M4.75 2.75H14l6.5 6.5V20a1.25 1.25 0 0 1-1.25 1.25H4.75A1.25 1.25 0 0 1 3.5 20V4a1.25 1.25 0 0 1 1.25-1.25Z M14 2.75v6.5h6.5"/>
      <path stroke-width="1.2" d="${path}"/>
    </svg>`;
  }

  window.SiteDocumentIcons = {
    getTypeFromHref: getDocumentFileType,
    getMarkup: getDocumentIconMarkup
  };

  function setText(selector, value) {
    if (value == null) {
      return;
    }

    document.querySelectorAll(selector).forEach((element) => {
      element.textContent = value;
    });
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getLocalizedValue(value, fallback = "") {
    if (value == null) {
      return fallback;
    }

    if (typeof value === "string") {
      return value;
    }

    if (typeof value === "object" && !Array.isArray(value)) {
      const site = window.SITE || {};
      const locale = site.currentLocale || site.defaultLocale || "uk";
      const defaultLocale = site.defaultLocale || "uk";
      return [value[locale], value[defaultLocale], value.en].concat(Object.values(value))
        .find((item) => typeof item === "string" && item.trim()) || fallback;
    }

    return fallback;
  }

  function isSafeUrl(value) {
    const raw = String(value || "").trim();
    if (!raw) {
      return false;
    }

    const normalized = raw.replace(/[\u0000-\u001F\u007F\s]+/g, "").toLowerCase();
    const schemeMatch = normalized.match(/^([a-z][a-z0-9+.-]*):/);

    if (!schemeMatch) {
      return true;
    }

    return schemeMatch[1] === "http" || schemeMatch[1] === "https";
  }

  function setSafeUrlAttribute(element, attribute, value) {
    if (!element || !isSafeUrl(value)) {
      return false;
    }

    element.setAttribute(attribute, String(value).trim());
    return true;
  }

  function getHashTargetId() {
    const hash = window.location.hash.slice(1);
    try {
      return decodeURIComponent(hash);
    } catch (error) {
      return hash;
    }
  }

  function takeMaterialSearch() {
    if (!document.body || document.body.dataset.activityId !== "1") {
      return;
    }
    const match = /^#((?:video-[A-Za-z0-9_-]{11}|publication-\d+)(?:&preview=1)?)&search=([^&]*)$/.exec(window.location.hash);
    if (!match) {
      return;
    }
    const query = new URLSearchParams(`search=${match[2]}`).get("search");
    const target = match[1].split("&")[0];
    const state = Object.assign({}, window.history.state, { materialSearch: { target, query } });
    window.history.replaceState(state, "", `#${match[1]}`);
  }

  function getMaterialSearch(target) {
    const state = window.history.state;
    const search = state && state.materialSearch;
    return search && target === search.target && target === getHashTargetId() ? search.query : "";
  }

  function getVisibleHeaderOffset() {
    const header = document.querySelector(".site-header");
    if (header) {
      return Math.max(0, header.getBoundingClientRect().bottom);
    }
    return parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--site-header-offset")) || 0;
  }

  function scrollToMaterial(target, smooth = false) {
    const rect = target.getBoundingClientRect();
    if (rect.height <= 0 || rect.width <= 0) {
      return;
    }

    let clearance = getVisibleHeaderOffset() + 12;
    const extendedSection = target.closest(".about-details[open]");
    const summary = extendedSection && extendedSection.firstElementChild;
    if (summary && target !== extendedSection && !summary.contains(target)) {
      const summaryStyle = getComputedStyle(summary);
      if (summaryStyle.position.indexOf("sticky") !== -1) {
        const stickyTop = parseFloat(summaryStyle.top) || 0;
        clearance = Math.max(clearance, stickyTop) + summary.getBoundingClientRect().height + 12;
      }
    }

    if (Math.abs(rect.top - clearance) < 1) {
      return;
    }
    const top = Math.max(0, rect.top + window.pageYOffset - clearance);
    if ("scrollBehavior" in document.documentElement.style) {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top, left: window.pageXOffset, behavior: smooth && !reducedMotion ? "smooth" : "instant" });
    } else {
      window.scrollTo(window.pageXOffset, top);
    }
  }

  let materialNavigation;
  function getMaterialNavigation() {
    if (!materialNavigation || materialNavigation.url !== window.location.href) {
      materialNavigation = { url: window.location.href, interrupted: false, settled: false };
    }
    return materialNavigation;
  }

  function interruptMaterialNavigation(event) {
    if (event.isTrusted) {
      getMaterialNavigation().interrupted = true;
    }
  }

  window.addEventListener("wheel", interruptMaterialNavigation, { passive: true });
  window.addEventListener("touchmove", interruptMaterialNavigation, { passive: true });
  window.addEventListener("hashchange", getMaterialNavigation);
  window.addEventListener("keydown", (event) => {
    if (/^(ArrowDown|ArrowUp|PageDown|PageUp|Home|End| )$/.test(event.key) &&
        !(event.target.closest && event.target.closest("input, textarea, select, button, [contenteditable='true']"))) {
      interruptMaterialNavigation(event);
    }
  });

  function isPlainActivation(event) {
    return !event.defaultPrevented && event.button === 0 && !event.altKey &&
      !event.ctrlKey && !event.metaKey && !event.shiftKey;
  }

  function isYouTubeVideoId(value) {
    return typeof value === "string" && /^[A-Za-z0-9_-]{11}$/.test(value);
  }

  function resolveMaterialTarget(target, highlight, onPositioned) {
    const navigation = getMaterialNavigation();
    function afterLayout() {
      if (getMaterialNavigation() !== navigation || !target.isConnected || !target.getClientRects().length) {
        return;
      }
      const shouldPosition = !navigation.interrupted &&
        (!navigation.settled || (onPositioned && navigation.target !== target));
      if (shouldPosition) {
        scrollToMaterial(target);
        navigation.positioned = target;
      }
      if (navigation.target !== target && highlight) {
        highlight(target);
      }
      navigation.target = target;
      navigation.settled = true;
      if (onPositioned && navigation.positioned === target && !navigation.interrupted) {
        window.requestAnimationFrame(() => {
          if (getMaterialNavigation() !== navigation || navigation.interrupted ||
              navigation.target !== target || !target.isConnected) {
            return;
          }
          const rect = target.getBoundingClientRect();
          if (rect.height > 0 && rect.bottom > getVisibleHeaderOffset() && rect.top < window.innerHeight) {
            onPositioned(target);
          }
        });
      }
    }

    function whenReady() {
      const fontsReady = document.fonts && document.fonts.ready;
      Promise.resolve(fontsReady).then(() => {
        window.requestAnimationFrame(() => window.requestAnimationFrame(afterLayout));
      });
    }

    if (document.body.dataset.initialContentApplied === "true") {
      whenReady();
    } else {
      document.addEventListener("site:content-ready", whenReady, { once: true });
    }
  }

  takeMaterialSearch();

  window.SiteUtils = {
    modalCloseIcon: `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"
        fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
      <path d="M5 5l10 10M15 5 5 15"/>
    </svg>`,
    escapeHtml,
    getHashTargetId,
    getLocalizedValue,
    getMaterialSearch,
    getVisibleHeaderOffset,
    isPlainActivation,
    isSafeUrl,
    isYouTubeVideoId,
    resolveMaterialTarget,
    scrollToMaterial,
    setSafeUrlAttribute,
    setText,
    youtubePlayIcon: `<svg class="video-card-link-icon" width="50" height="34" viewBox="0 0 50 34"
      preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <rect width="50" height="34" rx="10" fill="#ff0033"/>
      <path d="M20.67 9l13 8-13 8Z" fill="#fff"/>
    </svg>`
  };
})();
