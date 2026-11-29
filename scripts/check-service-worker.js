const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { createHash, webcrypto } = require('node:crypto');
const source = fs.readFileSync('sw.js', 'utf8');
const appShell = JSON.parse(source.match(/const APP_SHELL = (\[[\s\S]*?\]);/)[1]);
const shellFile = (url) => new URL(url, 'https://iva.net.ua/').pathname.slice(1) || 'index.html';
const shellHashes = Object.fromEntries(appShell.filter((url) => /\.(?:js|css|html|webmanifest)$/.test(url) || url === './')
  .map((url) => {
    const text = fs.readFileSync(shellFile(url), 'utf8').replace(/^\uFEFF+/, '').replace(/\r\n/g, '\n');
    return [url, createHash('sha256').update(text).digest('hex')];
  }));
const hashBlock = 'const SHELL_HASHES = ' + JSON.stringify(shellHashes, null, 2) + ';';
const currentBlock = /const SHELL_HASHES = \{[\s\S]*?\};/;
if (process.argv.includes('--write-shell-hashes')) {
  fs.writeFileSync('sw.js', source.replace(currentBlock, hashBlock));
  process.exit(0);
}
assert.equal(source.match(currentBlock)[0], hashBlock, 'Run node scripts/check-service-worker.js --write-shell-hashes after changing immutable app-shell files.');

async function testInstall(fault) {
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
      has: async () => false,
      open: async () => {
        opened += 1;
        return { async put(url) {
          if (fault === 'quota') throw new Error('quota');
          stored.push(url);
        } };
      },
      async delete(name) { deleted.push(name); }
    },
    async fetch(request) {
      requests.push(request);
      const file = shellFile(request.url);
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
  } else {
    await pending;
    assert.deepEqual(stored, appShell.map((file) => new URL(file, 'https://iva.net.ua/').href));
  }
  assert.equal(promoted, 0);
  assert.equal(requests.length, appShell.length);
  assert.ok(requests.every((r) => r.cache === 'reload' && /\?app-shell=ihnatiev-site-v/.test(r.url)));
}
function setup({ cached, shell, response, offline = false, quota = false, cacheUnavailable = false } = {}) {
  const listeners = {}, writes = [], deleted = [];
  const context = {
    URL, Response,
    self: { location: { origin: 'https://iva.net.ua' }, registration: { scope: 'https://iva.net.ua/' }, clients: { claim: async () => {} },
      addEventListener: (name, handler) => { listeners[name] = handler; } },
    caches: {
      match: async (request) => {
        if (cacheUnavailable) throw new Error("Storage blocked");
        const match = request === "./index.html" ? shell : cached;
        return match && match.clone();
      },
      open: async () => ({ match: async () => {
        if (cacheUnavailable) throw new Error('Storage blocked');
        return cached && cached.clone();
      }, put: async (request, value) => {
        if (quota) throw new Error('QuotaExceededError');
        writes.push(await value.text());
      } }),
      keys: async () => ['ihnatiev-site-old', 'unrelated-app-cache'],
      delete: async (key) => deleted.push(key)
    },
    fetch: async () => { if (offline) throw new Error('offline'); return response.clone(); }
  };
  vm.runInNewContext(source, context);
  return { writes, deleted, async request(path, mode = 'cors', range = false, destination = mode === 'navigate' ? 'document' : '', deferBackground = false) {
    let result;
    const background = [];
    listeners.fetch({ request: { method: 'GET', url: 'https://iva.net.ua' + path, mode, destination,
      headers: new Headers(range ? { Range: 'bytes=0-10' } : {}) },
      respondWith: (promise) => { result = promise; }, waitUntil: (promise) => background.push(promise) });
    const resolved = await result;
    if (deferBackground) return { response: resolved, background: Promise.all(background) };
    await Promise.all(background);
    return resolved;
  }, async activate() { let done; listeners.activate({ waitUntil: p => { done = p; } }); await done; } };
}
(async () => {
  for (const fault of [undefined, 404, 500, 'disconnect', 'html', 'mislabeled', 'stale', 'quota']) {
    await testInstall(fault);
  }
  for (const [path, mode] of [['/other.html', 'navigate'], ['/files/content/home.json', 'cors'], ['/asset.js', 'cors']]) {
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
  await refresh.activate();
  assert.deepEqual(refresh.deleted, ['ihnatiev-site-old']);
  console.log('Service worker checks passed: HTTP errors, offline app shell, PDF response isolation, quota, background refresh, ranges, cache isolation.');
})().catch(error => { console.error(error); process.exitCode = 1; });
