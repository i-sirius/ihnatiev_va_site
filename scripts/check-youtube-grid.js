const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync("js/youtube-feed.js", "utf8");
const catalogue = require("../files/content/video-index.json");
const search = require("../files/search/site-search-index.json");
const videoId = "i-dfvNn2deY";
const rssId = "newUpload01";
const cacheKey = "youtube-feed:v2:channel";
const searchRecord = search.items.find((record) => record.videoId === videoId);
const expected = [videoId, "9UyBUqF-GWY", "DMHGQJKWENo", "_W5SGM5gTQk", "0fp8I4b2i5Y", "cfcq_70pfKI"];
const entry = (id, published, views, updated = published) => ({
  getElementsByTagName: (key) => key === "yt:videoId" ? [{ textContent: id }] :
    key === "media:statistics" ? [{ getAttribute: () => String(views) }] : [],
  querySelector: (key) => ({
    textContent: { title: "RSS title", published, updated }[key] || ""
  })
});

async function open({ mode = "offline", entries = [], storage = {}, locale = "uk", hash = "", local = catalogue } = {}) {
  const selector = "[data-activity-videos]";
  const trace = [];
  const location = new URL("https://example.test/activity1.html" + hash);
  const status = { classList: { toggle() {} }, appendChild() {} };
  let html = "", preview, positioned;
  const grid = {
    dataset: {}, addEventListener() {}, querySelector: () => status,
    get innerHTML() { return html; },
    set innerHTML(value) {
      html = value;
      const ids = [...html.matchAll(/data-video-id="([^"]+)"/g)].map((match) => match[1]);
      if (ids.length) trace.push(ids);
    }
  };
  const document = {
    body: { dataset: { activityId: "1" } },
    createElement: () => ({}),
    querySelector: (key) => key === selector ? grid : null,
    querySelectorAll: (key) => key === selector ? [grid] : [],
    getElementById: (id) => {
      const markup = html.split('<article ').find((part) => part.includes('id="' + id + '"'));
      if (!markup) return null;
      return {
        id, dataset: { videoId: id.slice(6) }, style: {}, setAttribute() {},
        classList: { add() {}, contains: () => true }, closest: () => ({}),
        querySelector: (key) => key === "h3" ? { textContent: /<h3>([^<]+)<\/h3>/.exec(markup)[1] } :
          { getAttribute: () => /<img[^>]+src="([^"]+)"/.exec(markup)[1] }
      };
    }
  };
  const window = {
    location, setTimeout, clearTimeout, addEventListener() {},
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
    window, document, URL, localStorage: {
      getItem: (key) => storage[key],
      setItem: (key, value) => { storage[key] = value; }
    },
    DOMParser: class {
      parseFromString() {
        return { querySelector: () => mode === "malformed" ? {} : null, querySelectorAll: () => entries };
      }
    },
    fetch: async (url) => url === "files/content/video-index.json"
      ? { ok: true, json: async () => local }
      : mode === "offline" ? { ok: false } : { ok: true, json: async () => ({ contents: "<feed/>" }) }
  });
  await window.SiteYoutubeFeed.load({ site: { youtubeChannelId: "channel", currentLocale: locale } });
  return { html, trace, positioned, preview };
}

async function main() {
  for (const locale of ["uk", "en", "bg"]) {
    const cold = await open({ locale });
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

  const filtered = {
    items: catalogue.items.filter((video) => video.id !== videoId)
      .map((video) => video.id === expected[1] ? { ...video, enabled: false } : video)
  };
  const hidden = await open({ storage, mode: "rss", entries: [current, entry(expected[1], "2026-11-17", 100)], local: filtered });
  assert.ok(hidden.trace.every((ids) => !ids.includes(videoId) && !ids.includes(expected[1])));
  console.log("YouTube grid regression passed: cache, stale and failed RSS, order, exclusions, localization, archive and preview.");
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
