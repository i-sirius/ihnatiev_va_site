(() => {
  const focusableSelector = "a[href], button, input, select, textarea, iframe, audio[controls], video[controls], object, embed, summary, [tabindex], [contenteditable]:not([contenteditable='false'])";
  let pdfTextIndex;
  let pdfViewerModule;

  function readerText(uk, en, bg) {
    return { uk, en, bg }[document.documentElement.lang] || uk;
  }

  function getModernPdfUrl(href) {
    try {
      const url = new URL(href, location.href);
      if (url.origin !== location.origin || url.search || url.username || url.password ||
          !/^https?:$/.test(url.protocol) ||
          !/^\/files\/(?:activity2|downloads|publications|video-docs)\/.+\.pdf$/i.test(url.pathname) ||
          /%(?:2f|5c|00)/i.test(url.pathname)) return "";
      url.hash = "";
      return url.href;
    } catch (error) {
      return "";
    }
  }

  function supportsModernPdf() {
    return !document.documentElement.classList.contains("no-modern-effects") &&
      !!Promise.withResolvers && !!Map.prototype.getOrInsertComputed &&
      !!window.Worker && !!window.ResizeObserver && "noModule" in document.createElement("script");
  }

  function loadPdfViewer() {
    if (!pdfViewerModule) {
      const script = document.createElement("script");
      const style = document.createElement("link");
      script.type = "module";
      script.src = "js/pdf-viewer.mjs";
      style.rel = "stylesheet";
      style.href = "files/vendor/pdfjs-6.5.438/web/pdf_viewer.css";
      pdfViewerModule = Promise.all([script, style].map((element) => new Promise((resolve, reject) => {
        element.onload = resolve;
        element.onerror = reject;
        document.head.appendChild(element);
      }))).then(() => window.sitePdfViewer).then((open) => {
        if (typeof open !== "function") throw new Error("PDF viewer unavailable");
        return open;
      }).catch((error) => {
        script.remove();
        style.remove();
        pdfViewerModule = null;
        throw error;
      });
    }
    return pdfViewerModule;
  }

  function loadPdfTextIndex() {
    if (!pdfTextIndex) {
      pdfTextIndex = fetch("files/search/pdf-text-index.json").then((response) => {
        if (!response.ok) {
          throw new Error("PDF text index unavailable");
        }
        return response.json();
      }).catch(() => {
        pdfTextIndex = null;
        return null;
      });
    }
    return pdfTextIndex;
  }

  function canPreviewDownloadFile(fileType = "FILE") {
    const normalizedType = String(fileType).toUpperCase();
    return ["PDF", "PNG", "JPG", "JPEG", "WEBP", "GIF", "TXT", "HTM", "HTML"].indexOf(
      normalizedType
    ) !== -1;
  }

  function isIOSPdfEnvironment() {
    const userAgent = navigator.userAgent || "";
    const platform = navigator.platform || "";
    const isClassicIOS = /iPad|iPhone|iPod/i.test(userAgent);
    const isIPadDesktopAgent = platform === "MacIntel" && navigator.maxTouchPoints > 1;

    return isClassicIOS || isIPadDesktopAgent;
  }

  function isStandaloneAppMode() {
    const standaloneDisplayMode =
      window.matchMedia &&
      window.matchMedia("(display-mode: standalone)").matches;

    return standaloneDisplayMode || window.navigator.standalone === true;
  }

  // iOS handles linked PDFs better than multi-page PDFs embedded in our lightbox.
  function shouldUseDirectPdfActions(fileType = "FILE") {
    if (String(fileType).toUpperCase() !== "PDF") {
      return false;
    }

    if (document.documentElement.classList.contains("no-modern-effects")) {
      return true;
    }

    return !supportsModernPdf() && (isIOSPdfEnvironment() || navigator.pdfViewerEnabled === false);
  }

  function shouldUseStandalonePdfPanel(fileType = "FILE") {
    return (
      String(fileType).toUpperCase() === "PDF" &&
      !document.documentElement.classList.contains("no-modern-effects") &&
      !supportsModernPdf() &&
      isIOSPdfEnvironment() &&
      isStandaloneAppMode()
    );
  }

  function ensureDocumentLightbox({
    site = window.SITE || {},
    getLocalizedValue = (value, fallback = "") => value || fallback,
    getDownloadFileType = () => "FILE"
  } = {}) {
    const closeIcon = window.SiteUtils.modalCloseIcon || "×";
    let lightbox = document.querySelector("[data-document-lightbox]");

    if (!lightbox) {
      lightbox = document.createElement("div");
      lightbox.className = "gallery-lightbox document-lightbox";
      lightbox.hidden = true;
      lightbox.setAttribute("data-document-lightbox", "");
      lightbox.setAttribute("role", "dialog");
      lightbox.setAttribute("aria-modal", "true");
      lightbox.setAttribute("aria-labelledby", "document-lightbox-title");
      lightbox.innerHTML = `
        <div class="lightbox-stage document-lightbox-stage">
          <div class="lightbox-toolbar document-lightbox-toolbar">
            <div class="document-lightbox-meta">
              <span class="document-lightbox-filetype" data-document-filetype></span>
              <span id="document-lightbox-title" class="document-lightbox-title" data-document-title></span>
            </div>
            <div class="document-lightbox-actions">
              <a
                class="document-lightbox-link"
                href="#"
                target="_blank"
                rel="noopener noreferrer"
                data-document-open
              ></a>
              <a
                class="document-lightbox-link is-download"
                href="#"
                download
                data-document-download
              ></a>
              <button class="modal-close-button" type="button" data-document-close>${closeIcon}</button>
            </div>
          </div>
          <div class="document-lightbox-view">
            <div class="document-pdf-search" data-document-pdf-search hidden>
              <form class="document-pdf-search-form" data-document-pdf-search-form>
                <label>
                  <span data-document-pdf-search-label></span>
                  <input type="search" autocomplete="off" data-document-pdf-search-input>
                </label>
                <button type="submit" data-document-pdf-search-submit></button>
                <div class="document-pdf-search-navigation" data-document-search-controls hidden>
                  <span data-document-search-count aria-live="polite"></span>
                  <button type="button" data-document-search-prev></button>
                  <button type="button" data-document-search-next></button>
                </div>
                <button type="button" data-document-pdf-search-clear></button>
                <div class="document-pdf-reading-controls" data-document-pdf-reading-controls hidden>
                  <input type="number" min="1" inputmode="numeric" data-pdf-page>
                  <span data-pdf-pages></span>
                  <button type="button" data-pdf-scale="out">−</button>
                  <button type="button" data-pdf-scale="in">+</button>
                  <select data-pdf-fit>
                    <option value="page-fit"></option>
                    <option value="page-width"></option>
                    <option value="custom" disabled></option>
                  </select>
                </div>
                <p role="status" data-document-pdf-search-status hidden></p>
              </form>
              <div class="document-lightbox-search-hit" data-document-search-hit hidden>
                <span data-document-search-page></span>
                <p data-document-search-snippet></p>
              </div>
              <details class="document-pdf-search-context" data-document-pdf-search-context hidden>
                <summary id="document-pdf-text-title" data-document-text-search-title></summary>
                <div class="document-lightbox-text-search" data-document-text-search role="region"
                  tabindex="0" aria-labelledby="document-pdf-text-title">
                  <p data-document-text-search-body></p>
                  <p data-document-pdf-native-note hidden></p>
                </div>
              </details>
            </div>
            <iframe
              class="document-lightbox-frame"
              data-document-frame
              hidden
            ></iframe>
            <div class="document-pdf-renderer" data-document-pdf-renderer hidden>
              <div class="document-pdf-viewport" tabindex="0" role="region">
                <div class="pdfViewer"></div>
              </div>
            </div>
            <div class="document-lightbox-fallback" data-document-fallback role="status" hidden>
              <p class="document-lightbox-fallback-title" data-document-fallback-title></p>
              <p class="document-lightbox-fallback-text" data-document-fallback-text></p>
            </div>
          </div>
        </div>
        <span class="document-lightbox-focus-end" tabindex="0" data-document-focus-end></span>
      `;
      document.body.appendChild(lightbox);
    }

    let standalonePanel = document.querySelector("[data-pdf-standalone-panel]");

    if (!standalonePanel) {
      standalonePanel = document.createElement("div");
      standalonePanel.className = "pdf-standalone-panel";
      standalonePanel.hidden = true;
      standalonePanel.setAttribute("data-pdf-standalone-panel", "");
      standalonePanel.innerHTML = `
        <section
          class="pdf-standalone-card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdf-standalone-title"
          aria-describedby="pdf-standalone-text"
        >
          <h2 id="pdf-standalone-title" data-pdf-standalone-title></h2>
          <p id="pdf-standalone-text" data-pdf-standalone-text></p>
          <div class="pdf-standalone-actions">
            <a
              class="pdf-standalone-action is-primary"
              href="#"
              target="_blank"
              rel="noopener noreferrer"
              data-pdf-standalone-open
            ></a>
            <a class="pdf-standalone-action" download data-pdf-standalone-download hidden></a>
            <button class="pdf-standalone-action" type="button" data-pdf-standalone-share></button>
            <button class="pdf-standalone-action" type="button" data-pdf-standalone-copy></button>
            <button class="modal-close-button" type="button" data-pdf-standalone-close>${closeIcon}</button>
          </div>
          <label class="pdf-standalone-copy-field" data-pdf-standalone-copy-fallback hidden>
            <span data-pdf-standalone-copy-label></span>
            <input type="text" readonly data-pdf-standalone-copy-input>
          </label>
          <p class="pdf-standalone-copy-status" aria-live="polite" data-pdf-standalone-copy-status></p>
        </section>
      `;
      document.body.appendChild(standalonePanel);
    }

    const previewUi = site.ui && site.ui.documentPreview || {};
    standalonePanel.previewUi = previewUi;
    const openAction = lightbox.querySelector("[data-document-open]");
    const downloadAction = lightbox.querySelector("[data-document-download]");
    if (openAction) {
      openAction.textContent = previewUi.open || "Відкрити окремо";
    }
    if (downloadAction) {
      downloadAction.textContent = previewUi.download || "Завантажити";
    }
    lightbox.querySelector("[data-document-close]") && lightbox.querySelector("[data-document-close]").setAttribute(
      "aria-label",
      previewUi.close || "Закрити"
    );
    lightbox.querySelector("[data-document-frame]") && lightbox.querySelector("[data-document-frame]").setAttribute(
      "title",
      previewUi.frameTitle || "Попередній перегляд файла"
    );

    const fallbackTitle = lightbox.querySelector("[data-document-fallback-title]");
    const fallbackText = lightbox.querySelector("[data-document-fallback-text]");
    if (fallbackTitle) {
      fallbackTitle.textContent =
        previewUi.unavailableTitle ||
        "Попередній перегляд у вікні сайту для цього формату недоступний.";
    }
    if (fallbackText) {
      fallbackText.textContent =
        previewUi.unavailableText ||
        "Можна відкрити файл окремо або одразу завантажити його кнопкою вище.";
    }

    const fallback = lightbox.querySelector("[data-document-fallback]");
    const title = lightbox.querySelector("[data-document-title]");
    const filetype = lightbox.querySelector("[data-document-filetype]");
    const openLink = lightbox.querySelector("[data-document-open]");
    const downloadLink = lightbox.querySelector("[data-document-download]");
    const pdfSearch = document.querySelector("[data-document-pdf-search]");
    const pdfSearchForm = pdfSearch.querySelector("form");
    const pdfSearchInput = pdfSearchForm.querySelector("input");
    const pdfSearchStatus = pdfSearchForm.querySelector("[data-document-pdf-search-status]");
    const pdfReader = lightbox.querySelector("[data-document-pdf-renderer]");
    const readingControls = pdfSearchForm.querySelector("[data-document-pdf-reading-controls]");
    const pdfPage = readingControls.querySelector("[data-pdf-page]");
    const pdfPages = readingControls.querySelector("[data-pdf-pages]");
    const pdfFit = readingControls.querySelector("[data-pdf-fit]");
    const searchHit = pdfSearch.querySelector("[data-document-search-hit]");
    const searchPage = pdfSearch.querySelector("[data-document-search-page]");
    const searchSnippet = pdfSearch.querySelector("[data-document-search-snippet]");
    const searchControls = pdfSearch.querySelector("[data-document-search-controls]");
    const searchPrev = pdfSearch.querySelector("[data-document-search-prev]");
    const searchNext = pdfSearch.querySelector("[data-document-search-next]");
    const searchCount = pdfSearch.querySelector("[data-document-search-count]");
    const searchContext = pdfSearch.querySelector("[data-document-pdf-search-context]");
    const textSearch = pdfSearch.querySelector("[data-document-text-search]");
    const textSearchTitle = pdfSearch.querySelector("[data-document-text-search-title]");
    const textSearchBody = pdfSearch.querySelector("[data-document-text-search-body]");
    const pdfNativeNote = pdfSearch.querySelector("[data-document-pdf-native-note]");
    const standaloneTitle = standalonePanel.querySelector("[data-pdf-standalone-title]");
    const standaloneText = standalonePanel.querySelector("[data-pdf-standalone-text]");
    const standaloneOpen = standalonePanel.querySelector("[data-pdf-standalone-open]");
    const standaloneDownload = standalonePanel.querySelector("[data-pdf-standalone-download]");
    const standaloneShare = standalonePanel.querySelector("[data-pdf-standalone-share]");
    const standaloneCopy = standalonePanel.querySelector("[data-pdf-standalone-copy]");
    const standaloneClose = standalonePanel.querySelector("[data-pdf-standalone-close]");
    const standaloneCopyFallback = standalonePanel.querySelector("[data-pdf-standalone-copy-fallback]");
    const standaloneCopyLabel = standalonePanel.querySelector("[data-pdf-standalone-copy-label]");
    const standaloneCopyInput = standalonePanel.querySelector("[data-pdf-standalone-copy-input]");
    const standaloneCopyStatus = standalonePanel.querySelector("[data-pdf-standalone-copy-status]");
    const closeButton = lightbox.querySelector("[data-document-close]");
    const focusEnd = lightbox.querySelector("[data-document-focus-end]");
    const modal = lightbox.documentModalState || {
      active: null,
      trigger: null,
      background: new Map(),
      tabIndexes: new Map(),
      observer: null
    };
    lightbox.documentModalState = modal;

    function focusElement(element) {
      if (element) {
        element.focus({ preventScroll: true });
      }
    }

    function focusFallback() {
      const main = document.querySelector("main");
      if (main) {
        if (!main.hasAttribute("tabindex")) {
          main.tabIndex = -1;
          main.addEventListener("blur", () => main.removeAttribute("tabindex"), { once: true });
        }
        focusElement(main);
      }
    }

    function isolateBackground() {
      Array.from(document.body.children).forEach((element) => {
        if (element === modal.active || /^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(element.tagName)) {
          return;
        }
        const attribute = "inert" in element ? "inert" : "aria-hidden";
        if (!modal.background.has(element)) {
          modal.background.set(element, { attribute, value: element.getAttribute(attribute) });
          element.setAttribute(attribute, attribute === "inert" ? "" : "true");
        }
        if (attribute === "aria-hidden") {
          const descendants = Array.from(element.querySelectorAll(focusableSelector));
          if (element.matches(focusableSelector)) {
            descendants.unshift(element);
          }
          descendants.forEach((node) => {
            if (!modal.tabIndexes.has(node)) {
              modal.tabIndexes.set(node, node.getAttribute("tabindex"));
              node.tabIndex = -1;
            }
          });
        }
      });
    }

    function restoreAttribute(element, name, value) {
      if (value === null) {
        element.removeAttribute(name);
      } else {
        element.setAttribute(name, value);
      }
    }

    function openModal(dialog, trigger, initialFocus, close) {
      if (modal.active === dialog) {
        return;
      }
      const previousTrigger = modal.trigger;
      if (modal.active) {
        modal.close(false);
      }
      modal.active = dialog;
      modal.close = close;
      modal.trigger = trigger || previousTrigger || document.activeElement;
      document.body.classList.add(dialog === standalonePanel ? "pdf-standalone-open" : "lightbox-open");
      focusElement(initialFocus);
      isolateBackground();
      if (window.MutationObserver) {
        modal.observer = new MutationObserver((records) => {
          if (modal.active && records.some((record) => !modal.active.contains(record.target))) {
            isolateBackground();
          }
        });
        modal.observer.observe(document.body, { childList: true, subtree: true });
      }
    }

    function releaseModal(dialog, restoreFocus) {
      if (modal.active !== dialog) {
        return;
      }
      modal.active = null;
      modal.close = null;
      if (modal.observer) {
        modal.observer.disconnect();
        modal.observer = null;
      }
      modal.background.forEach(({ attribute, value }, element) => restoreAttribute(element, attribute, value));
      modal.tabIndexes.forEach((value, element) => restoreAttribute(element, "tabindex", value));
      modal.background.clear();
      modal.tabIndexes.clear();

      const trigger = modal.trigger;
      modal.trigger = null;
      if (restoreFocus) {
        if (trigger && trigger.isConnected && !trigger.disabled && trigger.getClientRects().length && !dialog.contains(trigger)) {
          focusElement(trigger);
        }
        if (document.activeElement !== trigger || trigger === document.body) {
          focusFallback();
        }
      }
    }

    function getModalControls() {
      return Array.from(modal.active.querySelectorAll(focusableSelector)).filter((element) =>
        !element.hasAttribute("data-document-focus-end") && !element.disabled && element.tabIndex >= 0 && element.getClientRects().length
      );
    }

    function closeLightbox(restoreFocus = true) {
      lightbox.hidden = true;
      document.body.classList.remove("lightbox-open");
      fallback && fallback.setAttribute("hidden", "");
      replacePreviewFrame();
      releasePdfDocument();
      releaseModernPdf();
      releaseModal(lightbox, restoreFocus);
    }

    function getAbsoluteFileHref(href = "") {
      try {
        return new URL(href, window.location.href).href;
      } catch (error) {
        return href;
      }
    }

    function getPdfPreviewHref(href = "", search = "", page = "") {
      const cleanHref = String(href || "").split("#")[0];
      const parts = ["toolbar=1", "navpanes=0"];
      const normalizedSearch = String(search || "").trim();
      const pageNumber = parseInt(page, 10);

      if (pageNumber > 0) {
        parts.unshift(`page=${pageNumber}`);
      }

      if (normalizedSearch) {
        parts.push(`search=${encodeURIComponent(normalizedSearch).replace(/'/g, "%27")}`);
      }

      return `${cleanHref}#${parts.join("&")}`;
    }

    function replacePreviewFrame(href = "") {
      const current = lightbox.querySelector("[data-document-frame]");
      const next = current.cloneNode(false);
      next.hidden = !href;
      if (href) {
        next.setAttribute("src", href);
      } else {
        next.removeAttribute("src");
      }
      // Replacing the frame avoids adding its navigations to the page's history.
      current.parentNode.replaceChild(next, current);
    }

    function releasePdfDocument() {
      const documentState = lightbox.pdfDocument;
      if (!documentState) {
        return;
      }
      lightbox.pdfDocument = null;
      if (documentState.controller) {
        documentState.controller.abort();
      }
      if (documentState.objectUrl) {
        URL.revokeObjectURL(documentState.objectUrl);
      }
    }

    function releaseModernPdf() {
      const session = lightbox.modernPdf;
      lightbox.modernPdf = null;
      pdfReader.hidden = true;
      readingControls.hidden = true;
      if (session && session.viewer) {
        session.viewer.destroy().catch(() => {});
      }
    }

    function startModernPdf(file, frame, openLink) {
      const url = getModernPdfUrl(file.href);
      if (!url || !supportsModernPdf()) {
        return false;
      }

      const session = { query: file.search || "", viewer: null };
      lightbox.modernPdf = session;
      preparePdfSearch(file, lightbox, frame.parentNode, openLink, true, true);
      fallbackTitle.textContent = readerText("Завантаження PDF…", "Loading PDF…", "Зареждане на PDF…");
      fallbackText.textContent = "";
      fallback.hidden = false;
      pdfReader.firstElementChild.setAttribute("aria-label", readerText("Документ PDF", "PDF document", "PDF документ"));
      pdfPage.setAttribute("aria-label", readerText("Номер сторінки", "Page number", "Номер на страницата"));
      pdfFit.setAttribute("aria-label", readerText("Масштаб сторінки", "Page zoom", "Мащаб на страницата"));
      pdfFit.options[0].textContent = readerText("Ціла сторінка", "Whole page", "Цяла страница");
      pdfFit.options[1].textContent = readerText("За шириною", "Fit width", "По ширина");
      pdfFit.options[2].textContent = readerText("Власний масштаб", "Custom zoom", "Друг мащаб");
      readingControls.querySelector('[data-pdf-scale="out"]').setAttribute("aria-label", readerText("Зменшити масштаб", "Zoom out", "Намали"));
      readingControls.querySelector('[data-pdf-scale="in"]').setAttribute("aria-label", readerText("Збільшити масштаб", "Zoom in", "Увеличи"));
      searchPdf(session.query);

      loadPdfViewer().then((open) => {
        if (lightbox.modernPdf !== session) return;
        pdfReader.hidden = false;
        session.viewer = open({
          url,
          host: pdfReader,
          language: site.currentLocale,
          page: parseInt(file.page, 10),
          onPage(page, count, fit) {
            if (lightbox.modernPdf !== session) return;
            pdfPage.value = page;
            pdfPage.max = count;
            pdfPages.textContent = (readerText("із ", "of ", "от ")) + count;
            pdfFit.value = fit;
            readingControls.hidden = false;
          },
          onFind(result) {
            if (lightbox.modernPdf === session) showModernMatches(session, openLink, file.href, result);
          },
          onRendered() {
            if (lightbox.modernPdf === session) fallback.hidden = true;
          }
        });
        session.viewer.find(session.query);
        return session.viewer.opened;
      }).catch((error) => {
        if (lightbox.modernPdf !== session) return;
        releaseModernPdf();
        const nativeFile = { ...file, search: session.query };
        if (error && (error.name === "InvalidPDFException" || error.name === "ResponseException")) {
          pdfSearch.hidden = true;
          showPdfLoadError();
          return;
        }
        const canEmbedNative = !isIOSPdfEnvironment() && navigator.pdfViewerEnabled !== false;
        const initialSearch = preparePdfSearch(nativeFile, lightbox, frame.parentNode, openLink, canEmbedNative);
        if (canEmbedNative) {
          loadPdfDocument(file.href, openLink.href, initialSearch);
        } else {
          fallbackTitle.textContent = readerText("Відкрийте PDF у браузері.", "Open the PDF in your browser.", "Отворете PDF файла в браузъра.");
        }
      });
      return true;
    }

    function showPdfLoadError() {
      fallbackTitle.textContent = readerText("Не вдалося завантажити PDF.", "Could not load the PDF.", "PDF файлът не можа да се зареди.");
      fallbackText.textContent = readerText("Файл недоступний або сервер повернув інший формат. Спробуйте відкрити його окремо чи завантажити.", "The file is unavailable or the response was not a PDF. Try opening it separately or downloading it.", "Файлът е недостъпен или не е в PDF формат. Отворете го отделно или го изтеглете.");
      fallback.hidden = false;
    }

    function showModernMatches(session, openLink, href, result) {
      searchControls.hidden = !result.total;
      searchPrev.disabled = result.total <= 1;
      searchNext.disabled = result.total <= 1;
      searchCount.textContent = result.current + (readerText(" із ", " of ", " от ")) + result.total;
      pdfSearchStatus.hidden = !!result.total || !session.query;
      pdfSearchStatus.textContent = result.hasText
        ? (readerText("Збігів: 0", "Matches: 0", "Съвпадения: 0"))
        : (readerText("Доступний для пошуку текст PDF відсутній.", "Searchable PDF text is unavailable.", "Документът няма достъпен текст за търсене."));
      openLink.href = getPdfPreviewHref(href, session.query, result.page);
    }

    function loadPdfDocument(href, previewHref, initialSearch) {
      const controller = window.AbortController ? new AbortController() : null;
      const documentState = { controller, previewHref, objectUrl: "" };
      lightbox.pdfDocument = documentState;
      fallbackTitle.textContent = readerText("Завантаження PDF…", "Loading PDF…", "Зареждане на PDF…");
      fallbackText.textContent = "";
      fallback.hidden = false;

      const options = controller ? { mode: "same-origin", signal: controller.signal } : { mode: "same-origin" };
      const source = getAbsoluteFileHref(String(href).split("#")[0]);
      fetch(source, options).then((response) => {
        const type = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
        if (response.status !== 200 || (type !== "application/pdf" && type !== "application/octet-stream")) {
          throw new Error("Unavailable PDF response");
        }
        return response.arrayBuffer();
      }).then(async (bytes) => {
        if (lightbox.pdfDocument !== documentState) {
          return;
        }
        const signature = new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 5));
        if (String.fromCharCode.apply(null, signature) !== "%PDF-") {
          throw new Error("Invalid PDF signature");
        }
        // An opening fragment can select a page. Keep the native frame stable after it mounts.
        if (initialSearch && lightbox.searchHitState.loading) {
          let timer;
          const deadline = new Promise((resolve) => {
            timer = window.setTimeout(resolve, 400);
          });
          await Promise.race([initialSearch, deadline]);
          window.clearTimeout(timer);
          if (lightbox.pdfDocument !== documentState) {
            return;
          }
        }
        documentState.objectUrl = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
        const fragment = new URL(documentState.previewHref, window.location.href).hash;
        replacePreviewFrame(documentState.objectUrl + fragment);
        fallback.hidden = true;
      }).catch(() => {
        if (lightbox.pdfDocument !== documentState) {
          return;
        }
        showPdfLoadError();
      });
    }

    function pdfPattern(term) {
      return term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        .replace(/['’ʼ]/g, "['’ʼ]")
        .replace(/[-‐‑‒–—]/g, "[-‐‑‒–—]")
        .replace(/\s+/g, "\\s+");
    }

    function findPdfHits(pages, search) {
      const quoted = /^["“«][\s\S]+["”»]$/.test(search);
      const phrase = quoted ? search.slice(1, -1).trim() : search;
      if (!phrase) {
        return [];
      }

      function collect(pattern) {
        const hits = [];
        pages.forEach((text, index) => {
          if (!text) {
            return;
          }
          const matches = [];
          pattern.lastIndex = 0;
          let match;
          while ((match = pattern.exec(text))) {
            matches.push({ start: match.index, end: match.index + match[0].length, term: match[0] });
          }
          matches.forEach((range) => hits.push({ page: index + 1, text, matches, range }));
        });
        return hits;
      }

      const hits = collect(new RegExp(pdfPattern(phrase), "giu"));
      if (hits.length || quoted || !/\s/.test(phrase)) {
        return hits;
      }
      const words = phrase.split(/\s+/).filter((word) => word.length >= 3);
      return words.length ? collect(new RegExp(words.map(pdfPattern).join("|"), "giu")) : [];
    }

    function getPdfPages(index, state) {
      const url = new URL(state.href, window.location.href);
      if (index && index.documents && url.origin === window.location.origin) {
        const filesPath = new URL("files/", window.location.href).pathname;
        const pathname = decodeURIComponent(url.pathname);
        const key = pathname.startsWith(filesPath) ? "files/" + pathname.slice(filesPath.length) : pathname.slice(1);
        if (Array.isArray(index.documents[key])) {
          return index.documents[key];
        }
      }

      // Reuse the older excerpts when the full index is unavailable offline.
      const downloads = window.SiteDownloadsSearchIndex || {};
      const excerpts = state.file.pageSearch || (downloads[state.href] || {}).pageSearch;
      const pages = [];
      state.excerpts = true;
      if (Array.isArray(excerpts)) {
        excerpts.forEach((entry) => { pages[entry.page - 1] = entry.text; });
      }
      return pages;
    }

    function renderPdfHighlights(container, text, ranges, activeRange) {
      container.textContent = "";
      let position = 0;
      let activeMark = null;
      ranges.forEach((range) => {
        container.appendChild(document.createTextNode(text.slice(position, range.start)));
        const mark = document.createElement("mark");
        mark.textContent = text.slice(range.start, range.end);
        if (range === activeRange) {
          mark.setAttribute("aria-current", "true");
          activeMark = mark;
        }
        container.appendChild(mark);
        position = range.end;
      });
      container.appendChild(document.createTextNode(text.slice(position)));
      return activeMark;
    }

    function renderPdfSearch(state) {
      const hit = state.hits[state.index];
      const search = state.search;
      searchHit.hidden = !hit;
      searchContext.hidden = !hit;
      searchControls.hidden = !hit;
      pdfSearchStatus.hidden = !search;
      pdfSearchStatus.classList.toggle("is-quiet", !!hit && state.coverage === "complete" && state.canEmbed);
      if (state.loading) {
        pdfSearchStatus.textContent = readerText("Пошук у PDF…", "Searching PDF…", "Търсене в PDF…");
        return;
      }

      const messages = [];
      if (search && state.coverage === "unavailable") {
        messages.push(readerText("Доступний для пошуку текст PDF відсутній.", "Searchable PDF text is unavailable.", "Документът няма достъпен текст за търсене."));
      } else if (search) {
        messages.push((readerText("Збігів: ", "Matches: ", "Съвпадения: ")) + state.hits.length);
        if (state.coverage === "partial") {
          messages.push(readerText("Пошук охоплює доступну частину тексту.", "Only available text was searched.", "Търсенето обхвана само достъпния текст."));
        }
      }
      if (search && !state.canEmbed) {
        messages.push(readerText("Зовнішній переглядач може відкрити файл без підсвічування.", "Your PDF viewer may open the file without highlighting.", "Външният четец може да отвори файла без открояване на текста."));
      }
      pdfSearchStatus.textContent = messages.join(" ");

      if (hit) {
        searchPage.textContent = (readerText("сторінка ", "page ", "страница ")) + hit.page;
        const snippetStart = Math.max(0, hit.range.start - 72);
        const snippetEnd = Math.min(hit.text.length, hit.range.end + 96);
        const snippetRange = { start: hit.range.start - snippetStart, end: hit.range.end - snippetStart };
        renderPdfHighlights(searchSnippet, hit.text.slice(snippetStart, snippetEnd), [snippetRange], snippetRange);
        searchPrev.textContent = readerText("Назад", "Back", "Назад");
        searchNext.textContent = readerText("Далі", "Next", "Напред");
        searchPrev.setAttribute("aria-label", readerText("Попередній збіг", "Previous match", "Предишно съвпадение"));
        searchNext.setAttribute("aria-label", readerText("Наступний збіг", "Next match", "Следващо съвпадение"));
        searchCount.textContent = (state.index + 1) + (readerText(" із ", " of ", " от ")) + state.hits.length;
        searchPrev.disabled = state.hits.length === 1;
        searchNext.disabled = state.hits.length === 1;
        textSearchTitle.textContent = (readerText("Текст PDF, сторінка ", "PDF text, page ", "Текст от PDF, страница ")) + hit.page;
        const mark = renderPdfHighlights(textSearchBody, hit.text, hit.matches, hit.range);
        window.requestAnimationFrame(() => {
          if (mark && mark.isConnected) {
            textSearch.scrollTop += mark.getBoundingClientRect().top - textSearch.getBoundingClientRect().top - 32;
          }
        });
      }

      const nativeSearch = hit ? hit.range.term.toLowerCase() : state.coverage === "unavailable" ? search : "";
      const href = getPdfPreviewHref(state.href, nativeSearch, hit ? hit.page : state.file.page);
      state.openLink.href = href;
      if (state.canEmbed && lightbox.pdfDocument && !lightbox.pdfDocument.objectUrl) {
        lightbox.pdfDocument.previewHref = href;
      }
    }

    function searchPdf(query) {
      const state = lightbox.searchHitState;
      if (!state || state.owner.hidden) {
        return;
      }

      const search = String(query || "").trim();
      if (state.owner === lightbox && lightbox.modernPdf) {
        const session = lightbox.modernPdf;
        session.query = search;
        searchControls.hidden = true;
        pdfSearchStatus.classList.remove("is-quiet");
        pdfSearchStatus.hidden = !search;
        pdfSearchStatus.textContent = readerText("Пошук у PDF…", "Searching PDF…", "Търсене в PDF…");
        state.openLink.href = getPdfPreviewHref(state.href, search, state.file.page);
        if (session.viewer) session.viewer.find(search);
        return;
      }
      const request = {};
      state.request = request;
      state.search = search;
      state.hits = [];
      state.index = 0;
      state.loading = !!search;
      state.coverage = "";
      state.excerpts = false;
      renderPdfSearch(state);
      if (!search) {
        return;
      }

      return loadPdfTextIndex().then((index) => {
        if (state.owner.hidden || lightbox.searchHitState !== state || state.request !== request) {
          return;
        }
        const pages = getPdfPages(index, state);
        state.coverage = !pages.some(Boolean) ? "unavailable" :
          state.excerpts || pages.some((page) => !page) ? "partial" : "complete";
        state.hits = findPdfHits(pages, search);
        state.loading = false;
        renderPdfSearch(state);
      });
    }

    function preparePdfSearch(file, owner, container, openAction, canEmbed, deferSearch) {
      container.insertBefore(pdfSearch, container.querySelector("[data-document-frame]"));
      pdfSearch.hidden = false;
      searchContext.open = !canEmbed;
      searchContext.hidden = true;
      searchHit.hidden = true;
      searchControls.hidden = true;
      pdfSearchInput.value = file.search || "";
      pdfSearchInput.placeholder = readerText("Пошук у PDF", "Find in PDF", "Търсене в PDF");
      pdfSearchForm.querySelector("[data-document-pdf-search-label]").textContent = readerText("Пошук у PDF", "Find in PDF", "Търсене в PDF");
      pdfSearchForm.querySelector("[data-document-pdf-search-submit]").textContent = readerText("Знайти", "Find", "Намери");
      pdfSearchForm.querySelector("[data-document-pdf-search-clear]").textContent = readerText("Очистити", "Clear", "Изчисти");
      searchPrev.textContent = readerText("Назад", "Back", "Назад");
      searchNext.textContent = readerText("Далі", "Next", "Напред");
      searchPrev.setAttribute("aria-label", readerText("Попередній збіг", "Previous match", "Предишно съвпадение"));
      searchNext.setAttribute("aria-label", readerText("Наступний збіг", "Next match", "Следващо съвпадение"));
      pdfNativeNote.hidden = !canEmbed;
      pdfNativeNote.textContent = readerText("Щоб перейти до вибраної сторінки, натисніть «Відкрити окремо». Для переходу до слова скористайтеся пошуком у самому PDF.", "To jump to the selected page, choose Open separately. To locate a word in the PDF, use the viewer’s own search.", "За да отидете на избраната страница, изберете „Отвори отделно“. За да намерите дума, използвайте търсенето в самия PDF четец.");
      lightbox.searchHitState = { href: file.href, owner, openLink: openAction, canEmbed, file };
      if (!deferSearch) return searchPdf(pdfSearchInput.value);
    }

    function getStandalonePanelUi() {
      return standalonePanel.previewUi || {};
    }

    function resetStandaloneCopyState() {
      const panelUi = getStandalonePanelUi();

      if (standaloneCopy) {
        standaloneCopy.textContent =
          panelUi.pdfStandaloneCopy || "Скопіювати посилання";
      }

      if (standaloneCopyFallback) {
        standaloneCopyFallback.hidden = true;
      }

      if (standaloneCopyStatus) {
        standaloneCopyStatus.textContent = "";
      }

      if (standalonePanel.copyLabelTimer) {
        window.clearTimeout(standalonePanel.copyLabelTimer);
        standalonePanel.copyLabelTimer = 0;
      }
    }

    function closeStandalonePdfPanel(restoreFocus = true) {
      standalonePanel.hidden = true;
      document.body.classList.remove("pdf-standalone-open");
      resetStandaloneCopyState();

      standalonePanel.pdfFile = null;
      releaseModal(standalonePanel, restoreFocus);
    }

    function showStandaloneCopyFallback(href = "") {
      if (!standaloneCopyFallback || !standaloneCopyInput) {
        return;
      }

      standaloneCopyFallback.hidden = false;
      standaloneCopyInput.value = href;
      standaloneCopyInput.focus();
      standaloneCopyInput.select();

      if (typeof standaloneCopyInput.setSelectionRange === "function") {
        standaloneCopyInput.setSelectionRange(0, href.length);
      }
    }

    function markStandaloneLinkCopied() {
      const panelUi = getStandalonePanelUi();
      const copiedText = panelUi.pdfStandaloneCopied || "Посилання скопійовано";

      if (standaloneCopy) {
        standaloneCopy.textContent = copiedText;
      }

      if (standaloneCopyStatus) {
        standaloneCopyStatus.textContent = copiedText;
      }

      if (standalonePanel.copyLabelTimer) {
        window.clearTimeout(standalonePanel.copyLabelTimer);
      }

      standalonePanel.copyLabelTimer = window.setTimeout(() => {
        if (standaloneCopy) {
          standaloneCopy.textContent =
            panelUi.pdfStandaloneCopy || "Скопіювати посилання";
        }
      }, 1800);
    }

    function showStandalonePdfPanel(file = {}, returnFocus = null) {
      if (document.querySelector("[data-gallery-lightbox]:not([hidden])")) {
        return false;
      }
      const href = file.href || "#";
      const label =
        getLocalizedValue(file.label, "") ||
        href ||
        (previewUi.fileFallbackLabel || "Файл");
      const absoluteHref = getAbsoluteFileHref(href);

      standalonePanel.pdfFile = {
        href,
        absoluteHref,
        label
      };
      resetStandaloneCopyState();

      if (standaloneTitle) {
        standaloneTitle.textContent = file.label ? label : previewUi.pdfStandaloneTitle || previewUi.pdfOpen || "Відкрити PDF";
        standaloneTitle.insertAdjacentHTML("afterbegin", window.SiteDocumentIcons.getMarkup("PDF"));
      }

      if (standaloneText) {
        standaloneText.textContent =
          previewUi.pdfStandaloneText ||
          "Перегляд PDF у режимі додатка відкриється як окрема сторінка. Щоб повернутися на сайт, скористайтесь жестом Назад або закрийте перегляд і поверніться до додатка.";
      }

      if (standaloneOpen) {
        standaloneOpen.href = getPdfPreviewHref(href, file.search, file.page);
        standaloneOpen.textContent =
          previewUi.pdfStandaloneOpen || previewUi.pdfOpen || "Відкрити PDF";
      }

      standaloneDownload.hidden = !file.showDownload;
      standaloneDownload.href = href;
      standaloneDownload.textContent = previewUi.download || "Завантажити";

      if (standaloneShare) {
        standaloneShare.hidden = typeof navigator.share !== "function";
        standaloneShare.textContent =
          previewUi.pdfStandaloneShare || "Поділитися";
      }

      if (standaloneCopy) {
        standaloneCopy.textContent =
          previewUi.pdfStandaloneCopy || "Скопіювати посилання";
      }

      if (standaloneClose) {
        standaloneClose.setAttribute("aria-label", previewUi.pdfStandaloneClose || previewUi.close || "Закрити");
      }

      if (standaloneCopyLabel) {
        standaloneCopyLabel.textContent =
          previewUi.pdfStandaloneCopy || "Скопіювати посилання";
      }

      if (standaloneCopyInput) {
        standaloneCopyInput.value = absoluteHref;
        standaloneCopyInput.setAttribute(
          "aria-label",
          previewUi.pdfStandaloneCopy || "Скопіювати посилання"
        );
      }

      standalonePanel.hidden = false;
      openModal(standalonePanel, returnFocus, standaloneOpen, closeStandalonePdfPanel);
      preparePdfSearch({ ...file, href }, standalonePanel, standaloneTitle.parentNode, standaloneOpen, false);
      return true;
    }

    function showPreview(file = {}, returnFocus = null) {
      if (document.querySelector("[data-gallery-lightbox]:not([hidden])")) {
        return false;
      }
      const href = file.href || "#";
      const label =
        getLocalizedValue(file.label, "") ||
        href ||
        (previewUi.fileFallbackLabel || "Файл");
      const type = getDownloadFileType(file);
      lightbox.classList.toggle("is-pdf", type === "PDF");
      const previewHref = type === "PDF" ? getPdfPreviewHref(href, file.search, file.page) : href;

      if (title) {
        title.textContent = label;
      }

      if (filetype) {
        filetype.textContent = type;
        filetype.insertAdjacentHTML("afterbegin", window.SiteDocumentIcons.getMarkup(type));
      }

      if (openLink) {
        openLink.href = previewHref;
      }

      if (downloadLink) {
        downloadLink.href = href;
        downloadLink.setAttribute("download", "");
      }

      const useDirectPdfActions = shouldUseDirectPdfActions(type);

      if (openLink) {
        openLink.textContent = useDirectPdfActions
          ? previewUi.pdfOpen || previewUi.open || "Відкрити PDF"
          : previewUi.open || "Відкрити окремо";
      }

      if (fallbackTitle) {
        fallbackTitle.textContent =
          previewUi.unavailableTitle ||
          "Попередній перегляд у вікні сайту для цього формату недоступний.";
      }

      if (fallbackText) {
        fallbackText.textContent = useDirectPdfActions
          ? previewUi.pdfFallbackText ||
            "Перегляд PDF у цьому браузері може бути обмежений. Відкрийте файл окремо."
          : previewUi.unavailableText ||
            "Можна відкрити файл окремо або одразу завантажити його кнопкою вище.";
      }

      const canEmbed = !useDirectPdfActions && canPreviewDownloadFile(type);
      replacePreviewFrame(canEmbed && type !== "PDF" ? previewHref : "");
      releasePdfDocument();
      releaseModernPdf();
      fallback.hidden = canEmbed;

      lightbox.hidden = false;
      openModal(lightbox, returnFocus, closeButton, closeLightbox);
      if (type === "PDF") {
        const frame = lightbox.querySelector("[data-document-frame]");
        const pdfFile = { ...file, href };
        if (!canEmbed || !startModernPdf(pdfFile, frame, openLink)) {
          const initialSearch = preparePdfSearch(pdfFile, lightbox, frame.parentNode, openLink, canEmbed);
          if (canEmbed) loadPdfDocument(href, openLink.href, initialSearch);
        }
      } else {
        pdfSearch.hidden = true;
        lightbox.searchHitState = null;
      }
      return true;
    }

    function showPdfPreview(file, returnFocus) {
      return shouldUseStandalonePdfPanel("PDF")
        ? showStandalonePdfPanel(file, returnFocus)
        : showPreview({ ...file, type: "PDF" }, returnFocus);
    }

    function ensureVideoDialog() {
      const existing = document.querySelector("[data-video-lightbox]");
      if (existing) {
        return existing;
      }

      const dialog = document.createElement("div");
      dialog.className = "gallery-lightbox document-lightbox video-preview";
      dialog.hidden = true;
      dialog.setAttribute("data-video-lightbox", "");
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");
      dialog.setAttribute("aria-labelledby", "video-preview-title");
      dialog.innerHTML = `
        <div class="lightbox-stage document-lightbox-stage video-preview-stage">
          <div class="video-preview-toolbar">
            <div class="video-preview-heading">
              <h2 id="video-preview-title" data-video-preview-title></h2>
            </div>
            <div class="video-preview-actions">
              <button class="modal-close-button" type="button" data-video-preview-close>${closeIcon}</button>
              <a class="video-preview-control video-preview-youtube" target="_blank" rel="noopener noreferrer" data-video-preview-external>
                <svg width="20" height="16" viewBox="0 0 20 16" aria-hidden="true" focusable="false">
                  <path fill="currentColor" fill-rule="evenodd" d="M4 0h12a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4Zm4 4v8l6-4-6-4Z"/>
                </svg>
                <span data-video-preview-external-label></span>
              </a>
            </div>
          </div>
          <div class="video-preview-media" data-video-preview-media></div>
        </div>
        <span class="document-lightbox-focus-end" tabindex="0" data-document-focus-end></span>
      `;
      const media = dialog.querySelector("[data-video-preview-media]");
      const heading = dialog.querySelector("[data-video-preview-title]");
      let headingWidth = 0;

      function fitTitle(force = false) {
        if (dialog.hidden || (!force && headingWidth === heading.clientWidth)) {
          return;
        }
        headingWidth = heading.clientWidth;
        heading.classList.remove("is-compact");
        const lineHeight = parseFloat(window.getComputedStyle(heading).lineHeight);
        heading.classList.toggle("is-compact", heading.offsetHeight > lineHeight * 3 + 1);
      }

      if (window.ResizeObserver) {
        const observer = new ResizeObserver(() => fitTitle());
        observer.observe(heading);
      } else {
        window.addEventListener("resize", () => fitTitle());
      }

      dialog.fitVideoTitle = () => {
        fitTitle(true);
        if (document.fonts && document.fonts.status === "loading") {
          document.fonts.ready.then(() => fitTitle(true));
        }
      };

      function close(restoreFocus = true) {
        if (dialog.hidden) {
          return;
        }
        media.textContent = "";
        dialog.hidden = true;
        document.body.classList.remove("lightbox-open");
        releaseModal(dialog, restoreFocus);
        const onClose = dialog.onPreviewClose;
        dialog.onPreviewClose = null;
        if (onClose) {
          onClose();
        }
      }

      dialog.closeVideoPreview = close;
      dialog.querySelector("[data-video-preview-close]").addEventListener("click", () => close());
      dialog.querySelector("[data-document-focus-end]").addEventListener("focus", () => focusElement(getModalControls()[0]));
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) {
          close();
        }
      });
      window.addEventListener("hashchange", () => close(false));
      document.body.appendChild(dialog);
      return dialog;
    }

    function createVideoPoster(href, thumbnail, label) {
      const poster = document.createElement("a");
      poster.className = "video-preview-poster";
      poster.href = href;
      poster.target = "_blank";
      poster.rel = "noopener noreferrer";
      poster.setAttribute("aria-label", label);
      poster.innerHTML = window.SiteUtils.youtubePlayIcon;

      if (window.SiteUtils.isSafeUrl(thumbnail)) {
        const cover = document.createElement("img");
        cover.alt = "";
        cover.addEventListener("error", () => cover.remove());
        cover.src = thumbnail;
        poster.insertBefore(cover, poster.firstChild);
      }

      return poster;
    }

    function showVideoPreview({ id, label, thumbnail, onClose } = {}, returnFocus = null) {
      if (!window.SiteUtils.isYouTubeVideoId(id) || document.querySelector("[data-gallery-lightbox]:not([hidden])")) {
        return false;
      }

      const dialog = ensureVideoDialog();
      const trigger = returnFocus || modal.trigger || document.activeElement;
      dialog.closeVideoPreview(false);
      dialog.onPreviewClose = onClose;

      const locale = String(site.currentLocale || document.documentElement.lang).toLowerCase().split(/[-_]/)[0];
      const playerLocale = ["en", "bg"].includes(locale) ? locale : "uk";
      const videoTitle = label || "YouTube";
      const externalLabel = readerText("Відкрити на YouTube", "Open on YouTube", "Отвори в YouTube");
      const open = dialog.querySelector("[data-video-preview-external]");
      const close = dialog.querySelector("[data-video-preview-close]");
      dialog.querySelector("[data-video-preview-title]").textContent = videoTitle;
      open.href = `https://www.youtube.com/watch?v=${id}`;
      open.querySelector("[data-video-preview-external-label]").textContent = externalLabel;
      open.setAttribute("aria-label", externalLabel);
      open.title = externalLabel;
      close.setAttribute("aria-label", readerText("Закрити", "Close", "Затвори"));

      const media = dialog.querySelector("[data-video-preview-media]");
      if (document.documentElement.classList.contains("no-modern-effects")) {
        media.appendChild(createVideoPoster(open.href, thumbnail, `${externalLabel} — ${videoTitle}`));
      } else {
        const player = document.createElement("iframe");
        player.title = `YouTube — ${videoTitle}`;
        player.setAttribute("allowfullscreen", "");
        player.setAttribute("allow", "encrypted-media; fullscreen");
        player.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
        player.src = `https://www.youtube.com/embed/${id}?autoplay=0&playsinline=1&controls=1&fs=1&hl=${playerLocale}`;
        media.appendChild(player);
      }
      dialog.hidden = false;
      dialog.fitVideoTitle();
      dialog.scrollTop = 0;
      openModal(dialog, trigger, close, dialog.closeVideoPreview);
      return true;
    }

    function movePdfSearchHit(direction) {
      const state = lightbox.searchHitState;
      if (state && state.owner === lightbox && lightbox.modernPdf && lightbox.modernPdf.viewer) {
        lightbox.modernPdf.viewer.find(lightbox.modernPdf.query, direction);
        return;
      }
      if (!state || !state.hits.length) {
        return;
      }
      const count = state.hits.length;
      state.index = (state.index + direction + count) % count;
      renderPdfSearch(state);
    }

    if (lightbox.dataset.bound !== "true") {
      closeButton.addEventListener("click", () => closeLightbox());
      focusEnd.addEventListener("focus", () => focusElement(getModalControls()[0]));

      pdfSearchForm.addEventListener("submit", (event) => {
        event.preventDefault();
        searchPdf(pdfSearchInput.value);
      });
      pdfSearchForm.querySelector("[data-document-pdf-search-clear]").addEventListener("click", () => {
        pdfSearchInput.value = "";
        searchPdf("");
        focusElement(pdfSearchInput);
      });
      searchPrev.addEventListener("click", () => movePdfSearchHit(-1));
      searchNext.addEventListener("click", () => movePdfSearchHit(1));
      pdfPage.addEventListener("change", () => {
        const session = lightbox.modernPdf;
        if (session && session.viewer) session.viewer.page(parseInt(pdfPage.value, 10));
      });
      pdfPage.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          const session = lightbox.modernPdf;
          if (session && session.viewer) session.viewer.page(parseInt(pdfPage.value, 10));
        }
      });
      pdfFit.addEventListener("change", () => {
        const session = lightbox.modernPdf;
        if (session && session.viewer) session.viewer.scale(pdfFit.value);
      });
      readingControls.querySelectorAll("[data-pdf-scale]").forEach((button) => {
        button.addEventListener("click", () => {
          const session = lightbox.modernPdf;
          if (session && session.viewer) session.viewer.scale(button.dataset.pdfScale);
        });
      });
      searchContext.addEventListener("toggle", () => {
        const state = lightbox.searchHitState;
        if (searchContext.open && state && state.hits.length) {
          renderPdfSearch(state);
        }
      });

      lightbox.addEventListener("click", (event) => {
        if (event.target === lightbox) {
          closeLightbox();
        }
      });

      document.addEventListener("keydown", (event) => {
        if (!modal.active) {
          return;
        }
        if (event.key === "Escape") {
          event.preventDefault();
          modal.close();
        } else if (event.key === "Tab") {
          const controls = getModalControls();
          const first = controls[0];
          const last = controls[controls.length - 1];
          const active = document.activeElement;
          if (first && (!modal.active.contains(active) || (event.shiftKey ? active === first : active === last))) {
            event.preventDefault();
            focusElement(event.shiftKey ? last : first);
          }
        }
      });

      document.addEventListener("focusin", (event) => {
        if (modal.active && !modal.active.contains(event.target)) {
          focusElement(getModalControls()[0]);
        }
      });

      window.addEventListener("pagehide", () => {
        if (modal.active) {
          modal.close(false);
        }
      });

      lightbox.dataset.bound = "true";
    }

    if (standalonePanel.dataset.bound !== "true") {
      standalonePanel.addEventListener("click", (event) => {
        if (event.target === standalonePanel) {
          closeStandalonePdfPanel();
        }
      });

      standaloneOpen && standaloneOpen.addEventListener("click", () => closeStandalonePdfPanel());

      standaloneShare && standaloneShare.addEventListener("click", () => {
        const file = standalonePanel.pdfFile;
        const panelUi = getStandalonePanelUi();

        if (!file || typeof navigator.share !== "function") {
          return;
        }

        try {
          const sharePromise = navigator.share({
            title: file.label || panelUi.pdfStandaloneTitle || "PDF",
            text: file.label || panelUi.pdfStandaloneTitle || "PDF",
            url: file.absoluteHref || file.href
          });

          sharePromise && sharePromise.then(null, () => {
            // The share sheet can be cancelled without changing the page.
          });
        } catch (error) {
          // Keep the panel available if sharing is blocked.
        }
      });

      standaloneCopy && standaloneCopy.addEventListener("click", () => {
        const file = standalonePanel.pdfFile;
        const href = file && (file.absoluteHref || file.href);

        if (!href) {
          return;
        }

        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          try {
            navigator.clipboard.writeText(href).then(
              markStandaloneLinkCopied,
              () => showStandaloneCopyFallback(href)
            );
          } catch (error) {
            showStandaloneCopyFallback(href);
          }
          return;
        }

        showStandaloneCopyFallback(href);
      });

      standaloneClose && standaloneClose.addEventListener("click", () => {
        closeStandalonePdfPanel();
      });

      standalonePanel.dataset.bound = "true";
    }

    lightbox.showPreview = showPreview;
    lightbox.showPdfPreview = showPdfPreview;
    lightbox.showStandalonePdfPanel = showStandalonePdfPanel;
    lightbox.showVideoPreview = showVideoPreview;
    return lightbox;
  }

  window.SiteDocumentLightbox = {
    canPreviewDownloadFile,
    shouldUseDirectPdfActions,
    shouldUseStandalonePdfPanel,
    ensure: ensureDocumentLightbox
  };
})();
