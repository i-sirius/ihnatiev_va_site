(() => {
  const siteUtils = window.SiteUtils;
  const youtubeFeedTimeoutMs = 6000;
  const snapshotTimeoutMs = 2000;
  const snapshotMaxAge = 6 * 60 * 60 * 1000;
  const searchPreviewSuffix = "&preview=1";

  function openSearchPreview(id, href, search = "") {
    const url = new URL(href, window.location.href);
    if (!siteUtils.isYouTubeVideoId(id) || url.origin !== window.location.origin ||
        !/\/activity1\.html$/.test(url.pathname) || url.hash !== `#video-${id}`) {
      return false;
    }
    // Keep the fragment out of the request so the service worker uses the existing page cache.
    url.hash += searchPreviewSuffix;
    if (search && typeof siteUtils.getMaterialSearch === "function") {
      url.hash += `&search=${encodeURIComponent(search)}`;
    }
    window.location.assign(url.href);
    return true;
  }

  function consumeSearchPreview() {
    const hash = window.location.hash;
    if (document.body.dataset.activityId !== "1" || !hash.endsWith(searchPreviewSuffix)) {
      return "";
    }
    const target = hash.slice(0, -searchPreviewSuffix.length);
    const id = target.slice(7);
    if (!target.startsWith("#video-") || !siteUtils.isYouTubeVideoId(id)) {
      return "";
    }
    // Normalize the same history entry before positioning the card.
    window.history.replaceState(window.history.state, "", target);
    const navigation = window.performance.getEntriesByType("navigation")[0];
    const restored = navigation ? navigation.type !== "navigate" :
      window.performance.navigation && window.performance.navigation.type !== 0;
    return restored ? "" : id;
  }

  let searchVideoPreview = consumeSearchPreview();

  var VIDEO_SUPPORT_DOCS = {
    "_W5SGM5gTQk": {
      url: "/files/video-docs/activity1/personhood-without-christ.pdf",
      label: "Матеріали",
      labelEn: "Materials",
      type: "pdf"
    },
    /*
    "YOUTUBE_VIDEO_ID": {
      url: "/files/video-docs/activity1/rashism-yak-forma-etnofiletizmu.pdf",
      label: "Матеріали",
      labelEn: "Materials",
      type: "pdf"
    }
    */
    "bL44iPuxY84": {
      url: "/files/video-docs/activity1/hesychasm-and-frequent-communion.pdf",
      label: "Матеріали",
      labelEn: "Materials",
      type: "pdf"
    },
    "Q8KNXpftoJE": {
      url: "/files/video-docs/activity1/corporeality-and-synergy.pdf",
      label: "Матеріали",
      labelEn: "Materials",
      type: "pdf"
    },
    "9UyBUqF-GWY": {
      url: "/files/video-docs/activity1/rashism-yak-forma-etnofiletizmu.pdf",
      label: "Матеріали",
      labelEn: "Materials",
      type: "pdf"
    },
    "cfcq_70pfKI": {
      url: "/files/video-docs/activity1/theological-enology.pdf",
      label: "Матеріали",
      labelEn: "Materials",
      type: "pdf"
    }
  };
  let youtubeFeedRequest = 0;

  function formatVideoViews(value, viewsLabel, locale = "uk") {
    if (value === null || value === undefined || value === "") {
      return "";
    }
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue) || numericValue < 0) {
      return "";
    }

    let label = viewsLabel;
    if (locale === "uk") {
      const lastDigit = numericValue % 10;
      const lastTwoDigits = numericValue % 100;
      if (lastDigit === 1 && lastTwoDigits !== 11) {
        label = "перегляд";
      } else if (lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14)) {
        label = "перегляди";
      }
    } else if (locale === "bg" && numericValue === 1) {
      label = "гледане";
    } else if (locale === "en" && numericValue === 1) {
      label = "view";
    }

    try {
      return `${new Intl.NumberFormat(locale).format(numericValue)} ${label}`;
    } catch {
      return `${numericValue} ${label}`;
    }
  }

  function fetchWithTimeout(url, responseParser, timeoutMs = youtubeFeedTimeoutMs, fetchOptions = {}) {
    let controller = null;
    let timeoutId = null;
    const timeoutPromise = new Promise((resolve, reject) => {
      timeoutId = window.setTimeout(() => {
        if (controller) {
          controller.abort();
        }
        reject(new Error(`Request timed out for ${url}`));
      }, timeoutMs);
    });

    if (window.AbortController) {
      controller = new AbortController();
      fetchOptions.signal = controller.signal;
    }

    const requestPromise = fetch(url, fetchOptions)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Request failed for ${url}`);
        }

        return responseParser(response);
      });

    return Promise.race([requestPromise, timeoutPromise]).then(
      (result) => {
        window.clearTimeout(timeoutId);
        return result;
      },
      (error) => {
        window.clearTimeout(timeoutId);
        throw error;
      }
    );
  }

  function fetchYoutubeFeedXml(channelId, parseFeed, options = {}) {
    const retryToken = options.retryToken ? String(options.retryToken) : "";
    const cacheBuster = retryToken ? `retry=${encodeURIComponent(retryToken)}` : `t=${Date.now()}`;
    const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}&${cacheBuster}`;
    const getUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(rssUrl)}`;
    const rawUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(rssUrl)}`;
    const parse = (xml) => {
      const videos = parseFeed(xml);
      if (!videos.length) throw new Error("Empty YouTube feed");
      return { videos };
    };
    const attempts = [
      () =>
        fetchWithTimeout(getUrl, (response) => response.json()).then((payload) => {
          if (payload && typeof payload.contents === "string" && payload.contents.trim()) {
            return parse(payload.contents);
          }

          throw new Error("Empty AllOrigins get payload");
        }),
      () => fetchWithTimeout(rawUrl, (response) => response.text().then(parse))
    ];

    let chain = Promise.reject(new Error("Initial YouTube feed attempt"));
    attempts.forEach((attempt) => {
      chain = chain.catch(() => attempt());
    });

    return chain;
  }

  function isLocalSnapshotPilot() {
    const { hostname, search } = window.location;
    return ["localhost", "127.0.0.1", "[::1]"].includes(hostname) &&
      new URLSearchParams(search).get("youtubeSnapshot") === "1";
  }

  function fetchYoutubeSnapshot(url, channelId, previousFetch) {
    return fetchWithTimeout(url, (response) => response.json(), snapshotTimeoutMs)
      .then((snapshot) => {
        const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
        const validDate = (date, limit) => {
          if (typeof date !== "string" || !iso.test(date)) return false;
          const time = Date.parse(date);
          return Number.isFinite(time) && time <= limit && new Date(time).toISOString() === date.replace("Z", ".000Z");
        };
        if (!snapshot || snapshot.schema !== 1 || snapshot.channelId !== channelId ||
            !validDate(snapshot.fetchedAt, Date.now() + 300000) ||
            !Array.isArray(snapshot.items) || !snapshot.items.length || snapshot.items.length > 50) {
          throw new Error("Invalid YouTube snapshot");
        }
        const fetchedAt = Date.parse(snapshot.fetchedAt);
        if (fetchedAt < previousFetch || Date.now() - fetchedAt > snapshotMaxAge) {
          throw new Error("Stale YouTube snapshot");
        }
        const ids = new Set();
        const limit = fetchedAt + 300000;
        const videos = snapshot.items.map((item) => {
          if (!item || typeof item.id !== "string" || !siteUtils.isYouTubeVideoId(item.id) || ids.has(item.id) ||
              typeof item.title !== "string" || !item.title.trim() || item.title.length > 500 ||
              !validDate(item.publishedAt, limit) || !validDate(item.updatedAt, limit) || item.updatedAt < item.publishedAt ||
              (item.views !== undefined && (!Number.isSafeInteger(item.views) || item.views < 0))) {
            throw new Error("Invalid YouTube snapshot entry");
          }
          ids.add(item.id);
          return {
            videoId: item.id,
            publishedAt: item.publishedAt,
            rssUpdatedAt: item.updatedAt,
            title: { uk: item.title, en: item.title },
            thumbnail: `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`,
            url: `https://www.youtube.com/watch?v=${item.id}`,
            viewCount: item.views === undefined ? null : item.views,
            viewCountUpdatedAt: snapshot.fetchedAt
          };
        });
        return { videos, fetchedAt };
      });
  }

  function fetchLocalVideoIndex() {
    return fetchWithTimeout("files/content/video-index.json", async (response) => ({
      payload: await response.json(),
      modifiedAt: Date.parse(response.headers && response.headers.get("last-modified")) || 0
    }), 3000, { cache: "no-cache" })
      .then(({ payload, modifiedAt }) => {
        if (!payload || !Array.isArray(payload.items)) {
          throw new Error("Invalid video catalogue");
        }
        const items = payload.items.filter(Boolean);
        const isExcluded = (item) => item.enabled === false || item.hidden === true || item.draft === true;
        const getId = (item) => item.videoId || item.id || getYoutubeVideoId(item);
        const excludedIds = items.filter(isExcluded).map(getId).filter(siteUtils.isYouTubeVideoId);
        const videos = items
          .filter((item) => !isExcluded(item))
          .map((item) => {
            const videoId = getId(item);

            if (!siteUtils.isYouTubeVideoId(videoId)) {
              return null;
            }

            return {
              videoId,
              publishedAt: Number.isFinite(Date.parse(item.publishedAt)) ? item.publishedAt : item.date,
              title: {
                bg: item.titleBg || item.title || item.titleEn || "Видео в YouTube",
                uk: item.title || item.titleEn || "YouTube video",
                en: item.titleEn || item.title || "YouTube video"
              },
              thumbnail: `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`,
              url: item.url || `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
              supportDocuments: Array.isArray(item.supportDocuments)
                ? item.supportDocuments.filter((doc) => doc && doc.enabled !== false && doc.url)
                : undefined,
              viewCount: item.viewCount == null ? null : item.viewCount,
              viewCountUpdatedAt: item.viewCountUpdatedAt || ""
            };
          })
          .filter(Boolean);
        return { videos, excludedIds, modifiedAt };
      });
  }

  function getYoutubeVideoId(video) {
    const url = video && video.url ? String(video.url) : "";

    if (video && video.videoId) {
      return String(video.videoId);
    }

    const watchMatch = url.match(/[?&]v=([^&#]+)/);
    if (watchMatch && watchMatch[1]) {
      return watchMatch[1];
    }

    const shortMatch = url.match(/youtu\.be\/([^?&#]+)/);
    if (shortMatch && shortMatch[1]) {
      return shortMatch[1];
    }

    return "";
  }

  function createYoutubeFeed({
    site = window.SITE || {},
    selector = "[data-activity-videos]",
    getLocalizedValue = (value, fallback = "") => value || fallback,
    escapeHtml = (value) => String(value)
  } = {}) {
    let lastRenderedVideos = [];
    let latestMergedVideos = [];
    const renderedMarkup = new WeakMap();
    const cardMarkup = new WeakMap();
    let catalogueVideos = [];
    let excludedVideoIds = new Set();
    let catalogueVideoIds = [];
    let deferredVideos = null;
    let loading = false;
    let waitingForCatalogue = false;
    let renderedArchiveId = "";

    function getVideoUi() {
      return site.ui && site.ui.video ? site.ui.video : {};
    }

    function getVideoLocale() {
      return site.currentLocale || "uk";
    }

    function getVideoErrorText() {
      if (getVideoLocale() === "bg") return "Видеоклиповете не можаха да се заредят. Показани са резервни връзки.";
      return getVideoLocale() === "en"
        ? "Could not load the latest videos. Fallback links are shown."
        : "Не вдалося завантажити актуальні відео. Показано резервні посилання.";
    }

    function getRetryText() {
      if (getVideoLocale() === "bg") return "Опитай отново";
      return getVideoLocale() === "en" ? "Try again" : "Спробувати ще раз";
    }

    function getWatchAriaLabel(title) {
      if (getVideoLocale() === "bg") return `Гледай видеото: ${title}`;
      return getVideoLocale() === "en" ? `Watch video: ${title}` : `Дивитись відео: ${title}`;
    }

    function getSupportDocsForVideo(video) {
      const videoId = getYoutubeVideoId(video);
      const attachedDocs = Array.isArray(video.supportDocuments)
        ? video.supportDocuments.filter((doc) => doc && doc.enabled !== false && siteUtils.isSafeUrl(doc.url))
        : [];
      const fallbackDoc = videoId ? VIDEO_SUPPORT_DOCS[videoId] : null;

      return Array.isArray(video.supportDocuments) ? attachedDocs : fallbackDoc ? [fallbackDoc] : [];
    }

    function getSupportDocLabel(doc) {
      if (getVideoLocale() === "bg") return getLocalizedValue(doc.titleBg || doc.labelBg || doc.title || doc.label || doc.titleEn || doc.labelEn, "Материали");
      const fallbackLabel = getVideoLocale() === "en" ? "Materials" : "Матеріали";

      if (getVideoLocale() === "en") {
        return getLocalizedValue(doc.titleEn || doc.labelEn || doc.title || doc.label, fallbackLabel);
      }

      return getLocalizedValue(doc.title || doc.label, fallbackLabel);
    }

    function getFallbackVideos(channelId) {
      if (Array.isArray(site.youtubeFallbackVideos) && site.youtubeFallbackVideos.length) {
        return site.youtubeFallbackVideos;
      }

      return [
        {
          title: getVideoUi().playlist || "Плейлист каналу",
          url: "https://youtube.com/playlist?list=PLJiTnA91mVyQTsyn7L64mxggDWd4H63gH&si=PLaUlRCYsZ0n6Mfo"
        },
        {
          title: getVideoUi().openChannel || "Відкрити канал",
          url: channelId ? `https://www.youtube.com/channel/${channelId}` : "https://www.youtube.com"
        }
      ];
    }

    function markTargetVideoCard(target, keep = false) {
      if (!target) {
        return;
      }

      if (target.classList) {
        target.classList.add("is-targeted");
      } else if (target.className.indexOf("is-targeted") < 0) {
        target.className += " is-targeted";
      }

      target.setAttribute("tabindex", "-1");
      target.style.outline = "2px solid rgba(145, 110, 42, 0.5)";
      target.style.outlineOffset = "4px";

      window.clearTimeout(target.videoHighlightTimer);
      if (keep) {
        return;
      }
      target.videoHighlightTimer = window.setTimeout(() => {
        if (target.classList) {
          target.classList.remove("is-targeted");
        }
        target.style.outline = "";
        target.style.outlineOffset = "";
      }, 2800);
    }

    function getTargetVideoId() {
      const id = siteUtils.getHashTargetId();
      return id.indexOf("video-") === 0 ? id.slice(6) : "";
    }

    function showCardPreview(card, trigger) {
      const id = card.dataset.videoId;
      const lightboxApi = window.SiteDocumentLightbox;
      if (!siteUtils.isYouTubeVideoId(id) || !lightboxApi) {
        return false;
      }
      const lightbox = lightboxApi.ensure({ site, getLocalizedValue });
      if (typeof lightbox.showVideoPreview !== "function") {
        return false;
      }
      const title = card.querySelector("h3");
      const thumbnail = card.querySelector(".video-card-media img");
      const keepHighlight = card.classList.contains("is-targeted");
      const opened = lightbox.showVideoPreview({
        id,
        label: title && title.textContent,
        thumbnail: thumbnail && thumbnail.getAttribute("src"),
        onClose: keepHighlight ? () => markTargetVideoCard(card) : null
      }, trigger);
      if (opened && keepHighlight) {
        markTargetVideoCard(card, true);
      }
      return opened;
    }

    function resolveTargetVideoCard() {
      const videoId = getTargetVideoId();
      const target = videoId && document.getElementById(`video-${videoId}`);
      if (!target) {
        return;
      }

      const section = target.closest("details");
      if (section) {
        section.open = true;
      }
      siteUtils.resolveMaterialTarget(target, markTargetVideoCard, searchVideoPreview === videoId ? (card) => {
        if (searchVideoPreview === videoId && showCardPreview(card, card)) {
          searchVideoPreview = "";
        }
      } : null);
    }

    function resolveVideoNavigation() {
      const videoId = getTargetVideoId();
      const hasCard = videoId && document.getElementById(`video-${videoId}`);
      if (!hasCard && deferredVideos) {
        renderVideoCards(deferredVideos);
      } else if (lastRenderedVideos.length && ((renderedArchiveId && renderedArchiveId !== videoId) || (videoId && !hasCard))) {
        renderVideoCards(lastRenderedVideos);
      } else if (!waitingForCatalogue) {
        resolveTargetVideoCard();
      }
    }

    function updateVideoMarkup(element, markup) {
      if (renderedMarkup.get(element) === markup) return;
      element.innerHTML = markup;
      renderedMarkup.set(element, markup);
    }

    function updateVideoCards(element, cards) {
      element.querySelectorAll(".video-fallback-link").forEach((link) => link.remove());
      const existing = new Map(Array.from(element.querySelectorAll("[data-video-id]"), (card) => [card.dataset.videoId, card]));
      let previous = null;
      let changed = false;
      for (const { id, markup } of cards) {
        let card = existing.get(id);
        existing.delete(id);
        if (!card || cardMarkup.get(card) !== markup) {
          changed = true;
          const template = document.createElement("template");
          template.innerHTML = markup;
          const next = template.content.firstElementChild;
          const currentImage = card && card.querySelector("img[data-video-thumbnail]");
          const nextImage = next.querySelector("img[data-video-thumbnail]");
          if (currentImage && nextImage && currentImage.dataset.videoThumbnail === nextImage.dataset.videoThumbnail) {
            currentImage.alt = nextImage.alt;
            nextImage.replaceWith(currentImage);
          }
          if (card) card.replaceWith(next);
          card = next;
          cardMarkup.set(card, markup);
        }
        const position = previous ? previous.nextElementSibling : element.querySelector("[data-video-id]");
        if (card !== position) {
          element.insertBefore(card, position);
          changed = true;
        }
        const image = card.querySelector("img[data-video-thumbnail]");
        if (image && !image.hasAttribute("src") && !image.hidden) image.src = image.dataset.videoThumbnail;
        previous = card;
      }
      existing.forEach((card) => card.remove());
      return changed || existing.size > 0;
    }

    function renderVideoCards(videos) {
      if (!Array.isArray(videos)) {
        return;
      }

      deferredVideos = null;
      const videoUi = getVideoUi();
      const locale = getVideoLocale();
      const watchLabel = videoUi.watch || "ДИВИТИСЬ";
      const fallbackTitle = videoUi.fallbackTitle || "YouTube";
      const validVideos = videos.filter((video) => video && video.url).slice(0, 6);

      lastRenderedVideos = validVideos;

      const targetVideoId = getTargetVideoId();
      const archiveEntry = targetVideoId && !validVideos.some((video) => getYoutubeVideoId(video) === targetVideoId)
        ? catalogueVideos.find((video) => getYoutubeVideoId(video) === targetVideoId)
        : null;
      const archiveVideo = archiveEntry && (latestMergedVideos.find((video) =>
        getYoutubeVideoId(video) === targetVideoId) || archiveEntry);
      renderedArchiveId = archiveVideo ? targetVideoId : "";
      const renderedVideos = archiveVideo ? validVideos.concat(archiveVideo) : validVideos;

      const cards = renderedVideos
          .map((video) => {
            const title = getLocalizedValue(
              video.title && typeof video.title === "object"
                ? video.title[locale] || video.title.uk || video.title.en
                : video.title,
              fallbackTitle
            );
            const url = escapeHtml(video.url);
            const videoId = getYoutubeVideoId(video);
            const cardId = videoId ? `video-${videoId}` : "";
            const cardAttributes = cardId
              ? ` id="${escapeHtml(cardId)}" data-video-id="${escapeHtml(videoId)}"`
              : "";
            const thumbnail = video.thumbnail ? escapeHtml(video.thumbnail) : "";
            const supportDocs = getSupportDocsForVideo(video);
            const watchAriaLabel = getWatchAriaLabel(title === fallbackTitle ? title : `${title} — ${fallbackTitle}`);
            const actionMarkup = `
              <span class="video-card-link-content">
                ${siteUtils.youtubePlayIcon}
                <span class="video-card-link-copy">
                  <span class="video-card-link-label">${escapeHtml(watchLabel)}</span>
                </span>
              </span>`;
            const supportDocMarkup = supportDocs.map((doc) => {
              const type = getSupportDocType(doc);
              const title = getSupportDocLabel(doc);
              const previewLabel = locale === "bg" ? "Преглед на материала към видеото" : locale === "en" ? "Preview video material" : "Переглянути матеріал до відео";
              const shortLabel = locale === "bg" ? "Материал" : locale === "en" ? "Material" : "Матеріал";
              return `
                <button class="button-link video-card-doc-link" type="button"
                  data-video-document-preview
                  data-document-href="${escapeHtml(doc.url)}"
                  data-document-type="${escapeHtml(type)}"
                  data-document-title="${escapeHtml(title)}"
                  aria-label="${escapeHtml(`${previewLabel}: ${title}`)}"
                  title="${escapeHtml(title)}">
                  ${window.SiteDocumentIcons.getMarkup(type)}
                  <span class="video-card-doc-short">${shortLabel}</span>
                  <span class="video-card-doc-title">${escapeHtml(title)}</span>
                </button>`;
            }).join("");
            const image = thumbnail
              ? `<img class="video-card-thumb" data-video-thumbnail="${thumbnail}" alt="${escapeHtml(title)}" loading="lazy" decoding="async">` : "";
            const thumb = `<a class="video-card-media" href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(watchAriaLabel)}"><span class="video-card-thumb video-card-thumb-fallback" aria-hidden="true">${escapeHtml(fallbackTitle)}</span>${image}</a>`;

            return { id: videoId, markup: `
              <article class="activity-card video-card"${cardAttributes}>
                ${thumb}
                <h3>${escapeHtml(title)}</h3>
                <div class="video-card-actions">
                  <a class="button-link video-card-link" href="${url}" target="_blank" rel="noopener noreferrer">${actionMarkup}</a>
                  ${supportDocs.length ? `<div class="video-card-docs${supportDocs.length > 1 ? " has-multiple" : ""}">${supportDocMarkup}</div>` : ""}
                </div>
              </article>
            ` };
          });
      let changed = false;
      document.querySelectorAll(selector).forEach((element) => {
        renderedMarkup.delete(element);
        if (updateVideoCards(element, cards)) changed = true;
      });
      refreshVisibleVideoCounts(renderedVideos);

      if (changed && !waitingForCatalogue) {
        resolveTargetVideoCard();
      }
    }

    function refreshVisibleVideoCounts(videos) {
      const locale = getVideoLocale();
      const viewsLabel = getVideoUi().views || (locale === "en" ? "views" : "переглядів");
      const byId = new Map(videos.map((video) => [getYoutubeVideoId(video), video]));
      document.querySelectorAll(`${selector} [data-video-id]`).forEach((card) => {
        const video = byId.get(card.dataset.videoId);
        const copy = card.querySelector(".video-card-link-copy");
        const text = video && formatVideoViews(video.viewCount, viewsLabel, locale);
        if (!copy) return;
        let count = copy.querySelector(".video-card-link-views");
        if (!text) {
          if (count) count.remove();
          return;
        }
        if (!count) {
          count = document.createElement("span");
          count.className = "video-card-link-views";
          copy.appendChild(count);
        }
        if (count.textContent !== text) count.textContent = text;
      });
      lastRenderedVideos = lastRenderedVideos.map((video) => byId.get(getYoutubeVideoId(video)) || video);
    }

    function renderFallbackLinks(videos) {
      const fallbackTitle = getVideoUi().fallbackTitle || "YouTube";

      document.querySelectorAll(selector).forEach((element) => {
        const markup = videos
          .filter((video) => video && video.url)
          .map((video) => {
            const title = getLocalizedValue(
              video.title && typeof video.title === "object"
                ? video.title[getVideoLocale()] || video.title.uk || video.title.en
                : video.title,
              fallbackTitle
            );
            const url = escapeHtml(video.url);

            return `
              <a class="button-link video-fallback-link" href="${url}" target="_blank" rel="noopener noreferrer">
                ${siteUtils.youtubePlayIcon}
                <span class="video-card-link-copy">
                  <span class="video-card-link-label">${escapeHtml(title)}</span>
                </span>
              </a>
            `;
          })
          .join("");
        updateVideoMarkup(element, markup);
      });
    }

    function renderStatus(statusText = "", options = {}) {
      const fallbackText =
        statusText === ""
          ? ""
          : statusText ||
            getVideoUi().fallbackText ||
            "Канал доступний за посиланням нижче.";

      document.querySelectorAll(selector).forEach((element) => {
        let status = element.querySelector("[data-youtube-status]");
        let message = null;
        let retryButton = null;

        if (!status) {
          status = document.createElement("div");
          status.className = "video-status-text";
          status.setAttribute("data-youtube-status", "");
          element.insertBefore(status, element.firstChild);
        }

        status.classList.toggle("is-loading", Boolean(options.loading));
        status.classList.toggle("is-error", Boolean(options.error));
        status.textContent = "";

        if (fallbackText) {
          message = document.createElement("span");
          message.className = "video-status-message";
          message.textContent = fallbackText;
          status.appendChild(message);
        }

        if (options.retry) {
          retryButton = document.createElement("button");
          retryButton.className = "button-link video-retry-button";
          retryButton.type = "button";
          retryButton.textContent = getRetryText();
          retryButton.disabled = Boolean(options.retryDisabled || options.loading);
          retryButton.addEventListener("click", () => {
            retryButton.disabled = true;
            load({ retry: true });
          });
          status.appendChild(retryButton);
        }

        status.hidden = !fallbackText;
      });
    }

    function renderFallback(channelId, statusText = "", options = {}) {
      renderFallbackLinks(getFallbackVideos(channelId));
      renderStatus(statusText, options);
    }

    function getCacheKey(channelId) {
      return isLocalSnapshotPilot() ? `youtube-snapshot:v1:${channelId}` : `youtube-feed:v2:${channelId}`;
    }

    function readCacheEntry(key) {
      try {
        const parsed = JSON.parse(localStorage.getItem(key) || "null");
        const videos = parsed && Array.isArray(parsed.videos)
          ? parsed.videos.filter((video) => video && video.url)
          : [];
        return parsed && Array.isArray(parsed.videos) ? {
          videos,
          excludedIds: Array.isArray(parsed.excludedIds) ? parsed.excludedIds : [],
          catalogueIds: Array.isArray(parsed.catalogueIds) ? parsed.catalogueIds : [],
          catalogueModifiedAt: Number(parsed.catalogueModifiedAt) || 0,
          snapshotFetchedAt: Number(parsed.snapshotFetchedAt) || 0,
          updatedAt: Number(parsed.updatedAt) || 0
        } : null;
      } catch {
        return null;
      }
    }

    function readCache(channelId) {
      const cacheKey = getCacheKey(channelId);
      const cached = readCacheEntry(cacheKey);
      if (cached) {
        return cached;
      }

      try {
        if (isLocalSnapshotPilot()) return { videos: [], excludedIds: [], catalogueIds: [] };
        const previousCaches = Object.keys(localStorage)
          .filter((key) => key !== cacheKey && key.startsWith("youtube-feed:v2:") && key.endsWith(`:${channelId}`))
          .map(readCacheEntry)
          .filter(Boolean)
          .sort((a, b) => b.updatedAt - a.updatedAt);

        if (previousCaches.length) {
          return previousCaches[0];
        }
      } catch {
        // Storing video statistics is optional.
      }

      return { videos: [], excludedIds: [], catalogueIds: [] };
    }

    function writeCache(channelId, videos, catalogueModifiedAt, snapshotFetchedAt) {
      try {
        localStorage.setItem(
          getCacheKey(channelId),
          JSON.stringify({
            updatedAt: Date.now(),
            videos,
            excludedIds: Array.from(excludedVideoIds),
            catalogueIds: catalogueVideoIds,
            catalogueModifiedAt,
            snapshotFetchedAt
          })
        );
      } catch {
        // Ignore storage errors and continue rendering normally.
      }
    }

    function normalizeFeedItems(xmlText) {
      const xml = new DOMParser().parseFromString(xmlText, "application/xml");
      if (xml.querySelector("parsererror")) {
        throw new Error("Invalid YouTube XML");
      }

      const observedAt = new Date().toISOString();
      return Array.from(xml.querySelectorAll("entry"))
        .map((item) => {
          const namespacedVideoIdNode = item.getElementsByTagName("yt:videoId")[0];
          const videoIdNode = item.getElementsByTagName("videoId")[0];
          const titleNode = item.querySelector("title");
          const publishedNode = item.querySelector("published");
          const updatedNode = item.querySelector("updated");
          const publishedAt = publishedNode ? publishedNode.textContent.trim() : "";
          const rssUpdatedAt = updatedNode ? updatedNode.textContent.trim() : "";
          const namespacedStatisticsNode = item.getElementsByTagName("media:statistics")[0];
          const statisticsNode = item.getElementsByTagName("statistics")[0];
          const videoId =
            (namespacedVideoIdNode && namespacedVideoIdNode.textContent
              ? namespacedVideoIdNode.textContent.trim()
              : "") ||
            (videoIdNode && videoIdNode.textContent ? videoIdNode.textContent.trim() : "");

          if (!siteUtils.isYouTubeVideoId(videoId) || !Number.isFinite(Date.parse(publishedAt))) {
            return null;
          }

          return {
            videoId,
            publishedAt,
            rssUpdatedAt: Number.isFinite(Date.parse(rssUpdatedAt)) ? rssUpdatedAt : publishedAt,
            title: {
              uk: titleNode && titleNode.textContent ? titleNode.textContent.trim() : getVideoUi().fallbackTitle || "YouTube video",
              en: titleNode && titleNode.textContent ? titleNode.textContent.trim() : getVideoUi().fallbackTitle || "YouTube video"
            },
            thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            url: `https://www.youtube.com/watch?v=${videoId}`,
            viewCount:
              (namespacedStatisticsNode && namespacedStatisticsNode.getAttribute("views")) ||
              (statisticsNode && statisticsNode.getAttribute("views")) ||
              null,
            viewCountUpdatedAt: observedAt
          };
        })
        .filter(Boolean);
    }

    function mergeVideoMetadata(videos, savedVideos = []) {
      const byId = new Map();
      const timestamp = (value) => Date.parse(value) || -Infinity;
      const hasStats = (video) => video.viewCount != null && String(video.viewCount).trim() !== "" &&
        Number.isSafeInteger(Number(video.viewCount)) && Number(video.viewCount) >= 0 &&
        Number.isFinite(timestamp(video.viewCountUpdatedAt));

      // Apply editorial fields last and compare statistics independently of their source.
      for (const video of [...savedVideos, ...videos, ...catalogueVideos]) {
        const id = getYoutubeVideoId(video);
        if (!siteUtils.isYouTubeVideoId(id) || excludedVideoIds.has(id)) continue;
        const previous = byId.get(id) || {};
        if (video.rssUpdatedAt && timestamp(video.rssUpdatedAt) < timestamp(previous.rssUpdatedAt)) continue;
        const stats = hasStats(video) &&
          (!hasStats(previous) || (timestamp(video.viewCountUpdatedAt) >= timestamp(previous.viewCountUpdatedAt) &&
            (!video.rssUpdatedAt || Number(video.viewCount) >= Number(previous.viewCount))))
          ? video : previous;
        byId.set(id, {
          ...previous,
          ...video,
          videoId: id,
          publishedAt: Number.isFinite(timestamp(video.publishedAt)) ? video.publishedAt : previous.publishedAt,
          rssUpdatedAt: video.rssUpdatedAt || previous.rssUpdatedAt,
          viewCount: hasStats(stats) ? Number(stats.viewCount) : null,
          viewCountUpdatedAt: hasStats(stats) ? stats.viewCountUpdatedAt : ""
        });
      }
      return Array.from(byId.values()).sort((a, b) => {
        const left = timestamp(a.publishedAt);
        const right = timestamp(b.publishedAt);
        return left === right ? 0 : right - left;
      });
    }

    function load(options = {}) {
      const target = document.querySelector(selector);
      const channelId = site.youtubeChannelId;
      if (!target || !channelId || loading) {
        return Promise.resolve();
      }

      loading = true;
      const request = ++youtubeFeedRequest;
      const isCurrent = () => request === youtubeFeedRequest;
      const cached = readCache(channelId);
      const latestCatalogue = () => Math.max(cached.catalogueModifiedAt || 0,
        (readCacheEntry(getCacheKey(channelId)) || {}).catalogueModifiedAt || 0);
      let catalogueModifiedAt = 0;
      let snapshotFetchedAt = cached.snapshotFetchedAt || 0;
      excludedVideoIds = new Set(cached.excludedIds);
      catalogueVideoIds = cached.catalogueIds;
      let knownVideos = cached.videos;
      waitingForCatalogue = true;
      if (!lastRenderedVideos.length && !target.querySelector("[data-video-id]")) {
        renderFallback(channelId);
      }
      renderStatus("");

      // Resolve catalogue exclusions before displaying any saved RSS cards.
      return fetchLocalVideoIndex()
        .then((catalogue) => {
          if (!isCurrent()) {
            return;
          }
          const previousDate = latestCatalogue();
          if (catalogue.modifiedAt && catalogue.modifiedAt < previousDate) {
            throw new Error("Older video catalogue response");
          }
          catalogueModifiedAt = catalogue.modifiedAt || previousDate;
          const activeIds = new Set(catalogue.videos.map((video) => video.videoId));
          // Keep deletions and explicit exclusions out of both cached and fresh RSS.
          excludedVideoIds = new Set([
            ...cached.excludedIds.filter((id) => !catalogue.modifiedAt || !activeIds.has(id)),
            ...cached.catalogueIds.filter((id) => !activeIds.has(id)),
            ...catalogue.excludedIds
          ]);
          catalogueVideos = catalogue.videos.filter((video) => !excludedVideoIds.has(video.videoId));
          catalogueVideoIds = catalogueVideos.map((video) => video.videoId);
          waitingForCatalogue = false;
          const current = readCache(channelId);
          snapshotFetchedAt = Math.max(snapshotFetchedAt, current.snapshotFetchedAt || 0);
          knownVideos = mergeVideoMetadata([], [...knownVideos, ...current.videos]);
          latestMergedVideos = knownVideos;
          if (knownVideos.length) {
            renderVideoCards(knownVideos);
            renderVideoSyncStatus();
          } else {
            lastRenderedVideos = [];
            renderFallback(channelId);
            resolveTargetVideoCard();
          }
          writeCache(channelId, knownVideos, catalogueModifiedAt, snapshotFetchedAt);
        })
        .then(() => {
          if (!isCurrent()) {
            return;
          }
          if (navigator.onLine === false && !isLocalSnapshotPilot()) return;
          const fetchProxy = () => fetchYoutubeFeedXml(channelId, normalizeFeedItems, {
            retryToken: options.retry ? Date.now() : ""
          });
          const latestSnapshot = () => (readCacheEntry(getCacheKey(channelId)) || {}).snapshotFetchedAt || 0;
          const fetchSnapshot = (url) => fetchYoutubeSnapshot(url, channelId, Math.max(snapshotFetchedAt, latestSnapshot()));
          const feed = isLocalSnapshotPilot() ? fetchSnapshot("files/content/youtube-rss-snapshot.json") :
            site.youtubeSnapshotUrl ? fetchSnapshot(site.youtubeSnapshotUrl).catch(fetchProxy) : fetchProxy();
          return feed.then(({ videos: rssVideos, fetchedAt }) => {
            if (!isCurrent() || catalogueModifiedAt < latestCatalogue()) {
              return;
            }
            const current = readCache(channelId);
            if (fetchedAt && fetchedAt < (current.snapshotFetchedAt || 0)) return;
            snapshotFetchedAt = Math.max(fetchedAt || 0, snapshotFetchedAt, current.snapshotFetchedAt || 0);
            const videos = mergeVideoMetadata(rssVideos, [...knownVideos, ...current.videos]);
            latestMergedVideos = videos;
            writeCache(channelId, videos, catalogueModifiedAt, snapshotFetchedAt);
            const targetVideoId = getTargetVideoId();
            const gridChanged = videos.slice(0, 6).map(getYoutubeVideoId).join() !==
              lastRenderedVideos.map(getYoutubeVideoId).join();
            if (gridChanged && targetVideoId && document.getElementById(`video-${targetVideoId}`)) {
              // Keep a deep-linked card in place while updating its live metadata.
              deferredVideos = videos;
              refreshVisibleVideoCounts(videos);
            } else {
              renderVideoCards(videos);
            }
            renderStatus("");
            renderVideoSyncStatus();
          });
        })
        .catch(() => {
          // A background refresh failure is not a page error when cards are available.
          if (isCurrent()) {
            waitingForCatalogue = false;
            if (!lastRenderedVideos.length) renderFallback(channelId, getVideoErrorText(), { error: true, retry: true });
          }
        })
        .then(() => {
          loading = false;
        });
    }

    function renderVideoSyncStatus() {
      const label = { uk: "станом на", en: "as of", bg: "към" }[getVideoLocale()];
      const date = new Intl.DateTimeFormat(getVideoLocale() === "en" ? "en-GB" : getVideoLocale(), {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      }).format(new Date());

      const heading = document.querySelector("[data-activity-videos-heading]");
      if (!heading) {
        return;
      }

      let status = heading.querySelector("[data-youtube-sync-status]");
      if (!status) {
        status = document.createElement("span");
        status.className = "activity-videos-sync-status";
        status.setAttribute("data-youtube-sync-status", "");
        heading.appendChild(status);
      }

      const text = `(${label} ${date})`;
      if (status.textContent !== text) status.textContent = text;
    }

    function getSupportDocType(doc) {
      const explicit = doc && doc.type ? String(doc.type).trim().toUpperCase() : "";
      if (explicit) {
        return explicit;
      }

      const match = String(doc && doc.url ? doc.url : "").match(/\.([a-z0-9]{2,5})(?:$|[?#])/i);
      return match ? match[1].toUpperCase() : "FILE";
    }

    function bindCardActions() {
      document.querySelectorAll(selector).forEach((element) => {
        if (element.dataset.videoDocumentPreviewBound === "true") {
          return;
        }

        element.dataset.videoDocumentPreviewBound = "true";
        element.addEventListener("error", (event) => {
          const image = event.target;
          if (image.matches("img[data-video-thumbnail]")) {
            image.hidden = true;
            image.removeAttribute("src");
          }
        }, true);
        element.addEventListener("click", (event) => {
          if (!siteUtils.isPlainActivation(event)) {
            return;
          }
          const trigger = event.target.closest("[data-video-document-preview]");
          if (!trigger) {
            const card = event.target.closest(".video-card[data-video-id]");
            const control = event.target.closest("a, button");
            if (card && (!control || control.matches(".video-card-link, .video-card-media"))) {
              searchVideoPreview = "";
              if (showCardPreview(card, control || card.querySelector(".video-card-link"))) {
                event.preventDefault();
              }
            }
            return;
          }

          searchVideoPreview = "";
          event.preventDefault();
          const href = trigger.dataset.documentHref || "";
          const type = trigger.dataset.documentType || "FILE";
          const label = trigger.dataset.documentTitle || "";

          if (type === "PDF" && window.SiteDocumentLightbox && typeof window.SiteDocumentLightbox.ensure === "function") {
            const lightbox = window.SiteDocumentLightbox.ensure({
              site,
              getLocalizedValue: getLocalizedValue,
              getDownloadFileType: () => "PDF"
            });
            const card = trigger.closest("[data-video-id]");
            const search = card && siteUtils.getMaterialSearch ? siteUtils.getMaterialSearch(card.id) : "";
            const file = { href, label, type: "PDF", search, showDownload: true };
            if (typeof lightbox.showPdfPreview === "function") {
              lightbox.showPdfPreview(file, trigger);
            } else {
              lightbox.showPreview(file, trigger);
            }
            return;
          }

          if (href) {
            window.open(href, "_blank", "noopener");
          }
        });
      });
    }

    bindCardActions();

    return {
      load,
      renderVideoCards,
      refreshLocale() {
        if (!lastRenderedVideos.length) return load();
        const deferred = deferredVideos;
        renderVideoCards(lastRenderedVideos);
        deferredVideos = deferred;
        renderVideoSyncStatus();
        return Promise.resolve();
      },
      resolveVideoNavigation
    };
  }

  let activeFeed;
  let activeOptions;
  window.addEventListener("online", () => {
    document.querySelectorAll("img[data-video-thumbnail][hidden]").forEach((image) => {
      image.hidden = false;
      image.src = image.dataset.videoThumbnail;
    });
  });
  window.addEventListener("hashchange", () => {
    searchVideoPreview = "";
    if (activeFeed) {
      activeFeed.resolveVideoNavigation();
    }
  });
  window.addEventListener("pagehide", () => { searchVideoPreview = ""; });

  window.SiteYoutubeFeed = {
    create: createYoutubeFeed,
    openSearchPreview,
    load: function (options) {
      if (!activeFeed || activeOptions.site !== (options && options.site) || activeOptions.selector !== (options && options.selector)) {
        activeFeed = createYoutubeFeed(options);
        activeOptions = options || {};
        return activeFeed.load();
      }
      return activeFeed.refreshLocale();
    }
  };
})();
