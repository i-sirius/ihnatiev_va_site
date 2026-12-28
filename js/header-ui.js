(() => {
  const preferences = window.SitePreferences;
  const siteUtils = window.SiteUtils || {};
  const isSafeUrl = siteUtils.isSafeUrl || ((value) => {
    const raw = String(value || "").trim();
    if (!raw) return false;
    const normalized = raw.replace(/[\u0000-\u001F\u007F\s]+/g, "").toLowerCase();
    const schemeMatch = normalized.match(/^([a-z][a-z0-9+.-]*):/);
    return !schemeMatch || schemeMatch[1] === "http" || schemeMatch[1] === "https";
  });
  const setSafeUrlAttribute = siteUtils.setSafeUrlAttribute || ((element, attribute, value) => {
    if (!element || !isSafeUrl(value)) return false;
    element.setAttribute(attribute, String(value).trim());
    return true;
  });

  function getSafeClassSuffix(value, fallback = "item") {
    return String(value || fallback).replace(/[^a-z0-9_-]/gi, "") || fallback;
  }

  const settingsText = {
    uk: { close: "Закрити налаштування", seasonal: "Тематичне оформлення", system: "Як у системі", settings: "Налаштування", language: "Мова", appearance: "Оформлення", light: "Світла",
      dark: "Темна", accessible: "Підвищена доступність", application: "Застосунок", version: "Версія" },
    bg: { close: "Затвори настройките", seasonal: "Тематично оформление", system: "Според системата", settings: "Настройки", language: "Език", appearance: "Оформление", light: "Светла", dark: "Тъмна", accessible: "Висок контраст", application: "Приложение", version: "Версия" },
    en: { close: "Close settings", seasonal: "Themed decorations", system: "System default", settings: "Settings", language: "Language", appearance: "Appearance", light: "Light",
      dark: "Dark", accessible: "High contrast", application: "Application", version: "Version" }
  };

  const previewText = {
    uk: { title: "Тестування оформлення", end: "Завершити тестування", auto: "Автоматично за календарем",
      none: "Без оформлення", christmas: "Різдвяне", easter: "Великоднє", state: "Державне", poppy: "Червоний мак", candle: "Свічка пам’яті" },
    bg: { title: "Тестване на оформлението", end: "Приключи тестването", auto: "Автоматично според календара",
      none: "Без украса", christmas: "Коледно", easter: "Великденско", state: "Държавно", poppy: "Червен мак", candle: "Възпоменателна свещ" },
    en: { title: "Decoration testing", end: "End testing", auto: "Automatic by calendar",
      none: "No decorations", christmas: "Christmas", easter: "Easter", state: "State holidays", poppy: "Red poppy", candle: "Memorial candle" }
  };

  function initSeasonalPreview(panel) {
    const seasonal = window.SiteSeasonal;
    if (!seasonal || !seasonal.previewOptions) {
      window.addEventListener("site-seasonal-ready", () => initSeasonalPreview(panel), { once: true });
      return;
    }

    const version = panel.querySelector("[data-settings-version]");
    const group = panel.querySelector("[data-seasonal-preview]");
    const select = group.querySelector("select");
    const end = group.querySelector("button");
    const labels = previewText[document.documentElement.lang] || previewText.uk;
    seasonal.previewOptions.forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = labels[value];
      select.appendChild(option);
    });

    function syncPreview() {
      const value = seasonal.getPreview();
      if (value === null && group.contains(document.activeElement)) version.focus();
      group.hidden = value === null;
      if (value !== null) select.value = value;
    }
    syncPreview();
    window.addEventListener("site-seasonal-preview-change", syncPreview);
    select.addEventListener("change", () => seasonal.setPreview(select.value));
    end.addEventListener("click", () => {
      version.focus();
      seasonal.setPreview(null);
    });

    let taps = 0;
    let lastTap = 0;
    version.addEventListener("click", () => {
      const now = window.performance.now();
      taps = now - lastTap <= 550 ? taps + 1 : 1;
      lastTap = now;
      if (taps !== 5) return;
      taps = 0;
      if (seasonal.getPreview() === null) seasonal.setPreview("auto");
      select.focus();
    });
  }

  const settingsIcons = {
    chevron: '<svg class="settings-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m4 6 4 4 4-4"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>',
    language: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 5h12M9 3v2m4 0c-1 5-4 8-9 10m2-7c1 3 3 5 7 7m2 6 4-10 4 10m-7-3h6"/></svg>',
    appearance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.8 15A8.8 8.8 0 0 1 9 3.2 9 9 0 1 0 20.8 15Z"/></svg>',
    seasonal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3c0 5-4 9-9 9 5 0 9 4 9 9 0-5 4-9 9-9-5 0-9-4-9-9Z"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18"/></svg>'
  };

  function systemOption(group) {
    return '<button type="button" data-' + group + '-option="system"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M12 17v3m-5 0h10"/></svg><span data-settings-text="system"></span></button>';
  }

  function initSettings({ site, onLocaleChange, applyThemeAssets }) {
    const header = document.querySelector(".site-header");
    if (!header) return;

    let panel = document.getElementById("site-settings");
    let trigger = header.querySelector(".settings-trigger");
    if (!panel) {
      const dock = document.createElement("div");
      dock.className = "settings-dock";
      dock.innerHTML = `<a class="header-search" href="search.html">
        ${settingsIcons.search}
      </a><button type="button" class="settings-trigger" aria-expanded="false" aria-controls="site-settings" aria-haspopup="dialog">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
          <path d="m9.5 3 .6-1h3.8l.6 2.4 1.7 1 2.4-.7 1.9 3.3-1.8 1.7v2.1l1.8 1.7-1.9 3.3-2.4-.7-1.7 1-.6 2.4h-3.8l-.6-2.4-1.7-1-2.4.7-1.9-3.3 1.8-1.7V9.7L3.5 8l1.9-3.3 2.4.7 1.7-1Z" transform="translate(0 1.3)"/>
          <circle cx="12" cy="12" r="3"/>
        </svg></button>`;
      const search = dock.querySelector(".header-search");
      header.insertBefore(search, header.firstChild);
      header.appendChild(dock);
      trigger = dock.querySelector(".settings-trigger");
      panel = document.createElement("section");
      panel.id = "site-settings";
      panel.hidden = true;
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-labelledby", "site-settings-title");
      panel.innerHTML = `
        <div class="settings-heading">
          <h2 id="site-settings-title" data-settings-text="settings"></h2>
          <button type="button" data-settings-close>${settingsIcons.close}</button>
        </div>
        <a class="settings-row settings-search" href="search.html">${settingsIcons.search}<span data-settings-search-label></span></a>
        <div class="settings-group">
          <details>
            <summary class="settings-row">${settingsIcons.language}<span data-settings-text="language"></span><span class="settings-value" data-settings-value="language"></span>${settingsIcons.chevron}</summary>
            <div class="settings-options">
              ${systemOption("language")}
              <button type="button" lang="uk" data-language-option="uk"><span class="language-toggle-flag is-uk" aria-hidden="true"></span>Українська</button>
              <button type="button" lang="en" data-language-option="en"><span class="language-toggle-flag is-en" aria-hidden="true"></span>English</button>
              <button type="button" lang="bg" data-language-option="bg"><span class="language-toggle-flag is-bg" aria-hidden="true"></span>Български</button>
            </div>
          </details>
          <details>
            <summary class="settings-row">${settingsIcons.appearance}<span data-settings-text="appearance"></span><span class="settings-value" data-settings-value="theme"></span>${settingsIcons.chevron}</summary>
            <div class="settings-options">
              ${systemOption("theme")}
              <button type="button" data-theme-option="light"><span aria-hidden="true" class="theme-toggle-track-icon is-sun"></span><span data-settings-text="light"></span></button>
              <button type="button" data-theme-option="dark"><span aria-hidden="true" class="theme-toggle-track-icon is-moon"></span><span data-settings-text="dark"></span></button>
              <button type="button" data-theme-option="accessible"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8Z"/><path d="M12 4a8 8 0 0 0 0 16V4Z"/></svg><span data-settings-text="accessible"></span></button>
            </div>
          </details>
          <button class="settings-row" type="button" data-seasonal-toggle hidden>${settingsIcons.seasonal}<span data-settings-text="seasonal"></span><span class="settings-switch" aria-hidden="true"></span></button>
        </div>
        <div class="settings-group">
          <div data-settings-app></div><span id="settings-update-status" data-settings-status role="status"></span>
          <small><span data-settings-text="version"></span> <button type="button" data-settings-version></button></small>
        </div>
        <a class="settings-contact" href="contact.html"></a>
        <div class="settings-group" data-seasonal-preview hidden>
          <label for="settings-seasonal-preview" data-preview-text="title"></label>
          <select id="settings-seasonal-preview"></select>
          <button class="settings-row" type="button" data-preview-text="end"></button>
        </div>`;
      document.body.appendChild(panel);
      initSeasonalPreview(panel);
      const seasonalToggle = panel.querySelector("[data-seasonal-toggle]");
      function syncSeasonalVisibility() {
        const visible = preferences.isSeasonalPeriod();
        if (!visible && document.activeElement === seasonalToggle) {
          panel.querySelector('[data-settings-value="theme"]').parentElement.focus({ preventScroll: true });
        }
        seasonalToggle.hidden = !visible;
      }
      syncSeasonalVisibility();
      window.addEventListener("site-seasonal-period-change", syncSeasonalVisibility);

      function position() {
        if (panel.hidden) return;
        const bottom = trigger.getBoundingClientRect().bottom + 6;
        panel.style.setProperty("--settings-top", Math.ceil(bottom) + "px");
      }
      function close(restoreFocus) {
        if (panel.hidden) return;
        panel.hidden = true;
        panel.querySelectorAll("details[open]").forEach((item) => { item.open = false; });
        trigger.setAttribute("aria-expanded", "false");
        if (restoreFocus) trigger.focus({ preventScroll: true });
      }
      trigger.addEventListener("click", () => {
        if (!panel.hidden) return close(true);
        syncSeasonalVisibility();
        panel.hidden = false;
        trigger.setAttribute("aria-expanded", "true");
        position();
        panel.querySelector(".settings-search").focus({ preventScroll: true });
      });
      const panelSearch = panel.querySelector(".settings-search");
      if (document.body.dataset.page === "search") {
        [search, panelSearch].forEach((link) => {
          link.setAttribute("aria-current", "page");
          link.addEventListener("click", (event) => {
            const field = document.querySelector("[data-site-search-input]");
            if (field && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
              event.preventDefault();
              close(false);
              field.focus();
            }
          });
        });
      }
      panel.querySelector("[data-settings-close]").addEventListener("click", () => close(true));
      panel.addEventListener("toggle", (event) => {
        if (event.target.tagName !== "DETAILS" || !event.target.open) return;
        panel.querySelectorAll("details[open]").forEach((item) => {
          if (item !== event.target) item.open = false;
        });
      }, true);

      function closeChoices(option) {
        const group = option.closest("details");
        group.open = false;
        group.querySelector("summary").focus({ preventScroll: true });
      }

      panel.addEventListener("click", (event) => {
        const language = event.target.closest("[data-language-option]");
        if (language) {
          preferences.setLanguage(language.dataset.languageOption);
          onLocaleChange(preferences.locale());
          syncSelection();
          closeChoices(language);
        }
        if (event.target.closest("[data-seasonal-toggle]")) {
          preferences.setSeasonal(!preferences.seasonalEnabled());
          syncSelection();
        }
        const option = event.target.closest("[data-theme-option]");
        if (option) {
          applyThemeAssets(preferences.setTheme(option.dataset.themeOption));
          syncSelection();
          closeChoices(option);
          position();
        }
      });
      function outside(event) {
        if (!panel.contains(event.target) && !trigger.contains(event.target)) close(false);
      }
      document.addEventListener("click", outside);
      document.addEventListener("focusin", outside);
      document.addEventListener("keydown", (event) => {
        if (panel.hidden) return;
        if (event.key === "Escape") {
          event.preventDefault();
          close(true);
        } else if (event.key === "Tab") {
          const controls = Array.from(panel.querySelectorAll("button:not(:disabled), select:not(:disabled), a[href], summary"))
            .filter((element) => element.getClientRects().length);
          const edge = event.shiftKey ? controls[0] : controls[controls.length - 1];
          if (document.activeElement === edge) {
            event.preventDefault();
            close(true);
          }
        }
      });
      window.addEventListener("languagechange", () => {
        if (preferences.languageMode() === "system") onLocaleChange(preferences.locale());
      });
      window.addEventListener("site-theme-change", () => applyThemeAssets(document.documentElement.dataset.theme));
      window.addEventListener("scroll", position, { passive: true });
      window.addEventListener("resize", position);
      window.addEventListener("pagehide", () => close(false));
      window.addEventListener("hashchange", () => close(false));
    }

    function syncSelection() {
      const theme = preferences.themeMode();
      panel.querySelector("[data-seasonal-toggle]").setAttribute("aria-pressed", String(preferences.seasonalEnabled()));
      panel.querySelectorAll("[data-language-option]").forEach((button) =>
        button.setAttribute("aria-pressed", String(button.dataset.languageOption === preferences.languageMode())));
      panel.querySelectorAll("[data-theme-option]").forEach((button) =>
        button.setAttribute("aria-pressed", String(button.dataset.themeOption === theme)));
      ["language", "theme"].forEach((group) => {
        const selected = panel.querySelector('[data-' + group + '-option][aria-pressed="true"]');
        const value = panel.querySelector('[data-settings-value="' + group + '"]');
        value.textContent = selected.textContent.trim();
        if (group === "language") {
          const flag = document.createElement("span");
          flag.className = "language-toggle-flag is-" + preferences.locale();
          flag.setAttribute("aria-hidden", "true");
          value.insertBefore(flag, value.firstChild);
        }
      });
    }
    applyAccessibleTheme();
    const labels = settingsText[site.currentLocale] || settingsText.uk;
    trigger.setAttribute("aria-label", labels.settings);
    trigger.title = labels.settings;
    panel.querySelector("[data-settings-close]").setAttribute("aria-label", labels.close);
    panel.querySelector("[data-settings-search-label]").textContent = site.ui.siteSearch.heading;
    const search = header.querySelector(".header-search");
    search.setAttribute("aria-label", site.menu.search);
    search.title = site.menu.search;
    panel.querySelectorAll("[data-settings-text]").forEach((element) => {
      element.textContent = labels[element.dataset.settingsText];
    });
    panel.querySelector("[data-settings-version]").textContent = site.meta.buildVersion + "." + site.meta.buildDate;
    const previewLabels = previewText[site.currentLocale] || previewText.uk;
    panel.querySelectorAll("[data-preview-text]").forEach((element) => {
      element.textContent = previewLabels[element.dataset.previewText];
    });
    panel.querySelectorAll("#settings-seasonal-preview option").forEach((option) => {
      option.textContent = previewLabels[option.value];
    });
    panel.querySelector(".settings-contact").textContent = site.menu.contact;
    syncSelection();
  }

  function applyThemeAssets({ theme = "light", themeAssets = {} } = {}) {
    const asset = theme === "dark" ? themeAssets.dark : themeAssets.light;
    const faviconAsset = theme === "dark"
      ? (themeAssets.faviconDark || asset)
      : (themeAssets.faviconLight || asset);

    document.querySelectorAll("[data-site-brand-logo]").forEach((element) => {
      element.src = asset;
    });

    let favicon = document.querySelector("[data-site-favicon]");

    if (!favicon) {
      favicon = document.createElement("link");
      favicon.rel = "icon";
      favicon.type = "image/png";
      favicon.setAttribute("data-site-favicon", "");
      document.head.appendChild(favicon);
    }

    document.querySelectorAll("[data-site-favicon]").forEach((link) => {
      const size = link.dataset.siteFavicon || "32";
      link.href = faviconAsset.replace(/-32(?=\.png$)/, "-" + size);
    });
  }

  function initHeaderBrand({ site = window.SITE || {}, themeAssets = {} } = {}) {
    const header = document.querySelector(".site-header");
    if (!header) {
      return;
    }

    let brand = header.querySelector(".site-brand-link");
    if (!brand) {
      brand = document.createElement("a");
      brand.className = "site-brand-link";
      brand.href = "index.html";
      brand.innerHTML = `
        <img
          class="site-brand-logo"
          data-site-brand-logo
          src="${themeAssets.light}"
          alt=""
        >
      `;
      if (document.body.dataset.page === "home") {
        brand.insertAdjacentHTML("beforeend", '<span class="mobile-brand-text" aria-hidden="true"><strong></strong><span></span></span>');
      }
    }

    const headerUi = (site.ui && site.ui.header) || {};
    const menu = site.menu || {};
    brand.dataset.homeLabel = headerUi.homePage || headerUi.home || menu.home || "Головна";
    const brandLabel =
      site.meta && (site.meta.homeTitle || site.meta.siteTitle)
        ? site.meta.homeTitle || site.meta.siteTitle
        : "Ігнатьєв Віталій";
    brand.setAttribute("aria-label", brandLabel);
    const mobileText = brand.querySelector(".mobile-brand-text");
    if (mobileText) {
      mobileText.firstElementChild.textContent = site.meta.siteTitle;
      mobileText.lastElementChild.textContent = site.meta.homeSubtitle;
    }
    const image = brand.querySelector("[data-site-brand-logo]");
    if (image) {
      image.alt = brandLabel;
    }
    if (!brand.parentNode) {
      header.appendChild(brand);
    }
  }

  function initHeaderSocials({
    site = window.SITE || {},
    getSocialIconMarkup = () => ""
  } = {}) {
    const header = document.querySelector(".site-header");
    const title = header && header.querySelector("h1");
    if (!header || !title) {
      return;
    }

    const defaultYoutubeHref = site.youtubeChannelId
      ? `https://www.youtube.com/channel/${site.youtubeChannelId}`
      : "";
    const socials = site.meta && Array.isArray(site.meta.headerLinks)
      ? site.meta.headerLinks
      : [];
    const activeSocials = socials
      .map((item) => ({
        ...item,
        href: item.id === "youtube" ? item.href || defaultYoutubeHref : item.href || ""
      }))
      .filter((item) => item.href && isSafeUrl(item.href));

    let socialBar = header.querySelector(".site-header-socials");

    if (!activeSocials.length) {
      if (socialBar) {
        socialBar.remove();
      }
      return;
    }

    if (!socialBar) {
      socialBar = document.createElement("div");
      socialBar.className = "site-header-socials";
      socialBar.setAttribute("role", "group");
      title.insertAdjacentElement("afterend", socialBar);
    }

    const headerUi = site.ui && site.ui.header ? site.ui.header : {};
    socialBar.setAttribute("aria-label", headerUi.socialsLabel || "Соціальні мережі");
    socialBar.textContent = "";
    activeSocials.forEach((item) => {
      const link = document.createElement("a");
      link.className = `site-header-social-link is-${getSafeClassSuffix(item.id)}`;
      setSafeUrlAttribute(link, "href", item.href);
      link.target = "_blank";
      link.rel = "noreferrer";
      link.setAttribute("aria-label", item.label || "");
      link.title = item.label || "";
      link.insertAdjacentHTML("beforeend", getSocialIconMarkup(item.id, "site-header-social-icon"));
      socialBar.appendChild(link);
    });
  }

  let requestHeaderLayout;

  function syncHomeTitleLayout() {
    if (requestHeaderLayout) requestHeaderLayout();
  }

  function measureHomeTitleLayout(header) {
    if (!header) {
      return;
    }

    const viewportWidth = Math.round(window.innerWidth || document.documentElement.clientWidth || 0);
    const isHomePage = document.body.dataset.page === "home";
    if (viewportWidth <= 1480) {
      header.classList.add("is-home-in-brand");
      header.classList.toggle("is-title-split", isHomePage);
      return;
    }

    header.classList.remove("is-home-in-brand");

    const title = header.querySelector("h1");
    const nav = header.querySelector("nav");
    const titleText = title && title.querySelector("[data-site-title]");
    const separator = title && title.querySelector(".site-title-separator");
    const subtitle = title && title.querySelector("[data-site-subtitle]");

    if (!isHomePage) {
      header.classList.remove("is-title-split");
    }

    let titleOverflows = false;

    const titleVisible = document.documentElement.getAttribute("data-theme") !== "accessible";
    if (isHomePage && titleVisible && title && titleText && subtitle) {
      header.classList.remove("is-title-split");

      const titleStyles = window.getComputedStyle(title);
      const availableWidth =
        title.clientWidth -
        Number.parseFloat(titleStyles.paddingLeft || "0") -
        Number.parseFloat(titleStyles.paddingRight || "0");

      if (availableWidth > 0) {
        const probe = document.createElement("span");
        probe.style.position = "absolute";
        probe.style.left = "-9999px";
        probe.style.top = "0";
        probe.style.visibility = "hidden";
        probe.style.whiteSpace = "nowrap";
        probe.style.fontFamily = titleStyles.fontFamily;
        probe.style.fontSize = titleStyles.fontSize;
        probe.style.fontWeight = titleStyles.fontWeight;
        probe.style.letterSpacing = titleStyles.letterSpacing;
        probe.style.lineHeight = titleStyles.lineHeight;
        probe.style.textTransform = titleStyles.textTransform;
        probe.textContent = `${titleText.textContent || ""}${separator && separator.textContent ? separator.textContent : " -"} ${subtitle.textContent || ""}`;

        document.body.appendChild(probe);
        const requiredWidth = probe.getBoundingClientRect().width;
        probe.remove();

        titleOverflows = requiredWidth > availableWidth + 1;
      }
    }

    let navOverflows = false;

    if (nav) {
      const navStyles = window.getComputedStyle(nav);
      const navAvailableWidth =
        nav.clientWidth -
        Number.parseFloat(navStyles.paddingLeft || "0") -
        Number.parseFloat(navStyles.paddingRight || "0");
      const navRequiredWidth = Array.from(nav.querySelectorAll("a"))
        .filter((link) => window.getComputedStyle(link).display !== "none")
        .reduce((total, link) => {
          const linkStyles = window.getComputedStyle(link);
          const rect = link.getBoundingClientRect();

          return (
            total +
            rect.width +
            Number.parseFloat(linkStyles.marginLeft || "0") +
            Number.parseFloat(linkStyles.marginRight || "0")
          );
        }, 0);

      navOverflows = navAvailableWidth > 0 && navRequiredWidth > navAvailableWidth + 1;
    }

    const shouldMoveHomeToBrand = titleOverflows || navOverflows;

    header.classList.toggle("is-home-in-brand", shouldMoveHomeToBrand);

    if (isHomePage) {
      header.classList.toggle("is-title-split", shouldMoveHomeToBrand || titleOverflows || navOverflows);
    }
  }

  function headerItemBox(element, origin) {
    const box = element.getBoundingClientRect();
    return { x: box.left - origin.x, y: box.top - origin.y, w: box.width, h: box.height, borderX: element.clientLeft, borderY: element.clientTop };
  }

  function interpolateHeaderBox(start, end, progress, horizontal = progress) {
    return {
      x: start.x + (end.x - start.x) * horizontal,
      y: start.y + (end.y - start.y) * progress,
      w: start.w + (end.w - start.w) * progress,
      h: start.h + (end.h - start.h) * progress
    };
  }

  function moveHeaderRow(start, end, group, progress, columns, rows) {
    const box = interpolateHeaderBox(start, end, rows, columns);
    const from = group.expanded;
    const to = group.compact;
    const startCenter = from.y + from.h / 2;
    const endCenter = to.y + to.h / 2;
    // Keep the original rows apart until their destination columns are clear.
    box.y += (endCenter - startCenter) * (progress - rows);
    box.w = start.w + (end.w - start.w) * columns;
    return box;
  }

  function positionHeaderItem(item, box, origin, layout) {
    const parent = item.parent;
    const parentBox = parent ? parent.frameBox : origin;
    const border = parent ? parent[layout] : origin;
    const style = item.element.style;
    style.setProperty("--header-item-x", `${(box.x - parentBox.x - border.borderX).toFixed(3)}px`);
    style.setProperty("--header-item-y", `${(box.y - parentBox.y - border.borderY).toFixed(3)}px`);
    style.setProperty("--header-item-width", `${box.w.toFixed(3)}px`);
    style.setProperty("--header-item-height", `${box.h.toFixed(3)}px`);
  }

  function initHeaderScrollState({
    site = window.SITE || {},
    pageType = document.body.dataset.page
  } = {}) {
    const header = document.querySelector(".site-header");
    if (!header) {
      return;
    }

    const brand = header.querySelector(".site-brand-link");

    if (brand) {
      const headerUi = site.ui && site.ui.header ? site.ui.header : {};
      const menu = site.menu || {};
      const homeActionLabel = headerUi.home || menu.home || "Головна";

      brand.href = pageType === "home" ? "#top" : "index.html";
      brand.title =
        pageType === "home"
          ? headerUi.backToTop || "Нагору сторінки"
          : homeActionLabel;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobileLayout = window.matchMedia("(max-width: 900px)");
    if (brand && pageType === "home" && !brand.dataset.scrollTopBound) {
      brand.addEventListener("click", (event) => {
        if (!("scrollBehavior" in document.documentElement.style)) {
          return;
        }

        event.preventDefault();
        window.scrollTo({ top: 0, left: 0, behavior: reducedMotion.matches ? "instant" : "smooth" });
      });
      brand.dataset.scrollTopBound = "true";
    }

    if (header.dataset.scrollStateReady === "true") {
      return;
    }

    const root = document.documentElement;
    const useStaticHeader = root.classList.contains("no-modern-effects");
    const slot = document.createElement("div");
    slot.className = "site-header-slot";
    slot.style.height = `${header.getBoundingClientRect().height}px`;
    header.parentNode.insertBefore(slot, header);
    slot.appendChild(header);
    const collapseDuration = 260;
    const expandDuration = 240;
    let frame = 0;
    let scrollPosition = Math.max(0, window.scrollY);
    let viewportWidth = window.innerWidth;
    let layoutWidth = root.getBoundingClientRect().width;
    let layoutDirty = true;
    let expandedHeight;
    let compactHeight;
    let expandedPaddingTop;
    let headerBorderHeight;
    let compactLatched = false;
    let compactLayout = false;
    let transition = null;
    let progress = 0;
    let commandedY = null;
    let upwardInputUntil = 0;
    let revealRequested = false;
    let touchPoint = null;
    let touchScrollingUp = false;
    let touchRevealPending = false;
    let touchStillSince = null;
    let lastTime = 0;
    let lastProgress = -1;
    let lastCompactLayout;
    let lastUnderlap = -1;
    let motionItems = [];
    let headerBoxes;
    let headerWidth;
    let stickyHeadings = [];
    let visibleHeight = 0;
    const socialBar = header.querySelector(".site-header-socials");
    const fadingRows = [header.querySelector("h1"), socialBar].filter(Boolean);

    function updateStickyHeadings() {
      stickyHeadings = Array.from(document.querySelectorAll(".about-details[open] > summary"));
      stickyHeadings.forEach((heading) => heading.style.setProperty("--site-header-offset", `${visibleHeight}px`));
    }

    function measureLayout() {
      // The sticky slot holds its size while we sample the two authored layouts.
      header.setAttribute("data-header-measuring", "");
      header.removeAttribute("data-header-moving");
      header.classList.remove("is-compact");
      measureHomeTitleLayout(header);

      const controls = header.querySelector(".settings-dock");
      const nav = header.querySelector("nav");
      const logo = header.querySelector(".site-brand-logo");
      const motionSelector = ".site-brand-link, .site-brand-logo, .mobile-brand-text, .header-search, .settings-dock, nav, nav a";
      motionItems = Array.from(header.querySelectorAll(motionSelector)).map((element) => ({ element }));
      const controlGroup = motionItems.find((item) => item.element === controls);
      const navGroup = motionItems.find((item) => item.element === nav);
      const brandItem = motionItems.find((item) => item.element === brand);
      const expanded = header.getBoundingClientRect();
      headerWidth = expanded.width;
      expandedHeight = expanded.height;
      headerBoxes = { expanded: headerItemBox(header, expanded) };
      const expandedStyle = window.getComputedStyle(header);
      expandedPaddingTop = parseFloat(expandedStyle.paddingTop) || 0;
      headerBorderHeight = (parseFloat(expandedStyle.borderTopWidth) || 0) +
        (parseFloat(expandedStyle.borderBottomWidth) || 0);
      motionItems.forEach((item) => {
        item.expanded = headerItemBox(item.element, expanded);
        item.navLink = nav && nav.contains(item.element) && item !== navGroup;
        if (item.navLink) item.expandedFont = parseFloat(window.getComputedStyle(item.element).fontSize);
      });

      // Sample compact geometry without putting the painted controls through
      // a temporary compact layout. The sibling inherits the same slot styles.
      const compactProbe = header.cloneNode(true);
      compactProbe.classList.add("is-compact");
      compactProbe.style.visibility = "hidden";
      compactProbe.setAttribute("aria-hidden", "true");
      compactProbe.setAttribute("inert", "");
      compactProbe.removeAttribute("id");
      compactProbe.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
      slot.appendChild(compactProbe);
      const compact = compactProbe.getBoundingClientRect();
      const compactItems = compactProbe.querySelectorAll(motionSelector);
      headerBoxes.compact = headerItemBox(compactProbe, compact);
      compactHeight = compact.height;
      motionItems.forEach((item, index) => {
        const compactItem = compactItems[index];
        item.compact = headerItemBox(compactItem, compact);
        item.controlGroup = item === controlGroup;
        item.control = controls && item.element.parentElement === controls;
        if (item.navLink) item.compactFont = parseFloat(window.getComputedStyle(compactItem).fontSize);
        item.brandText = item.element.classList.contains("mobile-brand-text");
        item.logo = item.element === logo;
        item.parent = item.control ? controlGroup : item.navLink ? navGroup : brand && brand.contains(item.element) && item !== brandItem ? brandItem : null;
      });
      compactProbe.remove();
      motionItems.forEach((item) => {
        const element = item.element;
        element.setAttribute("data-header-motion", "");
      });
      layoutDirty = false;
      lastProgress = -1;
      slot.style.height = `${expandedHeight}px`;
      updateStickyHeadings();
    }

    function renderProgress(progress) {
      if (progress === lastProgress && compactLayout === lastCompactLayout) {
        return;
      }
      // The taller wide dock needs to adopt its compact controls sooner.
      const fadeEnd = viewportWidth > 1480 && root.dataset.theme !== "accessible" ? 0.42 : 0.52;
      const socialFadeEnd = 0.36;
      const fade = Math.max(0, 1 - progress / fadeEnd);
      if (progress >= socialFadeEnd && lastProgress < socialFadeEnd && brand && socialBar && socialBar.contains(document.activeElement)) {
        brand.focus({ preventScroll: true });
      }
      lastProgress = progress;
      lastCompactLayout = compactLayout;
      visibleHeight = expandedHeight + (compactHeight - expandedHeight) * progress;
      const moving = progress > 0 && !compactLayout;
      const layout = progress >= fadeEnd ? "compact" : "expanded";
      const offset = `${visibleHeight}px`;
      const socialFade = Math.max(0, 1 - progress / socialFadeEnd);
      const opacity = fade.toFixed(3);
      const shift = `${(-8 * progress).toFixed(2)}px`;
      root.style.setProperty("--site-header-offset", offset);
      stickyHeadings.forEach((heading) => heading.style.setProperty("--site-header-offset", offset));
      fadingRows.forEach((element) => {
        element.style.setProperty("--header-title-opacity", element === socialBar ? socialFade.toFixed(3) : opacity);
        element.style.setProperty("--header-title-shift", shift);
      });
      header.classList.toggle("is-compact", layout === "compact");
      if (!moving) {
        header.removeAttribute("data-header-moving");
        header.classList.remove("is-header-content-hidden");
        return;
      }

      header.setAttribute("data-header-moving", layout);
      header.style.setProperty("--header-moving-height", offset);
      header.style.setProperty("--header-moving-padding-top", `${Math.min(expandedPaddingTop, Math.max(0, visibleHeight - headerBorderHeight))}px`);
      header.classList.toggle("is-header-content-hidden", socialFade === 0);

      const columns = Math.min(progress / fadeEnd, 1);
      const rows = Math.max((progress - fadeEnd) / (1 - fadeEnd), 0);
      motionItems.forEach((item) => {
        const style = item.element.style;
        if (item.navLink) {
          const fontSize = item.expandedFont + (item.compactFont - item.expandedFont) * columns;
          style.setProperty("--header-item-font-size", `${fontSize.toFixed(3)}px`);
        }
        if (!item.compact.w || !item.expanded.w) {
          const itemFade = Math.max(0, 1 - progress / (item.brandText ? fadeEnd : 0.2));
          const shown = item.expanded.w ? itemFade : rows;
          style.setProperty("--header-item-opacity", shown.toFixed(3));
          style.setProperty("--header-item-visibility", shown === 0 ? "hidden" : "visible");
          const native = item[layout];
          const parent = item.parent;
          item.frameBox = {
            ...native,
            y: parent ? native.y + parent.frameBox.y - parent[layout].y : native.y
          };
          positionHeaderItem(item, item.frameBox, headerBoxes[layout], layout);
          return;
        }

        style.removeProperty("--header-item-opacity");
        style.removeProperty("--header-item-visibility");
        const group = item.controlGroup ? item : item.control || item.navLink ? item.parent : null;
        const box = group
          ? moveHeaderRow(item.expanded, item.compact, group, progress, columns, rows)
          : interpolateHeaderBox(item.expanded, item.compact, progress);
        if (item.logo && mobileLayout.matches) {
          // Let the name fade before the logo crosses into its space.
          box.x = item.expanded.x + (item.compact.x - item.expanded.x) * rows;
        }
        if (item.control) {
          // Keep each control's native content at its authored size as it travels.
          const native = item[layout];
          const center = box.x + box.w / 2;
          box.y += (box.h - native.h) / 2;
          if (!mobileLayout.matches &&
              item.expanded.y + item.expanded.h <= expandedHeight + 1 &&
              item.compact.y + item.compact.h <= compactHeight + 1) {
            box.y = Math.max(0, Math.min(box.y, visibleHeight - native.h));
          }
          box.x = Math.max(0, Math.min(center - native.w / 2, headerWidth - native.w - 4));
          box.w = native.w;
          box.h = native.h;
        }
        item.frameBox = box;
        positionHeaderItem(item, box, headerBoxes[layout], layout);
      });
    }

    function releaseScroll() {
      if (transition && transition.scrollFrom !== null) {
        transition.scrollFrom = null;
        root.removeAttribute("data-header-aligning");
      }
    }

    function cancelScrollIntent() {
      upwardInputUntil = 0;
      revealRequested = false;
      touchScrollingUp = false;
      touchRevealPending = false;
      releaseScroll();
    }

    function beginTransition(nextCompact, alignScroll, initial) {
      releaseScroll();
      compactLatched = nextCompact;
      const target = nextCompact ? 1 : 0;
      // Older WebKit uses the two authored layouts without interpolated item boxes.
      if (useStaticHeader || initial || progress === target) {
        progress = target;
        transition = null;
        return;
      }

      transition = {
        from: progress,
        target,
        elapsed: 0,
        duration: Math.max(70, (nextCompact ? collapseDuration : expandDuration) * Math.abs(target - progress)),
        scrollFrom: alignScroll ? scrollPosition : null,
        scrollX: alignScroll ? window.scrollX : 0
      };
      if (alignScroll) {
        root.setAttribute("data-header-aligning", "");
      }
    }

    function advanceTransition(delta) {
      const motion = transition;
      const t = reducedMotion.matches ? 1 : Math.min(1, (motion.elapsed += delta) / motion.duration);
      const eased = t * t * (3 - 2 * t);

      if (motion.scrollFrom !== null) {
        // Native upward input may get there first. Never scroll back down to
        // recover a frame, and reserve zero for the final shared frame.
        const nextY = t === 1 ? 0 : Math.max(1, Math.round(motion.scrollFrom * (1 - eased)));
        if (nextY < scrollPosition) {
          commandedY = nextY;
          window.scrollTo(motion.scrollX, nextY);
          scrollPosition = Math.max(0, window.scrollY);
        }
      }

      progress = t === 1 ? motion.target : motion.from + (motion.target - motion.from) * eased;
      if (t === 1) {
        releaseScroll();
        transition = null;
      }
    }

    function syncHeaderState(now, initial = false) {
      frame = 0;
      const delta = Math.min(28, Math.max(0, now - lastTime));
      lastTime = now;
      const wasDirty = layoutDirty;
      if (wasDirty) {
        measureLayout();
      }

      // Begin a collapse only where there is room for the compact endpoint.
      // The smaller return threshold keeps a reversal near the entry stable.
      const heightChange = expandedHeight - compactHeight;
      const clearance = Math.max(36, heightChange);
      const startThreshold = Math.max(Math.ceil(heightChange), Math.min(mobileLayout.matches ? 92 : 132, clearance + 10));
      const returnThreshold = Math.min(clearance, startThreshold - 8);
      const y = scrollPosition;
      if (touchScrollingUp && !touchPoint) {
        // If no scrollend arrives, wait for stable frames after release.
        // Each native scroll step starts the observation again.
        if (touchStillSince === null) touchStillSince = now;
        if (now - touchStillSince >= 48) touchScrollingUp = false;
      }
      if (compactLatched && y <= returnThreshold) {
        // Anchors, focus and restoration can change the header state without
        // handing over the scroll position. Only an upward gesture can do so.
        const alignScroll = y > 0 && (revealRequested || touchRevealPending);
        touchRevealPending = alignScroll && touchScrollingUp;
        if (!touchRevealPending) beginTransition(false, alignScroll, initial);
      } else if (!touchScrollingUp) {
        touchRevealPending = false;
        if (!compactLatched && y >= startThreshold) beginTransition(true, false, initial);
      }
      revealRequested = false;

      if (transition) {
        advanceTransition(delta);
      }
      compactLayout = progress === 1;

      const underlap = Math.round(Math.min(Math.max((scrollPosition - 12) / (clearance - 12), 0), 1) * 20);
      if (underlap !== lastUnderlap) {
        header.style.setProperty("--header-underlap-progress", String(underlap / 20));
        header.classList.toggle("is-over-content", underlap > 0);
        lastUnderlap = underlap;
      }
      renderProgress(progress);
      if (wasDirty) {
        header.removeAttribute("data-header-measuring");
      }
      if (transition || (touchScrollingUp && !touchPoint)) {
        requestSync();
      }
    }

    function requestSync() {
      if (!frame) {
        frame = window.requestAnimationFrame(syncHeaderState);
      }
    }

    function requestLayout() {
      layoutDirty = true;
      requestSync();
    }

    function handleResize() {
      const width = window.innerWidth;
      const contentWidth = root.getBoundingClientRect().width;
      if (width !== viewportWidth || contentWidth !== layoutWidth) {
        viewportWidth = width;
        layoutWidth = contentWidth;
        requestLayout();
      }
    }

    function handleScroll() {
      const y = Math.max(0, window.scrollY);
      // A scroll event generated by this frame must not rearm the gesture.
      const owned = y === commandedY;
      const previousY = scrollPosition;
      scrollPosition = y;
      commandedY = null;
      if (owned || y === previousY) {
        return;
      }
      const upward = y < previousY && (touchScrollingUp || window.performance.now() <= upwardInputUntil);
      if (touchScrollingUp) touchStillSince = null;
      else if (!upward) cancelScrollIntent();
      revealRequested = upward;
      requestSync();
    }

    function handleWheel(event) {
      if (!event.isTrusted || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        return;
      }
      if (event.deltaY < 0) {
        if (touchScrollingUp) cancelScrollIntent();
        upwardInputUntil = window.performance.now() + 140;
      }
      if (event.deltaY > 0) cancelScrollIntent();
    }

    function handleTouchStart(event) {
      cancelScrollIntent();
      touchPoint = event.isTrusted && event.touches.length === 1 ? event.touches[0] : null;
    }

    function handleTouchMove(event) {
      if (!event.isTrusted) return;
      if (!touchPoint || event.touches.length !== 1) {
        touchPoint = null;
        cancelScrollIntent();
        return;
      }
      const next = event.touches[0];
      const dy = next.clientY - touchPoint.clientY;
      const dx = next.clientX - touchPoint.clientX;
      if (Math.abs(dy) >= 1 && Math.abs(dy) > Math.abs(dx)) {
        if (dy > 0) {
          touchScrollingUp = true;
          touchStillSince = null;
        } else {
          cancelScrollIntent();
        }
      }
      touchPoint = next;
    }

    function handleTouchEnd() {
      touchPoint = null;
      if (touchScrollingUp) requestSync();
    }

    function handleScrollEnd() {
      if (touchScrollingUp && !touchPoint) {
        touchScrollingUp = false;
        requestSync();
      }
    }

    requestHeaderLayout = requestLayout;
    if (window.MutationObserver) {
      const observer = new MutationObserver(requestLayout);
      observer.observe(header, { childList: true, subtree: true });
      observer.observe(root, { attributes: true, attributeFilter: ["data-theme", "lang"] });
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(requestLayout);
    }
    if (typeof reducedMotion.addEventListener === "function") {
      reducedMotion.addEventListener("change", requestSync);
    } else if (typeof reducedMotion.addListener === "function") {
      reducedMotion.addListener(requestSync);
    }
    if (typeof mobileLayout.addEventListener === "function") {
      mobileLayout.addEventListener("change", requestLayout);
    } else {
      mobileLayout.addListener(requestLayout);
    }

    header.setAttribute("data-header-enhanced", "");
    header.dataset.scrollStateReady = "true";
    syncHeaderState(window.performance.now(), true);
    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("scrollend", handleScrollEnd);
    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    window.addEventListener("touchcancel", () => {
      touchPoint = null;
      cancelScrollIntent();
    }, { passive: true });
    ["pointerdown", "mousedown", "keydown", "focusin", "click", "hashchange", "popstate", "pageshow"].forEach((type) => {
      window.addEventListener(type, cancelScrollIntent, true);
    });
    window.addEventListener("resize", handleResize, { passive: true });
    window.addEventListener("orientationchange", requestLayout, { passive: true });
    document.addEventListener("toggle", (event) => {
      if (event.target.classList && event.target.classList.contains("about-details")) {
        updateStickyHeadings();
      }
    }, true);
  }

  function applyAccessibleTheme() {
    return preferences.applyTheme();
  }

  window.SiteHeaderUi = {
    initSettings,
    applyAccessibleTheme,
    applyThemeAssets,
    initBrand: initHeaderBrand,
    initScrollState: initHeaderScrollState,
    initSocials: initHeaderSocials,
    syncHomeTitleLayout
  };
})();
