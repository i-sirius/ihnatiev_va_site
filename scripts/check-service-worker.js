const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { createHash, webcrypto } = require('node:crypto');
const source = fs.readFileSync('sw.js', 'utf8');
const appShell = JSON.parse(source.match(/const APP_SHELL = (\[[\s\S]*?\]);/)[1]);
const shellFile = (url) => new URL(url, 'https://iva.net.ua/').pathname.slice(1) || 'index.html';
const shellHashes = Object.fromEntries(appShell.filter((url) => /\.(?:js|css|html|webmanifest|png|ico)$/.test(url))
  .map((url) => {
    const bytes = fs.readFileSync(shellFile(url));
    const body = /\.(?:png|ico)$/.test(url) ? bytes : bytes.toString('utf8').replace(/^\uFEFF+/, '').replace(/\r\n/g, '\n');
    return [url, createHash('sha256').update(body).digest('hex')];
  }));
const hashBlock = 'const SHELL_HASHES = ' + JSON.stringify(shellHashes, null, 2) + ';';
const currentBlock = /const SHELL_HASHES = \{[\s\S]*?\};/;
if (process.argv.includes('--write-shell-hashes')) {
  fs.writeFileSync('sw.js', source.replace(currentBlock, hashBlock));
  process.exit(0);
}
assert.equal(source.match(currentBlock)[0], hashBlock, 'Run node scripts/check-service-worker.js --write-shell-hashes after changing immutable app-shell files.');
for (const font of ['Literata-opsz-wght', 'Manrope-wght']) {
  assert.match(fs.readFileSync('css/theme.css', 'utf8'), new RegExp(font + '\\.woff2'));
  assert.equal(fs.readFileSync('files/fonts/' + font + '.woff2').subarray(0, 4).toString(), 'wOF2');
}

const origin = 'https://iva.net.ua/';
const keyOf = request => new URL(typeof request === 'string' ? request : request.url, origin).href;
const shellCache = name => name.startsWith('ihnatiev-site-shell:');
function createStorage() {
  const entries = new Map();
  const caches = {
    async has(name) { return entries.has(name); },
    async keys() { return [...entries.keys()]; },
    async delete(name) { return entries.delete(name); },
    async open(name) {
      if (!entries.has(name)) entries.set(name, new Map());
      const data = entries.get(name);
      return {
        async match(request) { return data.get(keyOf(request))?.clone(); },
        async put(request, response) { data.set(keyOf(request), response.clone()); },
        async delete(request) { return data.delete(keyOf(request)); }
      };
    },
    async match(request, { cacheName }) { return entries.get(cacheName)?.get(keyOf(request))?.clone(); }
  };
  return { entries, caches };
}

async function testInstall(fault, httpCache = '') {
  const { entries, caches } = createStorage();
  const listeners = {}, stored = [], deleted = [], requests = [];
  let promoted = 0;
  let opened = 0;
  vm.runInNewContext(source, {
    URL, Request, Response, TextEncoder, crypto: webcrypto,
    self: {
      registration: { scope: 'https://iva.net.ua/' },
      addEventListener(name, handler) { listeners[name] = handler; },
      skipWaiting() { promoted += 1; }
    },
    caches: {
      ...caches,
      open: async (name) => {
        const cache = await caches.open(name);
        if (!shellCache(name)) return cache;
        opened += 1;
        return { ...cache, async put(url, response) {
          if (fault === 'quota') throw new Error('quota');
          if (!url.includes('/.pwa-cache/')) stored.push(url);
          return cache.put(url, response);
        } };
      },
      async delete(name) { deleted.push(name); return caches.delete(name); }
    },
    async fetch(request) {
      requests.push(request);
      const file = shellFile(request.url);
      if (request.cache === 'only-if-cached') {
        if (file !== 'css/theme.css' || !httpCache) return new Response(null, { status: 504 });
        return new Response(httpCache === 'verified' ? fs.readFileSync(file) : 'stale CSS', {
          headers: { 'Content-Type': 'text/css' }
        });
      }
      if (file === 'config.js' && fault === 'disconnect') throw new Error('offline');
      if (file === 'config.js' && (fault === 404 || fault === 500)) return new Response(null, { status: fault });
      if (file === 'config.js' && fault === 'html') return new Response('<html>', { headers: { 'Content-Type': 'text/html' } });
      if (file === 'files/content/pages.json' && fault === 'mislabeled') {
        return new Response('<html>', { headers: { 'Content-Type': 'application/json' } });
      }
      const types = { js: 'text/javascript', html: 'text/html', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json' };
      const body = file === 'config.js' && fault === 'stale' ? 'old config' : fs.readFileSync(file);
      return new Response(body, { headers: { 'Content-Type': types[file.split('.').pop()] || 'image/png' } });
    }
  });
  let pending;
  listeners.install({ waitUntil(promise) { pending = promise; } });
  if (fault) {
    await assert.rejects(pending);
    assert.equal(opened, fault === 'quota' ? 1 : 0);
    assert.equal(deleted.length, fault === 'quota' ? 1 : 0);
    assert.equal(stored.length, 0);
    assert.equal([...entries.keys()].filter(shellCache).length, 0);
  } else {
    await pending;
    assert.deepEqual(stored, appShell.map((file) => new URL(file, 'https://iva.net.ua/').href));
  }
  assert.equal(promoted, 0);
  const reloads = requests.filter(r => r.cache === 'reload');
  const cacheOnly = requests.filter(r => r.cache === 'only-if-cached');
  assert.equal(reloads.length, appShell.length - (httpCache === 'verified' ? 1 : 0));
  assert.equal(cacheOnly.length, Object.keys(shellHashes).length);
  assert.ok(cacheOnly.every(r => r.mode === 'same-origin' && !new URL(r.url).search));
  assert.ok(reloads.every(r => /\?app-shell=ihnatiev-site-v[^&]+%3A[a-f0-9]{64}$/.test(r.url)));
  assert.ok(!requests.some(r => new URL(r.url).pathname === '/'));
}
function setup({ cached, shell, response, offline = false, quota = false, cacheUnavailable = false, legacy = false } = {}) {
  const listeners = {}, writes = [];
  let fetchCount = 0;
  const context = {
    URL, Response, TextEncoder, AbortController: legacy ? undefined : AbortController, setTimeout, clearTimeout, crypto: webcrypto,
    self: { location: { origin: 'https://iva.net.ua' }, registration: { scope: 'https://iva.net.ua/' }, clients: { claim: async () => {} },
      addEventListener: (name, handler) => { listeners[name] = handler; } },
    caches: {
      match: async (request) => {
        if (cacheUnavailable) throw new Error("Storage blocked");
        const match = keyOf(request) === origin + "index.html" ? shell : cached;
        return match && match.clone();
      },
      open: async () => ({ put: async (request, value) => {
        if (quota) throw new Error('QuotaExceededError');
        writes.push(await value.text());
      } })
    },
    fetch: async () => {
      fetchCount++;
      if (offline) throw new Error('offline');
      return (await response).clone();
    }
  };
  vm.runInNewContext(source, context);
  return { writes, get fetchCount() { return fetchCount; }, async request(path, mode = 'cors', range = false, destination = mode === 'navigate' ? 'document' : '', deferBackground = false) {
    let result;
    const background = [];
    listeners.fetch({ request: { method: 'GET', url: 'https://iva.net.ua' + path, mode, destination,
      headers: new Headers(range ? { Range: 'bytes=0-10' } : {}) },
      respondWith: (promise) => { result = promise; }, waitUntil: (promise) => background.push(promise) });
    const resolved = await result;
    if (deferBackground) return { response: resolved, background: Promise.all(background) };
    await Promise.all(background);
    return resolved;
  } };
}

async function testVersionIsolation() {
  const { entries, caches } = createStorage();
  const legacy = /^const RUNTIME_CACHE_NAME = "([^"]+)"/m.exec(source)[1];
  const originalBase = /^const CACHE_NAME = "([^"]+)"/m.exec(source)[1];
  const nextBase = originalBase + "-simulated-release";
  const runtime = await caches.open(legacy);
  const paths = ['./contact.html', './css/theme.css', './app.js', './icons/favicon.ico', './files/media/logo-light.png'];
  for (const path of paths) await runtime.put(path, new Response('production ' + path));
  await runtime.put('/files/content/home.json', new Response('cached CMS'));
  await runtime.put('/files/downloads/offline.pdf', new Response('%PDF', { headers: { 'Content-Type': 'application/pdf' } }));
  await caches.open('unrelated');
  const registration = { scope: origin, installing: null, waiting: null };
  let windows = ['tab1', 'tab2'];
  let claims = 0;
  function worker(label, { gate, fault } = {}) {
    const listeners = {};
    const reloads = [];
    const overrides = new Map(paths.map(path => [shellFile(path), label + ' ' + path]));
    const hashes = Object.fromEntries(Object.entries(shellHashes).map(([path, hash]) => [
      path, overrides.has(shellFile(path)) ? createHash('sha256').update(overrides.get(shellFile(path))).digest('hex') : hash
    ]));
    const candidate = source.replace(/^const CACHE_NAME = "[^"]+"/m, 'const CACHE_NAME = "' + nextBase + '"')
      .replace(currentBlock, 'const SHELL_HASHES = ' + JSON.stringify(hashes) + ';');
    vm.runInNewContext(candidate, {
      URL, Request, Response, TextEncoder, crypto: webcrypto, caches,
      self: { registration, location: { origin: new URL(origin).origin },
        addEventListener: (name, fn) => { listeners[name] = fn; },
        clients: { matchAll: async () => windows.map(id => ({ id, url: origin + 'contact.html' })), claim: async () => { claims++; } } },
      async fetch(request) {
        if (request.cache === 'only-if-cached') return new Response(null, { status: 504 });
        const path = shellFile(request.url);
        reloads.push(path);
        if (path === 'app.js') {
          if (gate) await gate;
          if (fault === 'http') return new Response(null, { status: 503 });
        }
        const types = { js: 'text/javascript', html: 'text/html', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json' };
        return new Response(path === 'app.js' && fault === 'hash' ? 'incorrect' :
          overrides.get(path) || fs.readFileSync(path), {
          headers: { 'Content-Type': types[path.split('.').pop()] || 'image/png' }
        });
      }
    });
    function event(name, data = {}) {
      let result;
      listeners[name]({ ...data, waitUntil: promise => { result = promise; } });
      return result;
    }
    return {
      event, reloads,
      async read(path, clientId, navigation = false) {
        let result;
        listeners.fetch({
          clientId, request: { url: keyOf(path), method: 'GET', headers: new Headers(),
            mode: navigation ? 'navigate' : 'cors', destination: navigation ? 'document' : '' },
          respondWith: promise => { result = promise; }
        });
        return (await result).text();
      }
    };
  }
  async function assertShell(sw, clientId, label) {
    for (const path of paths) assert.equal(await sw.read(path, clientId), label + ' ' + path);
  }
  const a = worker('A');
  await a.event('install');
  const canonicalHome = await a.read('/index.html', '', true);
  assert.equal(await a.read('/', '', true), canonicalHome);
  assert.equal(await (await runtime.match('./app.js')).text(), 'production ./app.js');
  await a.event('activate');
  await assertShell(a, 'tab1', 'production');
  assert.equal(await a.read(paths[0], '', true), 'A ' + paths[0]);
  windows = ['tab1a', 'tab2'];
  await a.event('message', { data: { type: 'PWA_CLIENT_READY' } });
  await assertShell(a, 'tab2', 'production');
  windows = ['tab1a', 'tab2a'];
  await a.event('message', { data: { type: 'PWA_CLIENT_READY' } });
  assert.equal(await runtime.match('./app.js'), undefined);
  assert.equal(await (await runtime.match('/files/content/home.json')).text(), 'cached CMS');
  assert.equal(await (await runtime.match('/files/downloads/offline.pdf')).text(), '%PDF');
  const nameA = [...entries.keys()].find(shellCache);
  assert.ok(nameA.includes(':' + nextBase + ':') && !nameA.includes(':' + legacy + ':'));
  await runtime.put('./icons/favicon.ico', new Response('stale runtime icon'));
  await runtime.put('./files/media/logo-light.png', new Response('stale runtime logo'));
  await assertShell(a, 'tab1a', 'A');

  let release;
  const b = worker('B', { gate: new Promise(resolve => { release = resolve; }) });
  registration.installing = b;
  const installation = b.event('install');
  await assertShell(a, 'tab1a', 'A');
  release();
  await installation;
  assert.ok(!b.reloads.includes('css/base.css'), 'An unchanged, verified active-shell asset is reused');
  assert.ok(b.reloads.includes('app.js'), 'A changed asset must be downloaded');
  registration.installing = null;
  registration.waiting = b;
  const nameB = [...entries.keys()].find(name => shellCache(name) && name !== nameA);
  assert.ok(nameB, 'Same base name must produce a distinct shell');
  await assertShell(a, 'tab1a', 'A');
  await assertShell(a, 'tab2a', 'A');

  registration.waiting = null;
  await b.event('activate');
  await assertShell(b, 'tab2a', 'A');
  assert.equal(await b.read(paths[0], 'tab1a', true), 'B ' + paths[0]);
  windows = ['tab1b', 'tab2a'];
  await b.event('message', { data: { type: 'PWA_CLIENT_READY' } });
  await assertShell(b, 'tab1b', 'B');
  await assertShell(b, 'tab2a', 'A');
  assert.ok(await caches.has(nameA));
  windows = ['tab1b', 'tab2b'];
  await b.event('message', { data: { type: 'PWA_CLIENT_READY' } });
  assert.equal(await caches.has(nameA), false);
  assert.equal(await caches.has('unrelated'), true);
  assert.equal(claims, 2);

  for (const fault of ['http', 'hash']) {
    await assert.rejects(worker('broken-' + fault, { fault }).event('install'));
    await assertShell(b, 'tab1b', 'B');
    assert.deepEqual([...entries.keys()].filter(shellCache), [nameB]);
  }
  for (let version = 0; version < 6; version++) {
    await worker('candidate-' + version).event('install');
    assert.ok([...entries.keys()].filter(shellCache).length <= 4, 'Superseded waiting builds must be bounded');
    await assertShell(b, 'tab1b', 'B');
  }
}

async function testContentRefresh() {
  const json = (data, date = 'Mon, 21 Dec 2026 10:00:00 GMT') =>
    new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json', 'Last-Modified': date } });
  const path = '/files/content/home.json';
  const home = (title) => ({ uk: { aboutHeading: title } });
  const cached = json(home('cached'));
  const updated = json(home('updated'), 'Tue, 22 Dec 2026 10:00:00 GMT');
  let finish;
  const sw = setup({ cached, response: new Promise(resolve => { finish = resolve; }) });
  const read = () => sw.request(path, 'cors', false, '', true);
  const [one, two] = await Promise.all([read(), read()]);
  assert.deepEqual(await one.response.json(), home('cached'));
  assert.deepEqual(await two.response.json(), home('cached'));
  assert.equal(sw.fetchCount, 1, 'Two clients share one validation and write');
  assert.deepEqual(sw.writes, []);
  finish(updated);
  await Promise.all([one.background, two.background]);
  assert.deepEqual(sw.writes, [JSON.stringify(home('updated'))]);

  for (const response of [
    json(home('older'), 'Sun, 20 Dec 2026 10:00:00 GMT'),
    new Response('{bad', { headers: { 'Content-Type': 'application/json' } }),
    json(null),
    new Response(null, { status: 503 })
  ]) {
    const fallback = setup({ cached, response });
    assert.deepEqual(await (await fallback.request(path)).json(), home('cached'));
    assert.deepEqual(fallback.writes, []);
  }
  const fresh = setup({ response: updated, quota: true });
  assert.deepEqual(await (await fresh.request(path)).json(), home('updated'));
  const legacy = setup({ cached, response: updated, legacy: true });
  assert.deepEqual(await (await legacy.request(path)).json(), home('updated'));
  const offline = setup({ cached, offline: true });
  assert.deepEqual(await (await offline.request(path)).json(), home('cached'));

  const catalogue = setup({
    cached: json({ items: [{ id: 'newUpload01' }] }),
    response: new Promise(resolve => { finish = resolve; })
  });
  const pending = catalogue.request('/files/content/video-index.json');
  assert.equal(await Promise.race([pending.then(() => 'shown'), new Promise(resolve => setTimeout(() => resolve('waiting'), 550))]), 'waiting');
  finish(json({ items: [{ id: 'newUpload01', enabled: false }] }));
  assert.deepEqual(await (await pending).json(), { items: [{ id: 'newUpload01', enabled: false }] });

  const invalidByPath = {
    'content/home.json': { uk: {} },
    'content/activities.json': { uk: { '1': [] } },
    'content/pages.json': { uk: { contact: {} } },
    'content/publications.json': { items: [{}] },
    'content/social-links.json': { links: [{}] },
    'content/audio.json': { items: [{}] },
    'content/video-index.json': { items: [{ id: 'bad' }] },
    'content/search-sections.json': { pageKeywords: {}, sections: [{}] },
    'search/pdf-text-index.json': { documents: { bad: 'text' }, sourceHashes: {} },
    'search/site-search-index.json': { items: [{}] },
    'downloads/search-index.json': { items: [{}] },
    'downloads/files.json': { monographs: [], articles: [{ files: {} }] },
    'activity2/files.json': { files: [{}] },
    'media/activity1/photos.json': { images: [{}] },
    'media/previews/activity1.json': { gallery: { bad: { width: 10, height: 10, webp: '/wrong.webp 10w', fallback: '/wrong.jpg' } }, heroes: {} }
  };
  for (const [file, malformed] of Object.entries(invalidByPath)) {
    const valid = JSON.parse(fs.readFileSync('files/' + file, 'utf8'));
    const sw = setup({ cached: json(valid), response: json(malformed) });
    assert.deepEqual(await (await sw.request('/files/' + file)).json(), valid, file);
    assert.deepEqual(sw.writes, [], file);
    const fresh = setup({ response: json(valid) });
    assert.equal((await fresh.request('/files/' + file)).status, 200, file);
    assert.equal(fresh.writes.length, 1, file);
  }
  const photoList = setup({ cached: json({ images: [{ src: '/old.jpg' }] }), response: json({ images: [{ src: '/new.jpg' }] }) });
  assert.deepEqual(await (await photoList.request('/files/media/activity1/photos.json')).json(), { images: [{ src: '/new.jpg' }] });
  const manifestPath = '/files/media/previews/activity1.json';
  const manifest = JSON.parse(fs.readFileSync('.' + manifestPath, 'utf8'));
  const previewUpdate = setup({ cached: json({ gallery: {}, heroes: {} }), response: json(manifest) });
  assert.deepEqual(await (await previewUpdate.request(manifestPath)).json(), manifest);
}

(async () => {
  for (const fault of [undefined, 404, 500, 'disconnect', 'html', 'mislabeled', 'stale', 'quota']) {
    await testInstall(fault);
  }
  await testInstall(undefined, 'verified');
  await testInstall(undefined, 'stale');
  await testVersionIsolation();
  await testContentRefresh();
  for (const [path, mode] of [['/other.html', 'navigate'], ['/asset.js', 'cors']]) {
    for (const status of [404, 500, 503]) {
      const sw = setup({ cached: new Response('working'), response: new Response('error', { status }) });
      assert.equal(await (await sw.request(path, mode)).text(), 'working');
      assert.deepEqual(sw.writes, []);
    }
    const offline = setup({ cached: new Response('offline copy'), offline: true });
    assert.equal(await (await offline.request(path, mode)).text(), 'offline copy');
    const empty = setup({ offline: true });
    assert.equal((await empty.request(path, mode)).type, 'error');
    const validResponse = () => new Response('fresh', { headers: { 'Content-Type': 'application/json' } });
    const quota = setup({ response: validResponse(), quota: true });
    assert.equal(await (await quota.request(path, mode)).text(), 'fresh');
    const blocked = setup({ response: validResponse(), cacheUnavailable: true, quota: true });
    assert.equal(await (await blocked.request(path, mode)).text(), 'fresh');
    const fresh = setup({ response: validResponse() });
    assert.equal(await (await fresh.request(path, mode)).text(), 'fresh');
    assert.deepEqual(fresh.writes, ['fresh']);
  }
  const refresh = setup({ cached: new Response('old'), response: new Response('new') });
  assert.equal(await (await refresh.request('/asset.js')).text(), 'old');
  assert.deepEqual(refresh.writes, ['new']);
  assert.equal(await refresh.request('/photo.jpg', 'cors', true), undefined);
  for (const font of ['Literata-opsz-wght', 'Manrope-wght']) {
    const path = '/files/fonts/' + font + '.woff2';
    const response = () => new Response('woff2', { headers: { 'Content-Type': 'font/woff2' } });
    const warm = setup({ response: response() });
    assert.equal(await (await warm.request(path)).text(), 'woff2');
    assert.deepEqual(warm.writes, ['woff2']);
    const offline = setup({ cached: response(), offline: true });
    assert.equal(await (await offline.request(path)).text(), 'woff2');
  }
  const pdfPath = '/files/activity2/guide.pdf';
  const html = () => new Response('<!doctype html>', { headers: { 'Content-Type': 'text/html' } });
  const pdf = () => new Response('%PDF-1.7', { headers: { 'Content-Type': 'application/pdf' } });
  const missingPdf = setup({ offline: true, cached: html(), shell: html() });
  assert.equal((await missingPdf.request(pdfPath, 'navigate', false, 'iframe')).type, 'error');
  assert.equal((await missingPdf.request(pdfPath, 'navigate')).type, 'error');
  const offlinePage = setup({ offline: true, shell: html() });
  assert.equal(await (await offlinePage.request('/other.html', 'navigate')).text(), '<!doctype html>');
  const pinned = setup({ cached: new Response('verified asset'), response: html() });
  assert.equal(await (await pinned.request('/app.js')).text(), 'verified asset');
  assert.deepEqual(pinned.writes, []);
  const fallback = setup({ response: html(), shell: html() });
  assert.equal((await fallback.request(pdfPath, 'navigate', false, 'iframe')).status, 502);
  assert.deepEqual(fallback.writes, []);
  const warmPdf = setup({ cached: pdf(), response: html(), shell: html() });
  assert.equal(await (await warmPdf.request(pdfPath)).text(), '%PDF-1.7');
  assert.deepEqual(warmPdf.writes, []);
  const onlinePdf = setup({ response: pdf() });
  assert.equal(await (await onlinePdf.request(pdfPath)).text(), '%PDF-1.7');
  assert.deepEqual(onlinePdf.writes, ['%PDF-1.7']);
  assert.equal(await onlinePdf.request(pdfPath, 'cors', true), undefined);
  let streamController;
  const streamingPdf = setup({ response: new Response(new ReadableStream({
    start(controller) { streamController = controller; }
  }), { headers: { 'Content-Type': 'application/pdf' } }) });
  const streamTimeout = AbortSignal.timeout(1000);
  const stream = await Promise.race([
    streamingPdf.request(pdfPath, "cors", false, "", true),
    new Promise((_, reject) => streamTimeout.addEventListener("abort", () => reject(new Error("PDF headers waited for the cache write"))))
  ]);
  assert.equal(stream.response.status, 200);
  assert.deepEqual(streamingPdf.writes, []);
  streamController.enqueue(new TextEncoder().encode("%PDF-1.7"));
  streamController.close();
  assert.equal(await stream.response.text(), "%PDF-1.7");
  await stream.background;
  assert.deepEqual(streamingPdf.writes, ["%PDF-1.7"]);
  const worker = '/files/vendor/pdfjs-6.5.438/build/pdf.worker.min.mjs';
  const bogusWorker = setup({ cached: html(), response: html(), shell: html() });
  assert.equal((await bogusWorker.request(worker)).status, 502);
  assert.deepEqual(bogusWorker.writes, []);
  const cachedWorker = setup({ cached: new Response('pdf-worker'), offline: true });
  assert.equal(await (await cachedWorker.request(worker)).text(), 'pdf-worker');
  console.log('Service worker checks passed: production migration, concurrent shells, client pinning, cache cleanup, failed installs, offline, PDF, ranges, WOFF2.');
})().catch(error => { console.error(error); process.exitCode = 1; });
