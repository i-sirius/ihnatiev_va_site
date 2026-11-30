const vendor = new URL("../files/vendor/pdfjs-6.5.438/", import.meta.url);
const asset = (path) => new URL(path, vendor).href;
const locale = document.createElement("link");
locale.type = "application/l10n";
locale.href = asset("l10n/locale.json");
document.head.append(locale);

// The distributed viewer layer consumes the matching core module's global.
window.sitePdfViewer = import(asset("build/pdf.min.mjs")).then(async (core) => {
  const { PDFViewer, PDFLinkService, EventBus, PDFFindController, FindState, GenericL10n } =
    await import(asset("web/pdf_viewer.mjs"));
  core.GlobalWorkerOptions.workerSrc = asset("build/pdf.worker.min.mjs");

  return function openPdf({ url, host, language, page, onFind, onPage, onRendered }) {
    const lifecycle = new AbortController();
    const signal = lifecycle.signal;
    const eventBus = new EventBus();
    const linkService = new PDFLinkService({ eventBus });
    const pagesWithText = new Set();
    class FindController extends PDFFindController {
      match(query, content, pageIndex) {
        if (content.trim()) {
          pagesWithText.add(pageIndex);
        }
        return super.match(query, content, pageIndex);
      }
    }
    const findController = new FindController({ eventBus, linkService, updateMatchesCountOnProgress: false });
    const container = host.firstElementChild;
    const l10n = new GenericL10n(language === "en" ? "en-us" : language);
    const viewer = new PDFViewer({
      container,
      eventBus,
      linkService,
      findController,
      l10n,
      abortSignal: signal,
      annotationMode: core.AnnotationMode.DISABLE,
      annotationEditorMode: core.AnnotationEditorType.DISABLE,
      maxCanvasPixels: 8388608
    });
    linkService.setViewer(viewer);
    const loading = core.getDocument({
      url,
      cMapUrl: asset("cmaps/"),
      cMapPacked: true,
      standardFontDataUrl: asset("standard_fonts/"),
      wasmUrl: asset("wasm/"),
      iccUrl: asset("iccs/"),
      enableXfa: false,
      isEvalSupported: false
    });
    let query = "";
    let ready = false;
    let reportedPage = false;
    let fit = "page-fit";
    let manualFit = false;

    function applyFit() {
      if (!manualFit) fit = host.clientWidth < 700 ? "page-width" : "page-fit";
      viewer.currentScaleValue = fit;
    }

    const resize = new ResizeObserver(() => {
      if (ready && fit !== "custom") {
        applyFit();
        onPage(viewer.currentPageNumber, viewer.pagesCount, fit);
      }
    });
    resize.observe(container);

    function dispatchFind(direction = 0) {
      if (!ready) return;
      eventBus.dispatch("find", {
        source: viewer,
        type: direction ? "again" : "",
        query,
        highlightAll: true,
        findPrevious: direction < 0,
        caseSensitive: false,
        entireWord: false,
        matchDiacritics: false
      });
    }

    function reportMatches({ matchesCount, state, rawQuery }) {
      if (!query || (rawQuery != null && rawQuery !== query) || state === FindState.PENDING) return;
      onFind({
        current: matchesCount.current,
        total: matchesCount.total,
        page: findController.selected.pageIdx + 1,
        hasText: pagesWithText.size > 0
      });
    }

    eventBus.on("updatefindmatchescount", reportMatches, { signal });
    eventBus.on("updatefindcontrolstate", reportMatches, { signal });
    eventBus.on("pagesinit", () => {
      ready = true;
      applyFit();
      if (page) viewer.currentPageNumber = Math.max(1, Math.min(viewer.pagesCount, page));
      onPage(viewer.currentPageNumber, viewer.pagesCount, fit);
      dispatchFind();
    }, { signal });
    eventBus.on("pagechanging", ({ pageNumber }) => onPage(pageNumber, viewer.pagesCount, fit), { signal });
    eventBus.on("pagerendered", ({ error, cssTransform }) => {
      if (error || cssTransform || reportedPage) return;
      reportedPage = true;
      onRendered();
    }, { signal });

    const opened = loading.promise.then((pdf) => {
      if (signal.aborted) return;
      linkService.setDocument(pdf);
      viewer.setDocument(pdf);
      return viewer.firstPagePromise;
    });

    return {
      opened,
      find(value, direction) {
        query = value.trim().replace(/^[«“"](.+)[»”"]$/u, "$1");
        dispatchFind(direction);
        if (!query) eventBus.dispatch("findbarclose", { source: viewer });
      },
      page(value) {
        if (!ready) return;
        viewer.currentPageNumber = Math.max(1, Math.min(viewer.pagesCount, value || viewer.currentPageNumber));
        onPage(viewer.currentPageNumber, viewer.pagesCount, fit);
      },
      scale(value) {
        if (!ready) return;
        manualFit = true;
        if (value === "in" || value === "out") {
          fit = "custom";
          if (value === "in") viewer.increaseScale();
          else viewer.decreaseScale();
        } else {
          fit = value;
          viewer.currentScaleValue = fit;
        }
        onPage(viewer.currentPageNumber, viewer.pagesCount, fit);
      },
      destroy() {
        resize.disconnect();
        lifecycle.abort();
        viewer.setDocument(null);
        linkService.setDocument(null);
        return Promise.all([loading.destroy(), l10n.destroy()]);
      }
    };
  };
});
