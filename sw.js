const CACHE_NAME = "ihnatiev-site-v0.7.85a.291126";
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
  "./": "70d0deccb056bd3115df6d1a0bad6a3932da6b914d52cd43fd36feb19b43cba2",
  "./index.html": "70d0deccb056bd3115df6d1a0bad6a3932da6b914d52cd43fd36feb19b43cba2",
  "./activity1.html": "d3db57880264cb95a30eb796104c7dcd747bcc8e3c6e9d8725c1f26ccc7b9257",
  "./activity2.html": "ef6fe99a3401265749dc423464f25cb9ffe56068a31a17659da431a95dbb9a9f",
  "./activity3.html": "0e9b3f0ee4a69b81c3720219b6ff111edd132a02d3b2fa2f685e5288f61f5fb3",
  "./downloads.html": "7e5b1dbd154e3afb6ffdff21faa8010691b1db72aeb3b231b7bc17601b5ee630",
  "./search.html": "c58650f870317baafe68fd67ba4465a227dc3c516caed3b4be91dc298d14c236",
  "./contact.html": "199f594f107e12b5512470d8efb82a244996ba751e4b14f538f9275e7515adba",
  "./menu.html": "cf62981dd8953fb1f6a92f812357633c2976cf4fbf44a630ee4cbfebb7b6bac1",
  "./css/theme.css": "91612956ada39f0f4c1917e5b415460b4f022cab65b4f755f100af524df7c3c5",
  "./css/base.css": "7411c78b57bba4228c1076bcb88630ffbc89bfb046806804653bd67e82c7ed09",
  "./css/layout.css": "86517d2a7e44bad732942f44c039d43e9204f56276ae88ded69ee60685974b20",
  "./css/components.css": "cdb621ab320662acafeff37f41e9bf2220f9c839165d62d4e55bb5812b8e7e1d",
  "./css/content.css": "e28471b8f4b5a2f46f80710945f7c7c2b4c9ca089ad5576fa0a2a2cadcf29bb7",
  "./css/activity.css": "ab2290165247129df95286703904ffb6fad78d0e94eaa16017396053080e9c81",
  "./css/gallery.css": "483304741c0058be4243832a8328a9fea2d1a30affdc195aa3456b1f49d457ec",
  "./css/video.css": "a6514a8196efc2daba8d74847a18dfdf645db2c03d2798d8aece6a00e9bc8710",
  "./css/audio.css": "b35537963cb2c7882c1bd5fd84c34a300eb687d97cdf1243fa9046c5774bb1d2",
  "./css/document-lightbox.css": "4cb3441a88792bcb770254cfd102ee48afbb6707f5b6c29f3f3c293020a42a57",
  "./css/downloads.css": "38205cc653154d902ef48384d816c8aa46066e27ef0198c5bf210bac73562a0d",
  "./css/search.css": "42c1e00c1ff3528cf3bbf15bb94e544597f655fe670359b8fc5b08d10c4be541",
  "./css/contact.css": "1dc7d5ccaa8380c143551434dd9014f70f4d036f7ea455e10867e6e43e1d7260",
  "./css/app-update.css": "7098c3589ebef2235b9f7648c0ba9dd37af5d30e84852aa5038899e6c0052043",
  "./css/effects.css": "1555325414f6089e730706069e76c953ead59aadb7395d5ec6bf612c7a4f481e",
  "./css/header.css": "23bea46e75ea2631ea0f6176d23ed5b21e61ab0173d6a3eafa3bc36f8926b5a5",
  "./css/accessibility.css": "907f535b14debd0d3de992334d5b8fdfb934eaab2e3cfe5c8e0a584b30db4f01",
  "./css/responsive.css": "c60c8cac7330da637160c98d42c85b5061b15f6c340ec787b1213f0347872fc2",
  "./css/styles.css": "ec9fbfc53629216f3fb3fbf8aa8fea21fe5a0706424db443ca13b27670c1d499",
  "./config.js": "4da47b1b1ef63c5c1ddbc772bc69053f1a9201d2d5d87fbb83e7213712536fed",
  "./js/site-utils.js": "5b440f0f4bee850b1bcafb037e57093faa1373bcbbf6fcbc682182066400352c",
  "./js/gallery-lightbox.js": "8123f41b7d272f4094bfa5af94fb3c34b5a50b45f78b58352c56eed732bc1cd2",
  "./js/gallery-renderer.js": "7566f8c810334313b377cc1d06b18f18920a8ecfc75f56b78a60a266a2efca4c",
  "./js/document-lightbox.js": "de95524f195cc69dfe0008571356c1e0918c84b2868bddda8e5d7d9de02d00ba",
  "./js/downloads-renderer.js": "b29cb67562bb7073ec82ead896a6e92b6282e7ac49c2c8c2f575105aa4d143fa",
  "./js/site-search.js": "8705b3ed326643013c23539f5e844d7f541c1dd4d30252d23acae856e46619a8",
  "./js/content-loader.js": "7447da0591e1a796a59581cd1ee416595ea8f0beb56620f4f10e24670677b108",
  "./js/youtube-feed.js": "b184d506281d0f3c1a0d6844f6142506fd29ec5eb11aeb3521e2df50041c8e86",
  "./js/mobile-navigation.js": "924174fda4aa1f2b7e23fd87b5307a65e1a60fb0f54888d58b8394b2b788b524",
  "./js/contact-page.js": "2cd6af746d1f0c6471977d9d4d3e0baa5f49c2dc6c1418ffb1f503b1e8f8dd85",
  "./js/visitor-counter.js": "4ad630c4526059457efe097d03849d53a5aa4e9f2c3d7647902df0fbcf09ab85",
  "./js/liquid-effects.js": "a3d8cfb34cf1b6ac4b35efcca2fd29acba08697278e8333417779ff310ef1a26",
  "./js/social-icons.js": "4e0dab1d0e90cfb67e880e06d6aa11f6436ba3aabd4c8d1e1200c43d172dab1c",
  "./js/header-ui.js": "10d1f90e2c49d6e777c828b8569843f541787cef6f75f25a6aaae762fc56a6b4",
  "./js/page-content.js": "2bd260087eda36b85d1b69924a617e883a007d6a3092f231cf59dc533d0e0c10",
  "./js/audio-content.js": "3097f9e6df4fa3ec64cc66f75e0a67396b5fc41e3db2f04ee2d301250c2842cd",
  "./js/app-update.js": "5e576b676033441c2f67e2080e1a2bf3cea6320221dfbf51f0e687e183eff7d8",
  "./js/menu-loader.js": "c6305b54d030aba718566e1c5e04c364c3c16eaf29c7e29b5a696926161e542b",
  "./app.js": "f9a7afc3b2c21ecabaf443a4d2dee3de8131264e86985fd01952ac22ce76ee8d",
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
