const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
(async () => {
  const galleryUrl = 'files/media/activity1/photos.json';
  const manifestUrl = 'files/media/previews/activity1.json';
  const photos = [{ src: '/good.jpg', altEn: 'Caption' }, { src: '/new.jpg' }];
  const preview = { width: 100, height: 75, fallback: '/files/media/previews/activity1/small.jpg',
    webp: '/files/media/previews/activity1/small.webp 100w' };
  const visited = [];
  let unavailable = false;
  const context = {
    URL,
    document: { documentElement: { lang: 'en' } },
    window: { location: { href: 'https://example.test/activity1.html', origin: 'https://example.test' } },
    Image: class { constructor() { assert.fail('Gallery must not probe originals'); } },
    fetch: async (url, options) => {
      visited.push(url);
      assert.ok([galleryUrl, manifestUrl].includes(url));
      assert.equal(options.cache, 'no-cache');
      if (unavailable) throw new Error('Manifest unavailable');
      return { ok: true, json: async () => url === galleryUrl ? photos : { gallery: { '/good.jpg': preview } } };
    }
  };
  vm.runInNewContext(fs.readFileSync('js/content-loader.js', 'utf8'), context);
  let result;
  let rendered;
  context.window.SiteContentLoader.loadActivityGallery({
    id: '1',
    setActivityGalleryPromise(promise) { if (promise) result = promise; },
    renderGallery(selector, items) { rendered = items; }
  });
  const items = await result;
  assert.deepEqual(visited, [galleryUrl, manifestUrl]);
  assert.equal(items, rendered);
  assert.deepEqual(Array.from(items, item => item.src), ['/good.jpg', '/new.jpg']);
  assert.equal(items[0].preview, preview);
  assert.equal(items[0].alt, 'Caption');
  assert.equal(items[1].preview, undefined);
  unavailable = true;
  assert.equal(Object.keys(await context.window.SiteContentLoader.loadActivityPreviews('1')).length, 0);
  unavailable = false;
  assert.equal((await context.window.SiteContentLoader.loadActivityPreviews('1')).gallery['/good.jpg'], preview);
  const attributes = new Map([['src', preview.fallback]]);
  const sourceAttributes = new Map([['srcset', preview.webp]]);
  const source = { getAttribute: key => sourceAttributes.get(key), set srcset(value) { sourceAttributes.set('srcset', value); } };
  const picture = { dataset: { activityHeroPreview: '/old.jpg' }, querySelector: () => source };
  const hero = { dataset: {}, closest: () => picture, getAttribute: key => attributes.get(key),
    setAttribute: (key, value) => attributes.set(key, value) };
  let manifest = {};
  context.document.querySelector = () => hero;
  context.window.SiteContentLoader.loadActivityPreviews = async () => manifest;
  vm.runInNewContext(fs.readFileSync('js/page-content.js', 'utf8'), context);
  const setHero = () => context.window.SitePageContent.applyActivityChrome({
    pageType: 'activity', activityId: '1', site: { activities: { 1: { heroImage: { src: '/new.jpg' } } } }
  });
  for (const candidate of [{}, { heroes: {} }, { heroes: { '/new.jpg': { ...preview, fallback: '/broken.jpg' } } }]) {
    manifest = candidate;
    setHero();
    await Promise.resolve();
    assert.equal(attributes.get('src'), preview.fallback);
    assert.equal(sourceAttributes.get('srcset'), preview.webp);
    assert.equal(picture.dataset.activityHeroPreview, '/old.jpg');
  }
  const updated = { ...preview, fallback: '/files/media/previews/activity1/new.jpg', webp: '/files/media/previews/activity1/new.webp 100w' };
  manifest = { heroes: { '/new.jpg': updated } };
  setHero();
  await Promise.resolve();
  assert.equal(attributes.get('src'), updated.fallback);
  assert.equal(sourceAttributes.get('srcset'), updated.webp);
  setHero();
  await Promise.resolve();
  assert.equal(picture.dataset.activityHeroPreview, '/new.jpg');
  manifest = { heroes: { '/new.jpg': { ...updated, fallback: '/files/media/previews/activity1/replacement.jpg' } } };
  setHero();
  await Promise.resolve();
  assert.match(attributes.get('src'), /replacement\.jpg$/);

  let reloads = 0, sent = 0;
  const listeners = {};
  const updateContext = {
    window: { location: { reload() { reloads++; } }, setTimeout: () => 1, clearTimeout() {} },
    navigator: { serviceWorker: { controller: null, addEventListener: (name, fn) => { listeners[name] = fn; } } },
    document: { hidden: true }
  };
  vm.runInNewContext(fs.readFileSync('js/app-update.js', 'utf8'), updateContext);
  const registration = { waiting: null, addEventListener() {} };
  const updater = updateContext.window.SiteAppUpdate;
  updater.handleRegistration(registration);
  updateContext.navigator.serviceWorker.controller = {};
  listeners.controllerchange();
  assert.equal(reloads, 0, 'First installation must not reload');
  listeners.controllerchange();
  assert.equal(reloads, 0, 'Another tab updating must not reload this tab');
  registration.waiting = { postMessage(message) { assert.equal(message.type, 'SKIP_WAITING'); sent++; } };
  updater.activateWaitingWorker();
  updater.activateWaitingWorker();
  assert.equal(sent, 1);
  listeners.controllerchange();
  listeners.controllerchange();
  assert.equal(reloads, 1, 'Explicit update must reload exactly once');
  await testManualRefresh();
  console.log('UI lifecycle checks passed: gallery previews, first installation, explicit update.');
})().catch(error => { console.error(error); process.exitCode = 1; });

async function testManualRefresh() {
  const code = fs.readFileSync('js/app-update.js', 'utf8');
  function scenario() {
    const timers = new Map(), listeners = new Map();
    const title = {}, other = {}, classes = { add() {}, remove() {} };
    const toast = { classList: classes, querySelector: (key) => ({
      '[data-app-update-title]': title, '[data-app-update-description]': other
    })[key] };
    let time = 0, next = 0, reloads = 0, sent = 0, checks = 0;
    const registration = { addEventListener() {}, update: async () => { checks++; await update(); } };
    let update = async () => {};
    const window = {
      location: { reload() { reloads++; } },
      setTimeout(fn, delay) { timers.set(++next, { deadline: time + delay, fn }); return next; },
      clearTimeout(id) { timers.delete(id); }
    };
    const navigator = { serviceWorker: { controller: {}, getRegistration: async () => registration,
      addEventListener: (name, fn) => listeners.set(name, fn) } };
    vm.runInNewContext(code, { window, navigator, document: { hidden: true, documentElement: { lang: 'en' },
      querySelector: (key) => key === '[data-app-update-toast]' ? toast : { classList: classes } } });
    const changes = new Set();
    const worker = {
      state: 'installing',
      addEventListener: (_, fn) => changes.add(fn),
      removeEventListener: (_, fn) => changes.delete(fn),
      postMessage() { sent++; }
    };
    return { api: window.SiteAppUpdate, registration, title, worker, listeners,
      state: () => ({ reloads, sent, checks }), setUpdate(fn) { update = fn; },
      change(state) { worker.state = state; [...changes].forEach(fn => fn()); },
      tick(delay) {
        time += delay;
        [...timers].forEach(([id, task]) => {
          if (task.deadline <= time && timers.delete(id)) task.fn();
        });
      }
    };
  }
  const settle = () => new Promise(resolve => setImmediate(resolve));
  const parallel = scenario();
  let release;
  parallel.setUpdate(() => new Promise(resolve => { release = resolve; }));
  const auto = parallel.api.checkForAppUpdate();
  await settle();
  const manual = parallel.api.refreshApplication();
  parallel.registration.installing = parallel.worker;
  release();
  await settle();
  parallel.tick(5000);
  assert.deepEqual(parallel.state(), { reloads: 0, sent: 0, checks: 1 });
  parallel.registration.waiting = parallel.worker;
  parallel.change('installed');
  assert.equal(await auto, true);
  await manual;
  assert.deepEqual(parallel.state(), { reloads: 0, sent: 1, checks: 1 });
  parallel.listeners.get('controllerchange')();
  parallel.listeners.get('controllerchange')();
  assert.equal(parallel.state().reloads, 1);

  const slow = scenario();
  slow.registration.installing = slow.worker;
  const pending = slow.api.refreshApplication();
  await settle();
  slow.tick(30000);
  await pending;
  assert.equal(slow.state().reloads, 0);
  assert.match(slow.title.textContent, /taking longer/);
  const broken = scenario();
  broken.registration.installing = broken.worker;
  const failure = broken.api.refreshApplication();
  await settle();
  broken.change('redundant');
  await failure;
  assert.equal(broken.state().reloads, 0);
  assert.match(broken.title.textContent, /Unable/);
  const current = scenario();
  await current.api.refreshApplication();
  assert.equal(current.state().reloads, 1);
  const rejected = scenario();
  rejected.setUpdate(async () => { throw new Error('HTTP 503'); });
  await rejected.api.refreshApplication();
  assert.match(rejected.title.textContent, /Unable/);
  assert.equal(rejected.state().reloads, 0);
}
