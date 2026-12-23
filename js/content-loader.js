(() => {
  function fetchJson(url, options) {
    return fetch(url, options).then((response) => {
      if (!response.ok) {
        throw new Error(`Failed to load ${url}`);
      }

      return response.json();
    });
  }

  function normalizeJsonList(payload, keys = []) {
    if (Array.isArray(payload)) {
      return payload;
    }

    if (payload && typeof payload === "object") {
      const matchedKey = keys.find((key) => Array.isArray(payload[key]));
      return matchedKey ? payload[matchedKey] : [];
    }

    return [];
  }

  const activityPreviews = {};

  function activityPhotoKey(src) {
    try {
      const url = new URL(src, window.location.href);
      return url.origin === window.location.origin ? url.pathname : "";
    } catch {
      return "";
    }
  }

  function loadActivityPreviews(id) {
    if (!activityPreviews[id]) {
      activityPreviews[id] = fetchJson(`files/media/previews/activity${id}.json`, { cache: "no-cache" })
        .then((payload) => payload || {})
        .catch(() => ({}))
        .finally(() => { delete activityPreviews[id]; });
    }
    return activityPreviews[id];
  }

  function activityPreview(group, key) {
    const preview = group && group[key];
    const file = "\\/files\\/media\\/previews\\/activity[123]\\/[a-z0-9_-]+\\.";
    const fallback = new RegExp("^" + file + "(?:jpg|png)$", "i");
    const webp = new RegExp("^" + file + "webp [1-9]\\d*w$", "i");
    return preview && Number.isInteger(preview.width) && preview.width > 0 &&
      Number.isInteger(preview.height) && preview.height > 0 &&
      typeof preview.fallback === "string" && fallback.test(preview.fallback) &&
      typeof preview.webp === "string" && preview.webp.split(",").every((variant) => webp.test(variant.trim()))
      ? preview : undefined;
  }

  function loadActivityGallery({
    id,
    selector = "[data-activity-gallery]",
    renderGallery = () => {},
    setActivityLightboxGalleryItems = () => {},
    setActivityGalleryPromise = () => {}
  } = {}) {
    const galleryPromise = Promise.all([
      fetchJson(`files/media/activity${id}/photos.json`, { cache: "no-cache" }),
      loadActivityPreviews(id)
    ])
      .then(([images, previews]) => {
        const galleryImages = normalizeJsonList(images, ["images", "photos"])
          .filter((image) => image && image.src);
        const locale = document.documentElement.lang;
        const imageLabels = { uk: "Фото", en: "Photo", bg: "Снимка" };
        const localized = galleryImages.map((image, index) => ({
          ...image,
          preview: activityPreview(previews.gallery, activityPhotoKey(image.src)),
          alt: ({ bg: image.altBg, en: image.altEn }[locale]) || image.alt || image.altEn ||
            (imageLabels[locale] || imageLabels.uk) + " " + (index + 1)
        }));
        setActivityLightboxGalleryItems(localized);
        renderGallery(selector, localized);
        return localized;
      })
      .catch(() => {
        setActivityLightboxGalleryItems([]);
        renderGallery(selector, []);
        return [];
      })
      .then((availableImages) => {
        setActivityGalleryPromise(null);
        return availableImages;
      });

    setActivityGalleryPromise(galleryPromise);
  }

  function loadFileList({
    path,
    selector,
    fallbackFiles = [],
    renderDownloads = () => {}
  } = {}) {
    fetchJson(path)
      .then((files) => {
        const fileList = normalizeJsonList(files, ["files", "items"]);
        renderDownloads(selector, fileList.length ? fileList : fallbackFiles);
      })
      .catch(() => {
        renderDownloads(selector, fallbackFiles);
      });
  }

  function loadDownloadsGroups({
    path,
    indexPath = "",
    selector,
    fallbackGroups = null,
    renderDownloadsGroups = () => {}
  } = {}) {
    const searchIndexPromise = indexPath
      ? fetchJson(indexPath).catch(() => null)
      : Promise.resolve(null);

    return fetchJson(path)
      .then((groups) => {
        if (groups && typeof groups === "object" && !Array.isArray(groups)) {
          return searchIndexPromise.then((searchIndex) => {
            renderDownloadsGroups(selector, groups, searchIndex);
          });
        }

        if (fallbackGroups && typeof fallbackGroups === "object") {
          return searchIndexPromise.then((searchIndex) => {
            renderDownloadsGroups(selector, fallbackGroups, searchIndex);
          });
        }

        return null;
      })
      .catch(() => {
        if (fallbackGroups && typeof fallbackGroups === "object") {
          renderDownloadsGroups(selector, fallbackGroups, null);
        }
      });
  }

  // Locale blocks can be partial, including image captions without a new source.
  function localizedContent(payload, locale) {
    if (locale === "bg") {
      return mergeSiteLocale(mergeSiteLocale(payload.en || {}, payload.uk || {}, true), payload.bg || {}, true);
    }
    return payload[locale] || payload.uk || payload.en || {};
  }

  function normalizeHomeContent(payload, locale = "uk", fallbackHome = {}) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return fallbackHome;
    }

    const localizedHome = localizedContent(payload, locale);
    if (!localizedHome || typeof localizedHome !== "object" || Array.isArray(localizedHome)) {
      return fallbackHome;
    }

    const nextHome = {
      ...fallbackHome,
      ...localizedHome,
      aboutImage: {
        ...(fallbackHome.aboutImage || {}),
        ...(localizedHome.aboutImage || {})
      }
    };

    if (!Array.isArray(localizedHome.aboutParagraphs)) {
      nextHome.aboutParagraphs = fallbackHome.aboutParagraphs;
    }

    return nextHome;
  }

  function loadHomeContent({
    path = "files/content/home.json",
    locale = "uk",
    fallbackHome = {}
  } = {}) {
    return fetchJson(path)
      .then((payload) => normalizeHomeContent(payload, locale, fallbackHome))
      .catch(() => fallbackHome);
  }

  function normalizeActivitiesContent(payload, locale = "uk", fallbackActivities = {}) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return fallbackActivities;
    }

    const localizedActivities = localizedContent(payload, locale);
    if (
      !localizedActivities ||
      typeof localizedActivities !== "object" ||
      Array.isArray(localizedActivities)
    ) {
      return fallbackActivities;
    }

    return Object.entries(fallbackActivities).reduce((activities, [id, fallbackActivity]) => {
      const localizedActivity = localizedActivities[id] || {};
      if (!localizedActivity || typeof localizedActivity !== "object" || Array.isArray(localizedActivity)) {
        activities[id] = fallbackActivity;
        return activities;
      }

      activities[id] = {
        ...fallbackActivity,
        ...localizedActivity,
        heroImage: {
          ...(fallbackActivity.heroImage || {}),
          ...(localizedActivity.heroImage || {})
        }
      };
      return activities;
    }, {});
  }

  function loadActivitiesContent({
    path = "files/content/activities.json",
    locale = "uk",
    fallbackActivities = {}
  } = {}) {
    return fetchJson(path)
      .then((payload) => normalizeActivitiesContent(payload, locale, fallbackActivities))
      .catch(() => fallbackActivities);
  }

  function normalizePagesContent(payload, locale = "uk", fallbackSite = {}) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return {};
    }

    const localizedPages = localizedContent(payload, locale);
    if (!localizedPages || typeof localizedPages !== "object" || Array.isArray(localizedPages)) {
      return {};
    }

    const downloads = localizedPages.downloads && typeof localizedPages.downloads === "object"
      ? {
          ...(fallbackSite.downloads || {}),
          ...localizedPages.downloads
        }
      : fallbackSite.downloads;
    const localizedContact = localizedPages.contact && typeof localizedPages.contact === "object"
      ? localizedPages.contact
      : null;
    const fallbackContact = fallbackSite.contact || {};
    const contact = localizedContact
      ? {
          ...fallbackContact,
          ...localizedContact,
          socials: {
            ...(fallbackContact.socials || {}),
            ...(localizedContact.socials || {})
          },
          fields: {
            ...(fallbackContact.fields || {}),
            ...(localizedContact.fields || {})
          }
        }
      : fallbackSite.contact;

    return { downloads, contact };
  }

  function loadPagesContent({
    path = "files/content/pages.json",
    locale = "uk",
    fallbackSite = {}
  } = {}) {
    return fetchJson(path)
      .then((payload) => normalizePagesContent(payload, locale, fallbackSite))
      .catch(() => ({}));
  }

  function normalizePublicationsItems(items, fallbackItems = []) {
    const sourceItems = Array.isArray(items) ? items : fallbackItems;

    if (!Array.isArray(sourceItems)) {
      return [];
    }

    return sourceItems
      .map((item) => {
        if (typeof item === "string") {
          return { text: item };
        }

        if (!item || typeof item !== "object") {
          return null;
        }

        const text = item.text || item.item || "";
        if (!text) {
          return null;
        }

        return {
          text,
          titleBg: item.titleBg || "",
          year: item.year || "",
          type: item.type || "other",
          file: typeof item.file === "string" ? item.file : ""
        };
      })
      .filter(Boolean);
  }

  function normalizePublicationsContent(payload, locale = "uk", fallbackPublications = {}) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return fallbackPublications;
    }

    const localizedLabels = localizedContent(payload, locale);
    const items = normalizePublicationsItems(payload.items, fallbackPublications.items);

    return {
      ...fallbackPublications,
      ...localizedLabels,
      variant: "publications",
      items: items.length ? items : normalizePublicationsItems(fallbackPublications.items)
    };
  }

  function loadPublicationsContent({
    path = "files/content/publications.json",
    locale = "uk",
    fallbackPublications = {}
  } = {}) {
    return fetchJson(path)
      .then((payload) => normalizePublicationsContent(payload, locale, fallbackPublications))
      .catch(() => fallbackPublications);
  }

  function getLocalizedLabel(value, locale = "uk", fallback = "") {
    if (typeof value === "string") {
      return value || fallback;
    }

    if (value && typeof value === "object" && !Array.isArray(value)) {
      return value[locale] || value.uk || value.en || fallback;
    }

    return fallback;
  }

  function normalizeSocialLinksContent(payload, locale = "uk", fallbackLinks = []) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return fallbackLinks;
    }

    const links = normalizeJsonList(payload, ["links", "items"]);
    if (!links.length) {
      return fallbackLinks;
    }

    const fallbackById = new Map(
      (Array.isArray(fallbackLinks) ? fallbackLinks : [])
        .filter((item) => item && item.id)
        .map((item) => [item.id, item])
    );
    const normalizedLinks = links
      .map((item) => {
        if (!item || typeof item !== "object" || Array.isArray(item) || !item.id) {
          return null;
        }

        if (item.enabled === false) {
          return null;
        }

        const fallback = fallbackById.get(item.id) || {};
        return {
          id: item.id,
          label: getLocalizedLabel(item.label, locale, fallback.label || item.id),
          href: typeof item.href === "string" ? item.href : fallback.href || ""
        };
      })
      .filter(Boolean);

    return normalizedLinks;
  }

  function loadSocialLinksContent({
    path = "files/content/social-links.json",
    locale = "uk",
    fallbackLinks = []
  } = {}) {
    return fetchJson(path)
      .then((payload) => normalizeSocialLinksContent(payload, locale, fallbackLinks))
      .catch(() => fallbackLinks);
  }

  window.SiteContentLoader = {
    fetchJson,
    activityPhotoKey,
    activityPreview,
    loadActivityPreviews,
    loadActivitiesContent,
    loadActivityGallery,
    loadDownloadsGroups,
    loadFileList,
    loadHomeContent,
    loadPagesContent,
    loadPublicationsContent,
    loadSocialLinksContent,
    normalizeJsonList
  };
})();
