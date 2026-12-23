(() => {
  const activityLightboxState = {
    items: [],
    galleryPromise: null
  };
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

  function ensureLightbox(site = window.SITE || {}) {
    return window.SiteGalleryLightbox && window.SiteGalleryLightbox.ensure({
      site
    });
  }

  function appendGalleryPreview(button, image, columns) {
    const preview = image.preview;
    if (!preview) {
      button.classList.add("gallery-item--placeholder");
      button.textContent = image.alt || "";
      return;
    }

    const picture = document.createElement("picture");
    const source = document.createElement("source");
    const img = document.createElement("img");
    const portrait = preview.height > preview.width;
    const scale = portrait ? 0.75 * preview.width / preview.height : 1;
    const desktopWidth = Math.ceil((862 - (columns - 1) * 16) * scale / columns);
    source.type = "image/webp";
    source.sizes = `(max-width: 380px) calc((100vw - 56px) * ${scale}), ` +
      `(max-width: 520px) calc((100vw - 72px) * ${scale / 2}), ` +
      `(max-width: 900px) calc((100vw - 88px) * ${scale / 2}), ${desktopWidth}px`;
    source.srcset = preview.webp;
    img.alt = image.alt || "";
    img.width = preview.width;
    img.height = preview.height;
    img.loading = "lazy";
    img.decoding = "async";
    picture.appendChild(source);
    picture.appendChild(img);
    setSafeUrlAttribute(img, "src", preview.fallback);
    button.classList.toggle("is-portrait", portrait);
    button.appendChild(picture);
  }

  function replaceElementChildren(element, node) {
    while (element.firstChild) {
      element.removeChild(element.firstChild);
    }

    element.appendChild(node);
  }

  function renderGallery({
    selector,
    images,
    site = window.SITE || {},
    escapeHtml = (value) => String(value)
  } = {}) {
    if (!Array.isArray(images)) {
      return;
    }

    document.querySelectorAll(selector).forEach((element) => {
      const safeImages = images.filter((image) => image && isSafeUrl(image.src));
      const count = safeImages.length;
      if (!count) {
        element.style.removeProperty("--gallery-columns");
        const empty = document.createElement("p");
        empty.className = "gallery-empty";
        empty.textContent = site.ui && site.ui.gallery && site.ui.gallery.empty || "Фото тимчасово відсутні.";
        replaceElementChildren(element, empty);
        return;
      }

      const columns = Math.min(Math.max(count, 1), 5);
      element.style.setProperty("--gallery-columns", String(columns));
      const lightbox = ensureLightbox(site);
      const fragment = document.createDocumentFragment();

      safeImages.forEach((image, index) => {
        const button = document.createElement("button");
        button.className = "gallery-item";
        button.type = "button";
        button.dataset.galleryIndex = String(index);

        appendGalleryPreview(button, image, columns);

        button.addEventListener("click", () => {
          if (lightbox) {
            lightbox.showItems(safeImages, Number(button.dataset.galleryIndex || "0"));
          }
        });

        fragment.appendChild(button);
      });

      replaceElementChildren(element, fragment);
    });
  }

  function initActivityHeroLightbox({ image, site = window.SITE || {} } = {}) {
    const hero = document.querySelector("[data-activity-hero-image]");
    if (!hero || !image || !image.src) {
      return;
    }

    const lightbox = ensureLightbox(site);
    const showHero = () => {
      const heroItem = {
        src: hero.dataset.heroOriginal || image.src,
        alt: hero.alt || image.alt || ""
      };
      const galleryItems = activityLightboxState.items.filter((item) => !item || item.src !== heroItem.src);

      if (lightbox) {
        lightbox.showItems([
          heroItem,
          ...galleryItems
        ], 0);
      }
    };
    const openHero = () => {
      if (activityLightboxState.galleryPromise) {
        activityLightboxState.galleryPromise.then(showHero, showHero);
        return;
      }

      showHero();
    };

    const original = hero.dataset.heroOriginal || image.src;
    activityLightboxState.items = [
      {
        src: original,
        alt: image.alt || ""
      },
      ...activityLightboxState.items.filter((item) => !item || item.src !== original)
    ];

    hero.classList.add("is-clickable");
    hero.tabIndex = 0;
    hero.setAttribute("role", "button");
    hero.setAttribute("aria-label", site.ui && site.ui.gallery && site.ui.gallery.open || image.alt || "Відкрити фото");

    if (hero.dataset.heroLightboxBound === "true") {
      return;
    }

    hero.addEventListener("click", openHero);
    hero.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }

      event.preventDefault();
      openHero();
    });
    hero.dataset.heroLightboxBound = "true";
  }

  function initHomeAboutLightbox({
    image,
    pageType = document.body.dataset.page,
    site = window.SITE || {}
  } = {}) {
    const aboutImage = document.querySelector("[data-home-about-image]");
    if (pageType !== "home" || !aboutImage || !image || !image.src) {
      return;
    }

    const lightbox = ensureLightbox(site);
    const openImage = () => {
      if (lightbox) {
        lightbox.showItems([
          {
            src: aboutImage.currentSrc || aboutImage.src || image.src,
            alt: aboutImage.alt || image.alt || ""
          }
        ], 0);
      }
    };

    aboutImage.classList.add("is-clickable");
    aboutImage.tabIndex = 0;
    aboutImage.setAttribute("role", "button");
    aboutImage.setAttribute("aria-label", site.ui && site.ui.gallery && site.ui.gallery.open || image.alt || "Відкрити фото");

    if (aboutImage.dataset.homeLightboxBound === "true") {
      return;
    }

    aboutImage.addEventListener("click", openImage);
    aboutImage.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }

      event.preventDefault();
      openImage();
    });
    aboutImage.dataset.homeLightboxBound = "true";
  }

  function setActivityLightboxGalleryItems({
    images,
    pageType = document.body.dataset.page
  } = {}) {
    if (pageType !== "activity") {
      return;
    }

    const hero = document.querySelector("[data-activity-hero-image]");
    const heroItem = hero
      ? {
          src: hero.dataset.heroOriginal || "",
          alt: hero.alt || ""
        }
      : null;
    const galleryItems = Array.isArray(images) ? images.filter((item) => item && item.src) : [];

    activityLightboxState.items = [
      ...(heroItem && heroItem.src ? [heroItem] : []),
      ...galleryItems.filter((item) => !heroItem || item.src !== heroItem.src)
    ];
  }

  function setActivityGalleryPromise(promise) {
    activityLightboxState.galleryPromise = promise || null;
  }

  window.SiteGalleryRenderer = {
    initActivityHeroLightbox,
    initHomeAboutLightbox,
    renderGallery,
    setActivityGalleryPromise,
    setActivityLightboxGalleryItems
  };
})();
