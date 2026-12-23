const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync("js/youtube-feed.js", "utf8");
const catalogue = require("../files/content/video-index.json");
const search = require("../files/search/site-search-index.json");
const videoId = "i-dfvNn2deY";
const rssId = "newUpload01";
const cacheKey = "youtube-feed:v2:channel";
const pilotKey = "youtube-snapshot:v1:channel";
const cloudUrl = "https://iva-youtube-rss-pilot.iva-rss-pilot-e144.workers.dev/snapshot.json";
const catalogueUrl = "files/content/video-index.json";
const searchRecord = search.items.find((record) => record.videoId === videoId);
const expected = [videoId, "9UyBUqF-GWY", "DMHGQJKWENo", "_W5SGM5gTQk", "0fp8I4b2i5Y", "cfcq_70pfKI"];
const entry = (id, published, views, updated = published) => ({
  getElementsByTagName: (key) => key === "yt:videoId" ? [{ textContent: id }] :
    key === "media:statistics" ? [{ getAttribute: () => String(views) }] : [],
  querySelector: (key) => ({
    textContent: { title: "RSS title", published, updated }[key] || ""
  })
});

async function open({ mode = "offline", entries = [], storage = {}, locale = "uk", hash = "", local = catalogue,
  modifiedAt = null, snapshot, repeat = false, pilot = false, host = pilot ? "127.0.0.1" : "example.test",
  now = "2026-12-22T02:00:00Z", cloud = false, cloudError, offline = false, delays = {} } = {}) {
  const selector = "[data-activity-videos]";
  const trace = [];
  const location = new URL("https://" + host + "/activity1.html" + (pilot ? "?youtubeSnapshot=1" : "") + hash);
  const requests = [];
  const cardTimes = [];
  const started = performance.now();
  const viewText = {};
  const status = { classList: { toggle() {} }, appendChild() {} };
  let html = "", preview, positioned;
  const cards = [];
  function makeCard(markup) {
    const id = /data-video-id="([^"]+)"/.exec(markup)[1];
    return {
      markup, dataset: { videoId: id },
      querySelector: key => key === ".video-card-link-copy" ? {
        querySelector: () => viewText[id],
        appendChild(node) { viewText[id] = node; node.remove = () => { delete viewText[id]; }; }
      } : null,
      get nextElementSibling() { return cards[cards.indexOf(this) + 1] || null; },
      remove() { cards.splice(cards.indexOf(this), 1); },
      replaceWith(card) { cards.splice(cards.indexOf(this), 1, card); }
    };
  }
  const grid = {
    dataset: {}, addEventListener() {},
    querySelector: key => key === "[data-video-id]" ? cards[0] || null : status,
    querySelectorAll: key => key === "[data-video-id]" ? [...cards] : [],
    insertBefore(card, position) {
      if (cards.includes(card)) card.remove();
      cards.splice(position ? cards.indexOf(position) : cards.length, 0, card);
    },
    get innerHTML() { return cards.length ? cards.map(card => card.markup).join("") : html; },
    set innerHTML(value) {
      cards.length = 0;
      html = value;
    }
  };
  const document = {
    body: { dataset: { activityId: "1" } },
    createElement: tag => tag === "template" ? {
      content: {},
      set innerHTML(markup) { this.content.firstElementChild = makeCard(markup); }
    } : { addEventListener() {} },
    querySelector: (key) => key === selector ? grid : null,
    querySelectorAll: (key) => {
      if (key === selector) return [grid];
      if (key === selector + " [data-video-id]") {
        const ids = cards.map(card => card.dataset.videoId);
        if (ids.length && String(trace.at(-1)) !== String(ids)) {
          trace.push(ids);
          cardTimes.push(performance.now() - started);
        }
        return cards;
      }
      return [];
    },
    getElementById: (id) => {
      const markup = grid.innerHTML.split('<article ').find((part) => part.includes('id="' + id + '"'));
      if (!markup) return null;
      return {
        id, dataset: { videoId: id.slice(6) }, style: {}, setAttribute() {},
        classList: { add() {}, contains: () => true }, closest: () => ({}),
        querySelector: (key) => key === "h3" ? { textContent: /<h3>([^<]+)<\/h3>/.exec(markup)[1] } :
          { getAttribute: () => /<img[^>]+data-video-thumbnail="([^"]+)"/.exec(markup)[1] }
      };
    }
  };
  const window = {
    location, setTimeout: (fn, ms) => setTimeout(fn, cloudError === "timeout" && ms === 2000 ? 30 : ms),
    clearTimeout, addEventListener() {},
    history: { replaceState: (_, __, value) => { location.hash = value; } },
    performance: { getEntriesByType: () => [{ type: "navigate" }] },
    SiteUtils: {
      isSafeUrl: (value) => Boolean(value),
      isYouTubeVideoId: (id) => /^[\w-]{11}$/.test(id),
      getHashTargetId: () => location.hash.slice(1),
      resolveMaterialTarget: (target, _, callback) => { positioned = target.id; if (callback) callback(target); }
    },
    SiteDocumentIcons: { getMarkup: () => "" },
    SiteDocumentLightbox: { ensure: () => ({ showVideoPreview: (data) => { preview = data; return true; } }) }
  };
  vm.runInNewContext(source, {
    window, document, navigator: { onLine: !offline }, URL, URLSearchParams, Date: class extends Date {
      static now() { return Date.parse(now); }
    }, localStorage: {
      getItem: (key) => storage[key],
      setItem: (key, value) => { storage[key] = value; }
    },
    DOMParser: class {
      parseFromString(xml) {
        return { querySelector: () => mode === "malformed" || xml === "broken" ? {} : null, querySelectorAll: () => entries };
      }
    },
    fetch: async (url) => {
      requests.push(url);
      if (url === catalogueUrl) {
        if (delays.catalogue) await new Promise(resolve => setTimeout(resolve, delays.catalogue));
        return { ok: local !== null, headers: new Headers({ ...(modifiedAt && { "last-modified": modifiedAt }) }), json: async () => local };
      }
      if (url === "files/content/youtube-rss-snapshot.json") {
        return { ok: mode !== "offline", json: async () => typeof snapshot === "string" ? JSON.parse(snapshot) : snapshot };
      }
      if (url === cloudUrl) {
        if (cloudError === "timeout") return new Promise(() => {});
        if (cloudError === "cors") throw new TypeError("Failed to fetch");
        if (delays.cloud) await new Promise(resolve => setTimeout(resolve, delays.cloud));
        return { ok: cloudError !== "http", json: async () => typeof snapshot === "string" ? JSON.parse(snapshot) : snapshot };
      }
      if (delays.proxy) await new Promise(resolve => setTimeout(resolve, delays.proxy));
      if (mode === "raw" && url.includes("/get?")) return { ok: false };
      if (url.includes("/raw?")) return { ok: mode !== "offline", text: async () => "<feed/>" };
      if (mode === "raw-after-invalid") return { ok: true, json: async () => ({ contents: "broken" }) };
      return mode === "offline" ? { ok: false } : { ok: true, json: async () => ({ contents: "<feed/>" }) };
    }
  });
  const options = { site: { youtubeChannelId: "channel", currentLocale: locale, youtubeSnapshotUrl: cloud ? cloudUrl : "" } };
  await window.SiteYoutubeFeed.load(options);
  if (repeat) {
    const nodes = [...cards];
    const count = requests.length;
    await window.SiteYoutubeFeed.load(options);
    assert.deepEqual(cards, nodes);
    assert.equal(requests.length, count);
  }
  return { html: grid.innerHTML, trace, positioned, preview, requests, viewText, cardTimes };
}

async function main() {
  for (const locale of ["uk", "en", "bg"]) {
    const cold = await open({ locale, repeat: true });
    assert.deepEqual(cold.trace, [expected]);
    assert.ok(cold.html.includes("<h3>" + searchRecord.title[locale] + "</h3>"));
  }
  const storage = {};
  const current = entry(videoId, "2026-12-21T13:42:49Z", 100, "2026-12-22T00:00:00Z");
  const older = entry("DMHGQJKWENo", "2026-10-25T23:38:34Z", 30);
  const next = entry(rssId, "2026-12-22T00:00:00Z", 20);
  const invalid = entry("invalid", "2026-12-23T00:00:00Z", 8);
  const grid = [rssId, ...expected.slice(0, 5)];
  const live = await open({ storage, mode: "rss", entries: [older, current, invalid, next, next] });
  assert.deepEqual(live.trace, [expected, grid]);
  assert.equal(JSON.parse(storage[cacheKey]).videos.find((video) => video.videoId === videoId).viewCount, 100);

  for (const [mode, entries] of [
    ["offline", []], ["rss", [older]], ["rss", []], ["malformed", []],
    ["rss", [entry(videoId, "2026-12-21T13:42:49Z", 4)]]
  ]) {
    const reopened = await open({ storage, mode, entries });
    assert.deepEqual(reopened.trace, [grid]);
    const saved = JSON.parse(storage[cacheKey]).videos;
    assert.equal(new Set(saved.map((video) => video.videoId)).size, saved.length);
    assert.equal(saved.find((video) => video.videoId === videoId).viewCount, 100);
  }

  const archive = catalogue.items.find((video) => video.id === "bL44iPuxY84");
  const deep = await open({ storage, hash: "#video-" + archive.id + "&preview=1" });
  assert.deepEqual(deep.trace, [[...grid, archive.id]]);
  assert.equal(deep.positioned, "video-" + archive.id);
  assert.equal(deep.preview.id, archive.id);
  assert.equal(deep.preview.label, archive.title);
  assert.ok(deep.html.includes(archive.supportDocuments[0].url));
  await open({ storage, mode: "rss", entries: [entry(archive.id, archive.publishedAt || archive.date, 321)] });
  const latestDeep = await open({ storage, locale: "en", hash: "#video-" + archive.id });
  assert.match(latestDeep.viewText[archive.id].textContent, /321/);

  const filtered = {
    items: catalogue.items.filter((video) => video.id !== videoId)
      .map((video) => video.id === expected[1] ? { ...video, enabled: false } : video)
  };
  const hidden = await open({ storage, mode: "rss", entries: [current, entry(expected[1], "2026-11-17", 100)], local: filtered });
  assert.ok(hidden.trace.every((ids) => !ids.includes(videoId) && !ids.includes(expected[1])));
  const unavailableCatalogue = await open({ storage, mode: "rss", entries: [next], local: null });
  assert.deepEqual(unavailableCatalogue.trace, []);
  assert.deepEqual(unavailableCatalogue.requests, ["files/content/video-index.json"]);
  await open({ storage, local: filtered, modifiedAt: "Tue, 22 Dec 2026 11:00:00 GMT" });
  const undated = await open({ storage, local: catalogue, mode: "rss", entries: [current, next] });
  assert.ok(undated.trace.length);
  assert.ok(undated.trace.every(ids => !ids.includes(videoId) && !ids.includes(expected[1])));
  assert.equal(JSON.parse(storage[cacheKey]).catalogueModifiedAt, Date.parse("2026-12-22T11:00:00Z"));
  const olderCatalogue = await open({ storage, local: catalogue, modifiedAt: "Tue, 22 Dec 2026 10:00:00 GMT" });
  assert.deepEqual(olderCatalogue.trace, []);
  assert.deepEqual(olderCatalogue.requests, ["files/content/video-index.json"]);

  const pilotStorage = {};
  const stamp = "2026-12-22T00:00:00Z";
  const snapshot = { schema: 1, channelId: "channel", fetchedAt: stamp, items: [
    { id: rssId, title: "New snapshot upload", publishedAt: stamp, updatedAt: stamp },
    { id: videoId, title: "RSS title", publishedAt: "2026-12-21T13:42:49Z", updatedAt: stamp, views: 123 }
  ] };
  const pilotRequests = ["files/content/video-index.json", "files/content/youtube-rss-snapshot.json"];
  for (const locale of ["uk", "en", "bg"]) {
    const live = await open({ pilot: true, mode: "snapshot", storage: pilotStorage, snapshot, locale });
    assert.deepEqual(live.requests, pilotRequests);
    assert.deepEqual(live.trace.at(-1), grid);
    assert.ok(live.html.includes("<h3>" + searchRecord.title[locale] + "</h3>"));
  }
  const stale = { ...snapshot, fetchedAt: "2026-12-21T22:00:00Z", items: [
    { ...snapshot.items[1], updatedAt: "2026-12-21T20:00:00Z", views: 2 }
  ] };
  for (const [mode, payload] of [
    ["offline", snapshot], ["snapshot", "{"], ["snapshot", { ...snapshot, channelId: "wrong" }],
    ["snapshot", { ...snapshot, items: [] }], ["snapshot", { ...snapshot, items: [snapshot.items[0], {}] }],
    ["snapshot", { ...snapshot, items: [{ ...snapshot.items[0], publishedAt: "2026-02-31T00:00:00Z" }] }],
    ["snapshot", stale]
  ]) {
    const result = await open({ pilot: true, mode, storage: pilotStorage, snapshot: payload });
    assert.deepEqual(result.requests, pilotRequests);
    assert.deepEqual(result.trace, [grid]);
    const stats = JSON.parse(pilotStorage[pilotKey]).videos.find((video) => video.videoId === videoId);
    assert.equal(stats.viewCount, 123);
    assert.equal(stats.viewCountUpdatedAt, stamp);
  }
  const refreshed = { ...snapshot, fetchedAt: "2026-12-22T01:00:00Z",
    items: [snapshot.items[0], { ...snapshot.items[1], views: 150 }] };
  await open({ pilot: true, mode: "snapshot", storage: pilotStorage, snapshot: refreshed });
  assert.equal(JSON.parse(pilotStorage[pilotKey]).videos.find((video) => video.videoId === videoId).viewCount, 150);
  const expired = await open({ pilot: true, mode: "snapshot", storage: pilotStorage, snapshot: refreshed,
    now: "2026-12-22T09:00:00Z" });
  assert.deepEqual(expired.trace, [grid]);
  const expiredCold = await open({ pilot: true, mode: "snapshot", snapshot: refreshed, now: "2026-12-22T09:00:00Z" });
  assert.deepEqual(expiredCold.trace, [expected]);
  assert.equal(pilotStorage[cacheKey], undefined);
  const liveAfterPilot = await open({ storage: pilotStorage });
  assert.deepEqual(liveAfterPilot.trace, [expected]);
  const pilotDeep = await open({ pilot: true, mode: "snapshot", storage: pilotStorage, snapshot,
    hash: "#video-" + archive.id + "&preview=1" });
  assert.equal(pilotDeep.preview.id, archive.id);
  assert.ok(pilotDeep.html.includes(archive.supportDocuments[0].url));
  const pilotHidden = await open({ pilot: true, mode: "snapshot", storage: pilotStorage, snapshot, local: filtered });
  assert.ok(pilotHidden.trace.every(ids => !ids.includes(videoId) && !ids.includes(expected[1])));
  const production = await open({ pilot: true, host: "iva.net.ua" });
  assert.equal(production.requests.length, 3);
  assert.ok(production.requests.slice(1).every(url => url.startsWith("https://api.allorigins.win/")));

  const cloudStorage = {};
  const cloudRequests = [catalogueUrl, cloudUrl];
  for (const locale of ["uk", "en", "bg"]) {
    const cloudLive = await open({ cloud: true, snapshot, locale, repeat: true });
    assert.deepEqual(cloudLive.requests, cloudRequests);
    assert.deepEqual(cloudLive.trace, [expected, grid]);
    assert.ok(cloudLive.html.includes("<h3>" + searchRecord.title[locale] + "</h3>"));
  }
  await open({ cloud: true, snapshot, storage: cloudStorage });
  await open({ cloud: true, snapshot: refreshed, storage: cloudStorage });
  const savedViews = () => JSON.parse(cloudStorage[cacheKey]).videos.find(video => video.videoId === videoId).viewCount;
  assert.equal(savedViews(), 150);
  const lowerCount = { ...refreshed, fetchedAt: "2026-12-22T01:30:00Z",
    items: [refreshed.items[0], { ...refreshed.items[1], views: 120 }] };
  await open({ cloud: true, snapshot: lowerCount, storage: cloudStorage });
  assert.equal(savedViews(), 150);
  for (const scenario of [
    { snapshot: stale }, { snapshot: refreshed, now: "2026-12-22T09:00:00Z" },
    { cloudError: "cors" }, { cloudError: "http" }, { cloudError: "timeout" }, { snapshot: "{" },
    { snapshot: { ...refreshed, channelId: "wrong" } },
    { snapshot: { ...refreshed, items: [refreshed.items[0], refreshed.items[0]] } }
  ]) {
    const result = await open({ cloud: true, storage: cloudStorage, mode: "rss", entries: [older, current], ...scenario });
    assert.deepEqual(result.requests.slice(0, 2), cloudRequests);
    assert.equal(result.requests.length, 3);
    assert.match(result.requests[2], /allorigins\.win\/get\?/);
    assert.deepEqual(result.trace, [grid]);
    assert.equal(savedViews(), 150);
  }
  for (const mode of ["raw", "raw-after-invalid"]) {
    const raw = await open({ cloud: true, cloudError: "cors", mode, entries: [next] });
    assert.equal(raw.requests.length, 4);
    assert.match(raw.requests[3], /allorigins\.win\/raw\?/);
    assert.deepEqual(raw.trace.at(-1), grid);
  }
  const allFailed = await open({ cloud: true, cloudError: "timeout", storage: cloudStorage });
  assert.equal(allFailed.requests.length, 4);
  assert.deepEqual(allFailed.trace, [grid]);
  const offlinePwa = await open({ cloud: true, offline: true, storage: cloudStorage, local: filtered });
  assert.deepEqual(offlinePwa.requests, [catalogueUrl]);
  assert.ok(offlinePwa.trace.every(ids => ids.includes(rssId) && !ids.includes(videoId) && !ids.includes(expected[1])));

  const delays = { catalogue: 20, proxy: 150, cloud: 60 };
  const beforeHealthy = await open({ mode: "rss", entries: [next], delays });
  const before = await open({ mode: "raw", entries: [next], delays });
  const after = await open({ cloud: true, snapshot, delays });
  console.log("Controlled catalogue / fresh cards (ms), requests for working GET / RAW fallback / Cloudflare:",
    ...[beforeHealthy, before, after].map(run => [run.cardTimes.map(Math.round), run.requests.length]));
  console.log("Cloudflare integration passed: primary, fallback, rollback protection, offline and CMS exclusions.");
  console.log("YouTube snapshot pilot passed: no proxy, freshness, last good data, new uploads, views, locales, exclusions and archives.");
  console.log("YouTube grid regression passed: cache, stale and failed RSS, order, exclusions, localization, archive and preview.");
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
