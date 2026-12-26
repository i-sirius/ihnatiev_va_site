const CACHE_NAME = "ihnatiev-site-v0.8.0f.261226";
// Keep production's runtime entries in place, including offline data and PDFs.
const RUNTIME_CACHE_NAME = "ihnatiev-site-v0.7.85e.211226";
const SHELL_CACHE_PREFIX = "ihnatiev-site-shell:";
const APP_SHELL = [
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
  "./css/seasonal.css",
  "./config.js",
  "./js/preferences.js",
  "./js/seasonal.js",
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
  "./index.html": "ab8a6dc7d652b64539bdc0b25bed79fa696dcd1c6bf964bd500167cadc5381e2",
  "./activity1.html": "5c660cfced5dd1db3237d6b028053587741c823cf7b6249bb847fc2aed62967b",
  "./activity2.html": "68ed691c4daa97b75d285e48c26cabfc47901b551ce9ba4f3db6fa42c3563875",
  "./activity3.html": "1432a4529eae249eaa4340b8ff7cef9cb24ed1f6db33a27d9713bd41bce662ad",
  "./downloads.html": "30b0519bdafe094a2ae53ec5090165ff2adc01fa88221ccba271e06cd2c842fd",
  "./search.html": "385c423f95a05cb44915a4319baa3d0924b2850125f1f4f890b6f59bd1bbd76c",
  "./contact.html": "a5475e98d9d0abe77bc440211e1a99e90853e153c2aa8cb30f7864f4289d6f88",
  "./menu.html": "cf62981dd8953fb1f6a92f812357633c2976cf4fbf44a630ee4cbfebb7b6bac1",
  "./css/theme.css": "e7864d246614bbe88a6f7788a35c0c1a7a1ffea101fbd05fcec72f452ea3723d",
  "./css/base.css": "7411c78b57bba4228c1076bcb88630ffbc89bfb046806804653bd67e82c7ed09",
  "./css/layout.css": "86517d2a7e44bad732942f44c039d43e9204f56276ae88ded69ee60685974b20",
  "./css/components.css": "cdb621ab320662acafeff37f41e9bf2220f9c839165d62d4e55bb5812b8e7e1d",
  "./css/content.css": "1750d32944c5ab02366510cf513f52826aabdd06e848f2cb29304ba20ae74024",
  "./css/activity.css": "f44d82ebfe3186cac6d918a74b112e159907ffb2d81f3ffaf7b112113c30be15",
  "./css/gallery.css": "e600dab65306e66a05970c6aa7b2d1685a06b7a892269e54e52afe7bee4f9410",
  "./css/video.css": "79badcbab1ca7128a41d21c54c1b3159e70956c70496728701637436277eea47",
  "./css/audio.css": "b4c410a7a05c455e05bd982de5d57492a78ba7d5646d512de90c7a7d9a28faac",
  "./css/document-lightbox.css": "1e4cc3273993c4d8284570dc0dbfeb24aaa326c24e42806d43130368d3f6ed65",
  "./css/downloads.css": "8d282ceac61069df63b2304ed6238ce6eb70480f5e90e325c62ae37a922e27b4",
  "./css/search.css": "c607ab3376d66ff210db2974d4fc34a75fc0e65f5017cda274e13709d86c6552",
  "./css/contact.css": "453d4e3bb84fe1863a8ed7848b464dc62fee383407465aefb8c57c12395bd01e",
  "./css/app-update.css": "323c52da766c7446d1a54d5523ae62abd1c6370a1209356f9716968f1078475a",
  "./css/effects.css": "1555325414f6089e730706069e76c953ead59aadb7395d5ec6bf612c7a4f481e",
  "./css/header.css": "7d325b76654842141113f6433b297597fb808891f8881406c92255c0856a5bb4",
  "./css/accessibility.css": "34b6d8120a82fd28852d5d1c1c5a514bd26da8a56b96ebc22da1edde028a5554",
  "./css/responsive.css": "d48f67bb43913e91889e55fc20e098491be744d0bd7e8eb1190054fe78c5710f",
  "./css/styles.css": "dc472d8053c4aae350046754ee5c293cc1fe0c0260a72146b0946b61bffd5d6e",
  "./css/seasonal.css": "f98115e947f71fbae119e50197f6136744248cceaa595f58c2362ac9912137c0",
  "./config.js": "3da1fe4e43240f62e55a5d7c688406708f952fc063b2ac30147572a60f18269b",
  "./js/preferences.js": "e3c526e9ff0624266d66ef0cb8b0ec0e085b20e534d146d39119a0d36e97c18f",
  "./js/seasonal.js": "db8c9be14b2d8dd3a9ef9a6dfe0d3bf94aa4472d17a0e0b97165ec3a75eed2da",
  "./js/site-utils.js": "191db4246a9bd1cd5c237d6a46be284fa1b146b9a551515fa65c02cd7bb66652",
  "./js/gallery-lightbox.js": "8123f41b7d272f4094bfa5af94fb3c34b5a50b45f78b58352c56eed732bc1cd2",
  "./js/gallery-renderer.js": "0372d6c81421a532b56091238a4406e36a35985e0212a3890aaddfe1bda99e1c",
  "./js/document-lightbox.js": "f9304ef7fa2df3316ecef1c8fc02a11a86986c7943707b8e25b8c1502891a1d3",
  "./js/downloads-renderer.js": "e0c46d3535a76f93e661f79601dcca0cab4f77193a577c4ec447f8dbcc8ae7d1",
  "./js/site-search.js": "551774461a7bf0bc8ec19329bf6acbe4b3c9b816e9e15a22d1c0d6861431078d",
  "./js/content-loader.js": "194a42593ab7d1e731db03eef0aa3d2ea3fc9e4d2c38f08696b375aeff239b66",
  "./js/youtube-feed.js": "349909fceac00429bed40cf5c1714f6c865649c44fd88c30dbebbf7097d99e60",
  "./js/mobile-navigation.js": "e305760f8c4c418819e59d6706b43f16e561c7bd96fb8b732515295bbdb31b2e",
  "./js/contact-page.js": "2cd6af746d1f0c6471977d9d4d3e0baa5f49c2dc6c1418ffb1f503b1e8f8dd85",
  "./js/visitor-counter.js": "771a030fadc474a0857131f1f76a4162dff72a3559e9d18114375307ac1e3192",
  "./js/liquid-effects.js": "a3d8cfb34cf1b6ac4b35efcca2fd29acba08697278e8333417779ff310ef1a26",
  "./js/social-icons.js": "4e0dab1d0e90cfb67e880e06d6aa11f6436ba3aabd4c8d1e1200c43d172dab1c",
  "./js/header-ui.js": "7aac8f95658c593ba2a16427f32608e4793e994de17cbefc10f51a56adcfff50",
  "./js/page-content.js": "4d957d885e03c3f164660bb7118f405a63303b049afdc6aa7e4c7015be796c18",
  "./js/audio-content.js": "2032b4b11f0bef22d51aed0869e5ba5b05430b1a8242959071646d4c46195eb0",
  "./js/app-update.js": "4dfb77f2ceb86d35e824ec0c58e3a551bf1f35fd4de49de35f73fbbf2ae3e3d1",
  "./js/menu-loader.js": "f2c094e615034ed84a46fac7c0a6fb9198db0f1b460a9bd1d84bea613382a64e",
  "./app.js": "886c0711ec4f18b0a091b40632ac2646df56446a7b16cf727d906e2290291cfe",
  "./manifest.webmanifest": "68266ed0a55e3ee4fdffc8d7e30450c9d4b1c69db9269771d33aa88934413e8b",
  "./icons/favicon.ico": "e686e39b81697fd467976fac051e098ca39cbb6e2bde5020b5f073f25b0041e0",
  "./icons/favicon-light-16.png": "d13f550b4a0e6f9a0ccdacd3396f1360fe1e2f7b3dfff0912335088f5d7542be",
  "./icons/favicon-light-32.png": "591626ffbc448a48aec54658e4eb8750a93f105af05809c1b8a12d346b3c7855",
  "./icons/favicon-light-48.png": "5a4574b238dcc54a94cd0f34a30e67199c442a71e247b60e75302568232d0502",
  "./icons/favicon-dark-16.png": "a38d0ac159a2c2a04120928cd617423e39e7c4fd97519841e39e1dc7a6d7c868",
  "./icons/favicon-dark-32.png": "1ef1a7351d710c38db0c36547c1707f06a4867fa50e9a80d37728db1f699c087",
  "./icons/favicon-dark-48.png": "2d91481d347f079f38bf3b4cbf2bab995c1f58ab2d8c1281abea751f68cda7b9",
  "./icons/apple-touch-icon.png": "0dd712b16723590e3664214b2f8cca9e864a93a072f4f6023c2afd631f6fde28",
  "./icons/icon-192.png": "375b953b1a0516e7bb3e77f6bd3b18d03086895af26375de20c4eb1b7f7f4f27",
  "./icons/icon-512.png": "f2be7813ea8f814ee85322f2128fc34733c7f17da303560de3864424e6d5a6d8",
  "./icons/icon-maskable-192.png": "807ba6b85177849de2b8814a558c98ae8f28ac39055834a8a964c97c71d66f6b",
  "./icons/icon-maskable-512.png": "c97536d8a22174b273c260ac0ceb6c6e481f0504d2002176b7521f3bc9fad70c",
  "./files/media/logo-light.png": "fead8193be848986a76915f0e38249941bb523d32bdc04753766a29199ac472a",
  "./files/media/logo-dark.png": "3d35ed8f56bf7a8f3bae776db372e14a1ad0bdc15798903621ac2540147d3726"
};

let shellNamePromise;
let activeState;
let cleanupPending;

function cacheRecordUrl(name) {
  return new URL(".pwa-cache/" + name, self.registration.scope).href;
}

function shellCacheName() {
  if (!shellNamePromise) {
    shellNamePromise = sha256(JSON.stringify([APP_SHELL, SHELL_HASHES]))
      .then((hash) => SHELL_CACHE_PREFIX + CACHE_NAME + ":" + hash);
  }
  return shellNamePromise;
}

async function sha256(data) {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => ("0" + byte.toString(16)).slice(-2)).join("");
}

async function readCacheRecord(cache, name) {
  const response = await cache.match(cacheRecordUrl(name));
  return response ? response.json() : null;
}

function writeCacheRecord(cache, name, value) {
  return cache.put(cacheRecordUrl(name), new Response(JSON.stringify(value)));
}

function shellContentType(path) {
  if (path.endsWith(".js")) return /^(?:text|application)\/(?:javascript|ecmascript)$/;
  if (path.endsWith(".css")) return /^text\/css$/;
  if (path.endsWith(".json") || path.endsWith(".webmanifest")) return /^application\/(?:json|manifest\+json)$/;
  if (path.endsWith(".html") || path.endsWith("/")) return /^text\/html$/;
  return /^image\//;
}

function isBinaryShellAsset(path) {
  return /\.(?:png|ico)$/.test(path);
}

async function verifyShellEntry(path, response) {
  const canonical = new URL(path, self.registration.scope);
  const type = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (response.status !== 200 || response.redirected || !shellContentType(canonical.pathname).test(type)) {
    throw new Error("Invalid app-shell response: " + path);
  }
  const expected = SHELL_HASHES[path];
  if (expected) {
    const copy = response.clone();
    const body = isBinaryShellAsset(path) ? await copy.arrayBuffer() :
      (await copy.text()).replace(/^\uFEFF+/, "").replace(/\r\n/g, "\n");
    const actual = await sha256(body);
    if (actual !== expected) throw new Error("Mismatched app-shell release: " + path);
  } else if (path.endsWith(".json")) {
    if (!await validJsonResponse(response, canonical.pathname)) {
      throw new Error("Invalid app-shell JSON: " + path);
    }
  }
  return [canonical.href, response];
}

async function fetchShellEntry(path) {
  const source = new URL(path, self.registration.scope);
  source.searchParams.set("app-shell", (await shellCacheName()).slice(SHELL_CACHE_PREFIX.length));
  return verifyShellEntry(path, await fetch(new Request(source.href, { cache: "reload", mode: "same-origin" })));
}

async function installShellEntry(path, previousCaches) {
  if (SHELL_HASHES[path]) {
    const canonical = new URL(path, self.registration.scope).href;
    for (const cacheName of previousCaches) {
      try {
        const response = await caches.match(canonical, { cacheName });
        if (response) return await verifyShellEntry(path, response);
      } catch {
        // A missing or mismatched candidate does not qualify for reuse.
      }
    }
    try {
      const request = new Request(canonical, { cache: "only-if-cached", mode: "same-origin" });
      return await verifyShellEntry(path, await fetch(request));
    } catch {
      // The canonical HTTP entry may be missing or belong to another release.
    }
  }
  return fetchShellEntry(path);
}

async function installAppShell() {
  const name = await shellCacheName();
  const runtime = await caches.open(RUNTIME_CACHE_NAME);
  const recent = (await readCacheRecord(runtime, "candidates")) || [];
  const state = await readCacheRecord(runtime, "active");
  // An installing worker never removes either recent candidate or a shell used by the active worker.
  const keep = new Set([name, ...recent, ...(state ? [state.shell, ...Object.values(state.clients)] : [])]);
  await Promise.all((await caches.keys()).filter((key) =>
    key.startsWith(SHELL_CACHE_PREFIX) && !keep.has(key)
  ).map((key) => caches.delete(key)));

  // Worker-only updates and rollbacks can reuse a completed, immutable shell.
  const existing = await caches.has(name) && await caches.open(name);
  if (existing && await existing.match(cacheRecordUrl("complete"))) {
    await writeCacheRecord(runtime, "candidates", [...new Set([name, ...recent])].slice(0, 2));
    return;
  }
  const previousCaches = [...new Set([state && state.shell, ...recent, RUNTIME_CACHE_NAME])]
    .filter((key) => key && key !== name);
  const entries = await Promise.all(APP_SHELL.map((path) => installShellEntry(path, previousCaches)));
  const cache = await caches.open(name);
  try {
    const failures = await Promise.all(entries.map(([url, response]) =>
      cache.put(url, response).then(() => null, (error) => error)
    ));
    const failure = failures.find(Boolean);
    if (failure) throw failure;
    await writeCacheRecord(cache, "complete", true);
    await writeCacheRecord(runtime, "candidates", [...new Set([name, ...recent])].slice(0, 2));
  } catch (error) {
    await caches.delete(name);
    throw error;
  }
}

async function scopedWindows() {
  const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  return clients.filter((client) => client.url.startsWith(self.registration.scope));
}

async function activateAppShell() {
  const name = await shellCacheName();
  const runtime = await caches.open(RUNTIME_CACHE_NAME);
  const previous = await readCacheRecord(runtime, "active");
  const legacyShell = await runtime.match(new URL("./app.js", self.registration.scope).href);
  const oldShell = previous ? previous.shell : legacyShell ? RUNTIME_CACHE_NAME : null;
  const clients = {};
  if (oldShell) {
    // Claim existing documents without changing the shell their subrequests use.
    (await scopedWindows()).forEach(({ id }) => {
      const shell = (previous && previous.clients[id]) || oldShell;
      if (shell !== name) clients[id] = shell;
    });
  }
  const retired = previous ? [previous.shell, ...Object.values(previous.clients), ...previous.retired] : [oldShell];
  // Keep only versions that could still have entries to remove.
  const existing = new Set(await caches.keys());
  const state = {
    shell: name,
    clients,
    retired: [...new Set(retired)].filter((key) =>
      key !== name && existing.has(key) && (key !== RUNTIME_CACHE_NAME || legacyShell)
    )
  };
  await writeCacheRecord(runtime, "active", state);
  activeState = Promise.resolve(state);
  await self.clients.claim();
  await pruneRetiredShells();
}

function readActiveState() {
  if (!activeState) {
    activeState = caches.open(RUNTIME_CACHE_NAME).then((cache) => readCacheRecord(cache, "active"))
      .catch(() => null);
  }
  return activeState;
}

function pruneRetiredShells() {
  if (!cleanupPending) {
    cleanupPending = (async () => {
      const state = await readActiveState();
      if (!state || !state.retired.length || self.registration.installing || self.registration.waiting) return;
      const live = new Set((await scopedWindows()).map(({ id }) => state.clients[id]));
      const removable = state.retired.filter((name) => !live.has(name));
      if (!removable.length) return;
      const runtime = await caches.open(RUNTIME_CACHE_NAME);
      const committed = await readCacheRecord(runtime, "active");
      if (!committed || committed.shell !== state.shell) return;
      if (self.registration.installing || self.registration.waiting) return;
      await Promise.all(removable.map(async (name) => {
        if (name === RUNTIME_CACHE_NAME) {
          // The production cache also contains mutable entries. Remove only its old pinned shell.
          await Promise.all(["./", ...Object.keys(SHELL_HASHES).filter((path) => !isBinaryShellAsset(path))].map((path) =>
            runtime.delete(new URL(path, self.registration.scope).href)
          ));
        } else {
          await caches.delete(name);
        }
      }));
      state.retired = state.retired.filter((name) => !removable.includes(name));
    })().catch(() => {}).finally(() => { cleanupPending = null; });
  }
  return cleanupPending;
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
      requestUrl.pathname.indexOf("/files/downloads/") === 0 ||
      requestUrl.pathname === "/files/activity2/files.json" ||
      /^\/files\/media\/(?:activity[123]\/photos|previews\/activity[123])\.json$/.test(requestUrl.pathname)
    )
  );
}

const contentRefreshes = new Map();
const CONTENT_WAIT_MS = 500;

function isVideoCatalogue(url) {
  return url.pathname === "/files/content/video-index.json";
}

const isRecord = (value) => !!value && typeof value === "object" && !Array.isArray(value);
const hasText = (value) => typeof value === "string" && !!value.trim();
const records = (items, valid) => Array.isArray(items) && items.every((item) => isRecord(item) && valid(item));
const localized = (data, valid) => {
  const locales = ["uk", "en", "bg"].filter((locale) => Object.prototype.hasOwnProperty.call(data, locale));
  return locales.length && locales.every((locale) => isRecord(data[locale]) && valid(data[locale]));
};
const isPreview = (preview) => isRecord(preview) &&
  Number.isInteger(preview.width) && preview.width > 0 && Number.isInteger(preview.height) && preview.height > 0 &&
  typeof preview.fallback === "string" && /^\/files\/media\/previews\/activity[123]\/[\w-]+\.(?:jpg|png)$/i.test(preview.fallback) &&
  typeof preview.webp === "string" && preview.webp.split(",").every((variant) =>
    /^\/files\/media\/previews\/activity[123]\/[\w-]+\.webp [1-9]\d*w$/i.test(variant.trim()));

function validContentShape(path, data) {
  if (/^\/files\/media\/activity[123]\/photos\.json$/.test(path)) {
    return records(Array.isArray(data) ? data : isRecord(data) && (data.images || data.photos),
      (item) => hasText(item.src));
  }
  if (path === "/files/activity2/files.json") {
    return records(Array.isArray(data) ? data : isRecord(data) && (data.files || data.items),
      (item) => hasText(item.href));
  }
  if (path === "/files/content/audio.json" && Array.isArray(data)) {
    return records(data, (item) => hasText(item.src));
  }
  if (!isRecord(data)) return false;
  if (/^\/files\/media\/previews\/activity[123]\.json$/.test(path)) {
    return [data.gallery, data.heroes].every((group) =>
      isRecord(group) && Object.values(group).every(isPreview));
  }
  switch (path) {
    case "/files/content/home.json":
      return localized(data, (item) => hasText(item.aboutHeading) || Array.isArray(item.aboutParagraphs) ||
        isRecord(item.aboutImage) && hasText(item.aboutImage.src));
    case "/files/content/activities.json":
      return localized(data, (items) => Object.keys(items).length > 0 && Object.entries(items).every(([id, item]) =>
        /^[123]$/.test(id) && isRecord(item) && hasText(item.name)));
    case "/files/content/pages.json":
      return localized(data, (item) => [item.downloads, item.contact].some((page) =>
        isRecord(page) && (hasText(page.heading) || hasText(page.pageTitle) || hasText(page.intro))));
    case "/files/content/publications.json":
      return records(data.items, (item) => hasText(item.text) || hasText(item.title));
    case "/files/content/social-links.json":
      return records(data.links || data.items, (item) => hasText(item.id) &&
        (item.href === undefined || typeof item.href === "string"));
    case "/files/content/audio.json":
      return records(data.items, (item) => hasText(item.src));
    case "/files/content/video-index.json":
      return records(data.items, (item) => /^[\w-]{11}$/.test(item.videoId || item.id || "") ||
        /(?:[?&]v=|youtu\.be\/)[\w-]{11}(?:[&#]|$)/.test(item.url || ""));
    case "/files/content/search-sections.json":
      return isRecord(data.pageKeywords) && records(data.sections, (item) => hasText(item.id) && hasText(item.url));
    case "/files/content/youtube-rss-snapshot.json":
      return data.schema === 1 && hasText(data.channelId) && Number.isFinite(Date.parse(data.fetchedAt)) &&
        records(data.items, (item) => /^[\w-]{11}$/.test(item.id || "") && hasText(item.title) &&
          Number.isFinite(Date.parse(item.publishedAt)) && Number.isFinite(Date.parse(item.updatedAt)));
    case "/files/search/pdf-text-index.json":
      return isRecord(data.documents) && isRecord(data.sourceHashes) &&
        Object.values(data.documents).every((pages) => Array.isArray(pages) && pages.every((page) => typeof page === "string"));
    case "/files/search/site-search-index.json":
      return records(data.items, (item) => hasText(item.id) && hasText(item.url));
    case "/files/downloads/search-index.json":
      return records(data.items, (item) => hasText(item.id) && hasText(item.href));
    case "/files/downloads/files.json":
      return records(data.monographs, (item) => hasText(item.href)) &&
        records(data.articles, (group) => records(group.files, (item) => hasText(item.href)));
    default:
      return true;
  }
}

async function validJsonResponse(response, path) {
  if (!response || response.status !== 200 || response.redirected ||
      !/^application\/json\b/i.test(response.headers.get("content-type") || "")) return undefined;
  try {
    const data = await response.clone().json();
    if (validContentShape(path, data)) return response;
  } catch {
    // A malformed response cannot replace the last valid document.
  }
  return undefined;
}

async function lastValidContent(request, path) {
  try {
    const runtime = await validJsonResponse(await caches.match(request, { cacheName: RUNTIME_CACHE_NAME }), path);
    if (runtime && !APP_SHELL.includes("." + path)) return runtime;
    const seed = await validJsonResponse(await caches.match(request, { cacheName: await shellCacheName() }), path);
    return runtime && (!seed || !isOlderContent(runtime, seed)) ? runtime : seed;
  } catch {
    return undefined;
  }
}

function isOlderContent(candidate, previous) {
  return Date.parse(candidate.headers.get("last-modified")) < Date.parse(previous.headers.get("last-modified"));
}

function refreshContent(request, catalogue) {
  const key = request.url;
  if (!contentRefreshes.has(key)) {
    const path = new URL(key).pathname;
    const cached = lastValidContent(request, path);
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    let expired = false;
    let timer;
    const deadline = new Promise((resolve) => {
      timer = setTimeout(() => {
        expired = true;
        resolve(undefined);
        if (controller) controller.abort();
      }, catalogue ? 2600 : 8000);
    });
    const update = (async () => {
      try {
        const options = controller ? { cache: "no-cache", signal: controller.signal } : { cache: "no-cache" };
        const response = await fetch(request, options);
        const fresh = await validJsonResponse(response, path);
        if (!fresh || expired) return undefined;
        const previous = await cached;
        if (expired) return undefined;
        if (previous && isOlderContent(fresh, previous)) {
          return previous;
        }
        clearTimeout(timer);
        await cacheSuccessfulResponse(request, fresh);
        return fresh;
      } catch {
        return undefined;
      }
    })();
    const network = Promise.race([update, deadline]).finally(() => {
      clearTimeout(timer);
      contentRefreshes.delete(key);
    });
    contentRefreshes.set(key, { cached, network });
  }
  return contentRefreshes.get(key);
}

async function contentResponse({ cached, network }, catalogue) {
  // The latest catalogue must have a chance to remove disabled or deleted videos.
  if (catalogue) {
    const response = await network || await cached;
    return response ? response.clone() : new Response(null, { status: 502 });
  }
  let timer;
  const cacheAfterBudget = Promise.all([
    cached,
    new Promise((resolve) => { timer = setTimeout(resolve, CONTENT_WAIT_MS); })
  ]).then(([response]) => response || network);
  const response = await Promise.race([network, cacheAfterBudget]) || await cached;
  clearTimeout(timer);
  return response ? response.clone() : new Response(null, { status: 502 });
}

async function getPinnedShellEntry(path, clientId) {
  const current = await shellCacheName();
  const state = clientId && await readActiveState();
  const name = state && state.clients[clientId] || current;
  try {
    const cached = await caches.match(new URL(path, self.registration.scope).href, { cacheName: name });
    if (cached) return cached;
  } catch (error) {
    // A blocked or evicted cache can still use the verified network response.
  }
  if (name !== current) return Response.error();
  const entry = await fetchShellEntry(path);
  return entry[1];
}

self.addEventListener("install", (event) => {
  // Updates wait for the existing Refresh handshake before taking control.
  event.waitUntil(installAppShell());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(activateAppShell());
});

self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  } else if (event.data && event.data.type === "PWA_CLIENT_READY") {
    event.waitUntil(pruneRetiredShells());
  }
});

async function matchCachedResponse(request) {
  try {
    return await caches.match(request, { cacheName: RUNTIME_CACHE_NAME }) ||
      await caches.match(request, { cacheName: await shellCacheName() });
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
    const cache = await caches.open(RUNTIME_CACHE_NAME);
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
  if (requestUrl.origin !== self.location.origin || requestUrl.href.startsWith(cacheRecordUrl(""))) {
    return;
  }

  const scope = self.registration.scope;
  if (request.url.indexOf(scope) === 0) {
    const route = "./" + request.url.slice(scope.length).split(/[?#]/)[0];
    const shellPath = route === "./" ? "./index.html" : route;
    if (SHELL_HASHES[shellPath]) {
      const documentNavigation = request.mode === "navigate" && request.destination === "document";
      event.respondWith(getPinnedShellEntry(shellPath, documentNavigation ? "" : event.clientId).catch(() => Response.error()));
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

  if (isContent) {
    const catalogue = isVideoCatalogue(requestUrl);
    const refresh = refreshContent(request, catalogue);
    event.waitUntil(refresh.network);
    event.respondWith(contentResponse(refresh, catalogue));
    return;
  }

  if (isNavigation || isPdf) {
    event.respondWith((async () => {
      const getCachedFile = async () => {
        const cached = await matchCachedResponse(request);
        return isPdf && !isFullPdfResponse(cached) ? undefined : cached;
      };

      try {
        const response = await fetch(request);
        if (isPdf && !isFullPdfResponse(response)) {
          return (await getCachedFile()) || new Response(null, { status: response.status >= 400 ? response.status : 502 });
        }
        if (!response.ok) {
          return (await getCachedFile()) || response;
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
        return (canUseAppShell && await getPinnedShellEntry("./index.html").catch(() => null)) || Response.error();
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
