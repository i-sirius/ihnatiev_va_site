const CACHE_NAME = "ihnatiev-site-v0.7.85d.301126";
const APP_SHELL = [
  "./",
  "./index.html",
  "./activity1.html",
  "./activity2.html",
  "./activity3.html",
  "./downloads.html",
  "./search.html",
  "./contact.html",
  "./menu.html",
  "./css/theme.css",
  "./css/base.css",
  "./css/layout.css",
  "./css/components.css",
  "./css/content.css",
  "./css/activity.css",
  "./css/gallery.css",
  "./css/video.css",
  "./css/audio.css",
  "./css/document-lightbox.css",
  "./css/downloads.css",
  "./css/search.css",
  "./css/contact.css",
  "./css/app-update.css",
  "./css/effects.css",
  "./css/header.css",
  "./css/accessibility.css",
  "./css/responsive.css",
  "./css/styles.css",
  "./config.js",
  "./js/preferences.js",
  "./files/content/home.json",
  "./files/content/activities.json",
  "./files/content/pages.json",
  "./files/content/publications.json",
  "./files/content/social-links.json",
  "./files/content/audio.json",
  "./js/site-utils.js",
  "./js/gallery-lightbox.js",
  "./js/gallery-renderer.js",
  "./js/document-lightbox.js",
  "./js/downloads-renderer.js",
  "./js/site-search.js",
  "./js/content-loader.js",
  "./js/youtube-feed.js",
  "./files/content/video-index.json",
  "./js/mobile-navigation.js",
  "./js/contact-page.js",
  "./js/visitor-counter.js",
  "./js/liquid-effects.js",
  "./js/social-icons.js",
  "./js/header-ui.js",
  "./js/page-content.js",
  "./js/audio-content.js",
  "./js/app-update.js",
  "./js/menu-loader.js",
  "./app.js",
  "./manifest.webmanifest",
  "./icons/favicon.ico",
  "./icons/favicon-light-16.png",
  "./icons/favicon-light-32.png",
  "./icons/favicon-light-48.png",
  "./icons/favicon-dark-16.png",
  "./icons/favicon-dark-32.png",
  "./icons/favicon-dark-48.png",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
  "./files/media/logo-light.png",
  "./files/media/logo-dark.png",
  "./files/media/about-me-photo-2026-09.jpg"
];

// Release hashes cover immutable app-shell files. CMS content can change independently.
const SHELL_HASHES = {
  "./": "6044140f26dd0c4dc24105393ec0ef066d4d6a1f36bc53d1b81b24c695182b0f",
  "./index.html": "6044140f26dd0c4dc24105393ec0ef066d4d6a1f36bc53d1b81b24c695182b0f",
  "./activity1.html": "970360740ecd3627b4024598b8cf6e2ff9b4aec5d0c3d2eff951bda9a81d2343",
  "./activity2.html": "f7e9eb19ae9a3ea723d3fd5f9f2f9e17fbd1c2f4bb670ece8551d1d316a6dcb2",
  "./activity3.html": "697b5cfe18767a4e5116ddde5b6ad6021ff5c0e63b0c662cc06e10da20c4978c",
  "./downloads.html": "0f2d7675595f93de856be270c1dd22815d2e886299fc662393b3a3b913e35049",
  "./search.html": "948ead2da3464f20fae35b329eacf3a3a444705e30e8b7bd462c6f04942e267a",
  "./contact.html": "6d008184d070ae88c573a39c881c43b7798eef01485a4d392d5ed54fdcb6002d",
  "./menu.html": "cf62981dd8953fb1f6a92f812357633c2976cf4fbf44a630ee4cbfebb7b6bac1",
  "./css/theme.css": "91612956ada39f0f4c1917e5b415460b4f022cab65b4f755f100af524df7c3c5",
  "./css/base.css": "7411c78b57bba4228c1076bcb88630ffbc89bfb046806804653bd67e82c7ed09",
  "./css/layout.css": "86517d2a7e44bad732942f44c039d43e9204f56276ae88ded69ee60685974b20",
  "./css/components.css": "cdb621ab320662acafeff37f41e9bf2220f9c839165d62d4e55bb5812b8e7e1d",
  "./css/content.css": "e28471b8f4b5a2f46f80710945f7c7c2b4c9ca089ad5576fa0a2a2cadcf29bb7",
  "./css/activity.css": "f44d82ebfe3186cac6d918a74b112e159907ffb2d81f3ffaf7b112113c30be15",
  "./css/gallery.css": "483304741c0058be4243832a8328a9fea2d1a30affdc195aa3456b1f49d457ec",
  "./css/video.css": "aead1ace60c961f29d6e1a7fd76f373531a238253fe04b0ef805e2a8232123fa",
  "./css/audio.css": "a913d4130751f492169c74b567692ebe022f5799aa00f8e1d742ff53db1aa1c7",
  "./css/document-lightbox.css": "1e4cc3273993c4d8284570dc0dbfeb24aaa326c24e42806d43130368d3f6ed65",
  "./css/downloads.css": "38205cc653154d902ef48384d816c8aa46066e27ef0198c5bf210bac73562a0d",
  "./css/search.css": "42c1e00c1ff3528cf3bbf15bb94e544597f655fe670359b8fc5b08d10c4be541",
  "./css/contact.css": "1dc7d5ccaa8380c143551434dd9014f70f4d036f7ea455e10867e6e43e1d7260",
  "./css/app-update.css": "323c52da766c7446d1a54d5523ae62abd1c6370a1209356f9716968f1078475a",
  "./css/effects.css": "1555325414f6089e730706069e76c953ead59aadb7395d5ec6bf612c7a4f481e",
  "./css/header.css": "b0b0ca52d941bd71f09a8765e379c4722dd57e39594bee9d597087edc55b815a",
  "./css/accessibility.css": "39935d77b803a35bdcf886f7d52e50346b0ca5da1178f068f46984ad136d7e42",
  "./css/responsive.css": "aa664c4c4209bcf9264831bc5f6ca10a87d19ecb6eafca806b5369cf1a4893cb",
  "./css/styles.css": "ec9fbfc53629216f3fb3fbf8aa8fea21fe5a0706424db443ca13b27670c1d499",
  "./config.js": "c3a5c5ac7075d82fe01526388667662c002ba723e6c3eb94181a47a52f6f51ee",
  "./js/preferences.js": "c336908850107f6c8fafd6c0045bae64b86a9efad3ff2302e56e44d20c969160",
  "./js/site-utils.js": "191db4246a9bd1cd5c237d6a46be284fa1b146b9a551515fa65c02cd7bb66652",
  "./js/gallery-lightbox.js": "8123f41b7d272f4094bfa5af94fb3c34b5a50b45f78b58352c56eed732bc1cd2",
  "./js/gallery-renderer.js": "7566f8c810334313b377cc1d06b18f18920a8ecfc75f56b78a60a266a2efca4c",
  "./js/document-lightbox.js": "f9304ef7fa2df3316ecef1c8fc02a11a86986c7943707b8e25b8c1502891a1d3",
  "./js/downloads-renderer.js": "e0c46d3535a76f93e661f79601dcca0cab4f77193a577c4ec447f8dbcc8ae7d1",
  "./js/site-search.js": "551774461a7bf0bc8ec19329bf6acbe4b3c9b816e9e15a22d1c0d6861431078d",
  "./js/content-loader.js": "91e017de2d4346f6453d3d71f0f41d7ffbb6f95568bd5cb193fccb4a6f48d04b",
  "./js/youtube-feed.js": "148ae9ceb48f89c07337e042481c04f848aa8a0631b498c39e829aaa5c257791",
  "./js/mobile-navigation.js": "e305760f8c4c418819e59d6706b43f16e561c7bd96fb8b732515295bbdb31b2e",
  "./js/contact-page.js": "2cd6af746d1f0c6471977d9d4d3e0baa5f49c2dc6c1418ffb1f503b1e8f8dd85",
  "./js/visitor-counter.js": "0d5af45a2f7ee5d324a77bcfd6c6f4ecffa9321a75eb61d73e42ead5178512bc",
  "./js/liquid-effects.js": "a3d8cfb34cf1b6ac4b35efcca2fd29acba08697278e8333417779ff310ef1a26",
  "./js/social-icons.js": "4e0dab1d0e90cfb67e880e06d6aa11f6436ba3aabd4c8d1e1200c43d172dab1c",
  "./js/header-ui.js": "0b7c2c115cf55013533b678cf2f80bc2943620b8b6000cdccffabc3112fce177",
  "./js/page-content.js": "14b4d259241e2ddc3ef9663b2a25f3b79839b68fa386b6a469bee8e7331dfc29",
  "./js/audio-content.js": "013187cc7c19e02d3060c1e5b73b0ba45f026735618d26d1b787428046b52016",
  "./js/app-update.js": "e37c4470033893dcac398e2343e659e9b46238b4965acc42609639bcaae9cf60",
  "./js/menu-loader.js": "c6305b54d030aba718566e1c5e04c364c3c16eaf29c7e29b5a696926161e542b",
  "./app.js": "3df88da654ba916beedacb9d607f29e155316cd8b99cc50b07aa962a1c83f4e7",
  "./manifest.webmanifest": "68266ed0a55e3ee4fdffc8d7e30450c9d4b1c69db9269771d33aa88934413e8b"
};

function shellContentType(path) {
  if (path.endsWith(".js")) return /^(?:text|application)\/(?:javascript|ecmascript)$/;
  if (path.endsWith(".css")) return /^text\/css$/;
  if (path.endsWith(".json") || path.endsWith(".webmanifest")) return /^application\/(?:json|manifest\+json)$/;
  if (path.endsWith(".html") || path.endsWith("/")) return /^text\/html$/;
  return /^image\//;
}

async function fetchShellEntry(path) {
  const canonical = new URL(path, self.registration.scope);
  const source = new URL(canonical.href);
  source.searchParams.set("app-shell", CACHE_NAME);
  const response = await fetch(new Request(source.href, { cache: "reload", mode: "same-origin" }));
  const type = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (response.status !== 200 || !shellContentType(canonical.pathname).test(type)) {
    throw new Error("Invalid app-shell response: " + path);
  }
  const expected = SHELL_HASHES[path];
  if (expected) {
    const text = (await response.clone().text()).replace(/^\uFEFF+/, "").replace(/\r\n/g, "\n");
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    const actual = Array.from(new Uint8Array(digest), (byte) => ("0" + byte.toString(16)).slice(-2)).join("");
    if (actual !== expected) throw new Error("Mismatched app-shell release: " + path);
  } else if (path.endsWith(".json")) {
    await response.clone().json();
  }
  return [canonical.href, response];
}

async function installAppShell() {
  const entries = await Promise.all(APP_SHELL.map(fetchShellEntry));
  const alreadyExists = await caches.has(CACHE_NAME);
  const cache = await caches.open(CACHE_NAME);
  try {
    const failures = await Promise.all(entries.map(([url, response]) =>
      cache.put(url, response).then(() => null, (error) => error)
    ));
    const failure = failures.find(Boolean);
    if (failure) throw failure;
  } catch (error) {
    if (!alreadyExists) await caches.delete(CACHE_NAME);
    throw error;
  }
}

function isPdfViewerAsset(requestUrl) {
  const path = requestUrl.pathname;
  return path === "/js/pdf-viewer.mjs" || (
    path.startsWith("/files/vendor/pdfjs-") && /\.(?:mjs|js|css|json|svg|bcmap|pfb|ttf|wasm|icc|ftl)$/i.test(path)
  );
}

function isCacheableAsset(requestUrl) {
  return /\.(?:css|js|json|png|jpg|jpeg|webp|gif|svg|ico|woff2?|ttf|otf)$/i.test(requestUrl.pathname);
}

function isPdfViewerResponse(response) {
  return response && response.status === 200 &&
    !/^text\/html\b/i.test(response.headers.get("content-type") || "") &&
    (!response.redirected || new URL(response.url).origin === self.location.origin);
}

function isNetworkFirstContent(requestUrl) {
  return (
    /\.json$/i.test(requestUrl.pathname) && (
      requestUrl.pathname.indexOf("/files/content/") === 0 ||
      requestUrl.pathname.indexOf("/files/search/") === 0 ||
      requestUrl.pathname.indexOf("/files/downloads/") === 0
    )
  );
}

async function getPinnedShellEntry(path) {
  try {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(new URL(path, self.registration.scope).href);
    if (cached) return cached;
  } catch (error) {
    // A blocked or evicted cache can still use the verified network response.
  }
  const entry = await fetchShellEntry(path);
  return entry[1];
}

self.addEventListener("install", (event) => {
  // Updates wait for the existing Refresh handshake before taking control.
  event.waitUntil(installAppShell());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith("ihnatiev-site-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

async function matchCachedResponse(request) {
  try {
    return await caches.match(request);
  } catch {
    return undefined;
  }
}

// Cache failures (for example, full storage) must not break a successful request.
async function cacheSuccessfulResponse(request, response) {
  if (!response.ok || response.status === 206) {
    return;
  }
  try {
    const copy = response.clone();
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, copy);
  } catch {
    // The network response remains usable even when storage is unavailable.
  }
}

function isFullPdfResponse(response) {
  if (!response || response.status !== 200) {
    return false;
  }
  if (response.redirected && new URL(response.url).origin !== self.location.origin) {
    return false;
  }
  const type = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  return type === "application/pdf" || type === "application/octet-stream";
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.headers.has("range")) {
    return;
  }

  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin) {
    return;
  }

  const scope = self.registration.scope;
  if (request.url.indexOf(scope) === 0) {
    const shellPath = "./" + request.url.slice(scope.length).split(/[?#]/)[0];
    if (SHELL_HASHES[shellPath]) {
      event.respondWith(getPinnedShellEntry(shellPath).catch(() => Response.error()));
      return;
    }
  }

  const isNavigation = request.mode === "navigate";
  const isPdf = /\.pdf$/i.test(requestUrl.pathname);
  const isViewerAsset = isPdfViewerAsset(requestUrl);
  const isContent = isNetworkFirstContent(requestUrl);
  const canUseAppShell = isNavigation && request.destination === "document" && !isPdf && !isViewerAsset;
  if (!isNavigation && !isPdf && !isViewerAsset && !isCacheableAsset(requestUrl)) {
    return;
  }

  if (isViewerAsset) {
    event.respondWith((async () => {
      const cached = await matchCachedResponse(request);
      if (isPdfViewerResponse(cached)) return cached;
      const response = await fetch(request);
      if (!isPdfViewerResponse(response)) {
        return new Response(null, { status: response.status >= 400 ? response.status : 502 });
      }
      event.waitUntil(cacheSuccessfulResponse(request, response));
      return response;
    })());
    return;
  }

  if (isNavigation || isPdf || isContent) {
    event.respondWith((async () => {
      const getCachedFile = async () => {
        const cached = await matchCachedResponse(request);
        return isPdf && !isFullPdfResponse(cached) ? undefined : cached;
      };

      try {
        const response = await fetch(request, isContent ? { cache: "no-cache" } : undefined);
        if (isPdf && !isFullPdfResponse(response)) {
          return (await getCachedFile()) || new Response(null, { status: response.status >= 400 ? response.status : 502 });
        }
        if (!response.ok) {
          return (await getCachedFile()) || response;
        }
        if (isContent && !/^application\/json\b/i.test(response.headers.get("content-type") || "")) {
          return (await getCachedFile()) || new Response(null, { status: 502 });
        }
        if (isPdf) {
          event.waitUntil(cacheSuccessfulResponse(request, response));
        } else {
          await cacheSuccessfulResponse(request, response);
        }
        return response;
      } catch {
        const cachedResponse = await getCachedFile();
        if (cachedResponse) {
          return cachedResponse;
        }
        return (canUseAppShell && await matchCachedResponse("./index.html")) || Response.error();
      }
    })());
    return;
  }

  const cachedResponsePromise = matchCachedResponse(request);
  const networkFetch = fetch(request)
    .then(async (response) => {
      if (!response.ok) {
        return (await cachedResponsePromise) || response;
      }
      await cacheSuccessfulResponse(request, response);
      return response;
    })
    .catch(async () => (await cachedResponsePromise) || Response.error());

  // Keep background refresh alive after a cached response has been returned.
  event.waitUntil(networkFetch.then(() => {}));
  event.respondWith(cachedResponsePromise.then((cachedResponse) => cachedResponse || networkFetch));
});
