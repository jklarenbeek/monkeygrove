import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = (p) => new URL(`../${p}`, import.meta.url);

test('PWA app icons are present (generated into public/)', () => {
  for (const f of ['public/pwa-192.png', 'public/pwa-512.png', 'public/pwa-maskable-512.png', 'public/apple-touch-icon.png']) {
    assert.ok(existsSync(root(f)), `${f} exists`);
  }
});

test('vite config registers an offline-capable, installable PWA', () => {
  const cfg = readFileSync(root('vite.config.js'), 'utf8');
  assert.match(cfg, /VitePWA\(/, 'the VitePWA plugin is configured');
  assert.match(cfg, /filename: 'sw\.js'/, 'devices with an older game only ask for this name');
  assert.ok(cfg.includes('pwa-maskable-512.png') && cfg.includes("purpose: 'maskable'"), 'declares a maskable icon for Android');
  assert.ok(cfg.includes("globIgnores: ['**/node_modules/**', 'pwa-*512.png']"), 'the large icons are for installing, not for playing offline');
  // The opt-in dyslexia font is kept OUT of the precache glob and runtime-cached instead, so
  // it still works offline once enabled without bloating every kid's first load (TODO_01).
  assert.doesNotMatch(cfg, /globPatterns:[^\]]*woff2/, 'the heavy dyslexia font is not in the precache glob');
  assert.match(readFileSync(root('src/update/sw.js'), 'utf8'), /woff2[\s\S]*CacheFirst/, 'the dyslexia font is runtime-cached for offline use');

  const html = readFileSync(root('index.html'), 'utf8');
  assert.match(html, /rel="apple-touch-icon"/, 'iOS home-screen icon is linked');
});

test('a new version reaches a page without a page load, and a child in play is asked', async () => {
  const listeners = {}, on = (name, fn) => { (listeners[name] ??= []).push(fn); };
  let updates = 0, reloads = 0, now = 1e6;
  const registration = { active: {}, installing: null, update: async () => { updates++; }, addEventListener: (name, fn) => on('reg:' + name, fn) };
  const store = new Map(), told = [];
  let playing = true;
  const document = { hidden: false, readyState: 'complete', currentScript: { getAttribute: () => '/monkeygrove/' }, addEventListener: on };
  const window = { caches: null, addEventListener: on, dispatchEvent: event => { told.push(event.detail); return !(playing && event.detail === 'ready'); } };
  const code = readFileSync(root('src/update/page.js'), 'utf8');
  new Function('window', 'document', 'navigator', 'location', 'sessionStorage', 'CustomEvent', 'setInterval', 'Date', code)(
    window, document, { serviceWorker: { controller: {}, register: async () => registration, addEventListener: (name, fn) => on('sw:' + name, fn) } },
    { reload: () => reloads++ }, { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    class { constructor(type, init) { this.detail = init.detail; } }, () => 0, { now: () => now });
  await new Promise(resolve => setTimeout(resolve, 5));
  assert.equal(updates, 1, 'asks at the start');
  listeners.visibilitychange[0]();
  assert.equal(updates, 1, 'not more than once a minute');
  now += 61000;
  listeners.visibilitychange[0]();
  assert.equal(updates, 2, 'asks when the app comes back');
  listeners['sw:controllerchange'][0]();
  assert.deepEqual([told.at(-1), reloads], ['ready', 0], 'a child in play keeps the game');
  playing = false;
  listeners['sw:controllerchange'][0]();
  assert.equal(reloads, 1, 'the start screen changes by itself');
  listeners['sw:controllerchange'][0]();
  assert.equal(reloads, 1, 'and never keeps reloading');
});

test('a first visit leaves the line to the game, and a page that is put away still gets its copy', async () => {
  const code = readFileSync(root('src/update/page.js'), 'utf8');
  const open = async (controller) => {
    const listeners = {}, timers = [];
    let copies = 0;
    const on = (name, fn) => (listeners[name] ||= []).push(fn);
    const document = { hidden: false, readyState: 'complete', currentScript: { getAttribute: () => '/monkeygrove/' }, addEventListener: on };
    const registration = { addEventListener() {}, update: async () => {} };
    new Function('window', 'document', 'navigator', 'setTimeout', 'clearTimeout', 'setInterval', code)(
      { addEventListener: on, dispatchEvent: () => true }, document,
      { serviceWorker: { controller, addEventListener() {}, register: async () => { copies++; return registration; } } },
      (fn, ms) => timers.push([fn, ms]), () => {}, () => 0);
    const wait = () => new Promise(resolve => { setTimeout(resolve, 5); });
    await wait();
    return { listeners, timers, wait, copies: () => copies };
  };
  const known = await open({});
  assert.equal(known.copies(), 1, 'an installed game asks at once');
  const first = await open(null);
  assert.equal(first.copies(), 0);
  assert.equal(first.timers[0][1], 5000);
  first.timers[0][0]();
  await first.wait();
  assert.equal(first.copies(), 1);
  const away = await open(null);
  away.listeners.visibilitychange.forEach(fn => fn());
  away.timers[0][0]();
  await away.wait();
  assert.equal(away.copies(), 1, 'once');
});

function device(controller, active) {
  const it = { timers: [], starts: [], asked: [], updates: 0, copies: 0, loads: 0, playing: false, found: [], refuse: false }, kept = {};
  it.registration = { active, addEventListener: (_, fn) => it.found.push(fn),
    update: async () => { it.updates++; if (it.refuse) throw new Error('broken off'); } };
  new Function('window', 'document', 'navigator', 'setTimeout', 'clearTimeout', 'setInterval', 'CustomEvent', 'sessionStorage', 'location', readFileSync(root('src/update/page.js'), 'utf8'))(
    { addEventListener() {}, dispatchEvent: () => !it.playing },
    { hidden: false, readyState: 'complete', currentScript: { getAttribute: () => '/monkeygrove/' }, addEventListener() {} },
    { serviceWorker: { controller, addEventListener() {}, register: async () => { it.copies++; return it.registration; } } },
    (fn, ms) => ms !== 10000 && it[ms === 4000 ? 'starts' : 'timers'].push([fn, ms]), () => {}, () => 0, class {},
    { getItem: key => kept[key], setItem: (key, value) => { kept[key] = value; } }, { reload: () => { it.loads++; } });
  it.wait = () => new Promise(resolve => { setTimeout(resolve, 5); });
  it.arrive = (...states) => {
    const worker = it.registration.installing = { postMessage: word => it.asked.push(word), addEventListener: (_, fn) => { worker.change = fn; } };
    it.found[0]();
    for (worker.state of states) worker.change();
  };
  return it;
}

test('a download that breaks off is tried again soon, five times at most', async () => {
  const it = device({}, {});
  await it.wait();
  assert.equal(it.updates, 1);
  it.arrive('installed', 'activated', 'redundant');
  assert.equal(it.timers.length, 0, 'a version that was replaced later did not break off');
  for (let i = 1; i <= 7; i++) {
    it.arrive('redundant');
    it.arrive('redundant');
    assert.equal(it.timers.length, Math.min(i, 5), 'one attempt at a time');
    it.timers.at(-1)[0]();
    await it.wait();
  }
  assert.deepEqual(it.timers.map(([, ms]) => ms / 1000), [15, 30, 45, 60, 75]);
  assert.ok(it.updates >= 6);
});

test('also when the browser itself reports it, and on a first visit', async () => {
  const known = device({}, {});
  known.refuse = true;
  await known.wait();
  assert.equal(known.timers[0][1], 15000);
  known.refuse = false;
  known.timers[0][0]();
  assert.equal(known.updates, 2);
  const first = device(null, null);
  first.timers.shift()[0](); // the start screen stands
  await first.wait();
  first.arrive('redundant');
  first.timers[0][0]();
  await first.wait();
  assert.equal(first.copies, 2, 'the browser forgot a copy that never became whole, so it is asked for anew');
});

test('a whole version that the browser keeps waiting is asked to start again, without a page load', async () => {
  const it = device({}, {}), last = () => it.starts.at(-1)[0]();
  await it.wait();
  it.arrive('installed', 'activated');
  last();
  assert.deepEqual(it.asked, [], 'this one started by itself');
  it.playing = true;
  it.arrive('installed');
  last();
  last();
  assert.deepEqual([it.asked, it.loads], [['start', 'start'], 0], 'also while a child plays, for nothing changes on the screen');
  for (let i = 0; i < 99; i++) last();
  assert.ok(it.starts.length <= 76, 'five minutes, then Chrome has let go by itself');
  const slow = device({}, {});
  slow.registration.waiting = { state: 'installed', postMessage: word => slow.asked.push(word) };
  await slow.wait();
  slow.starts[0][0]();
  assert.deepEqual(slow.asked, ['start'], 'it was whole before this page listened');
  const first = device(null, null);
  first.timers.shift()[0]();
  await first.wait();
  first.arrive('installed');
  assert.equal(first.starts.length, 0, 'the first copy for playing offline has nothing to replace');
  assert.match(readFileSync(root('src/update/sw.js'), 'utf8'), /'message'.*'start'.*skipWaiting\(\)/);
});

test('a page that started from the old version while the new one took over hears about it', async () => {
  const start = async (here, stored, { controller = {}, next } = {}) => {
    const told = [];
    let asked = 0, later;
    new Function('window', 'document', 'navigator', 'location', 'sessionStorage', 'fetch', 'setTimeout', 'setInterval', 'CustomEvent', readFileSync(root('src/update/page.js'), 'utf8'))(
      { addEventListener() {}, dispatchEvent: event => { told.push(event.detail); return false; } },
      { hidden: false, readyState: 'complete', currentScript: { getAttribute: () => '/monkeygrove/' }, addEventListener() {},
        querySelector: () => ({ src: `https://example.org/monkeygrove/assets/index-${here}.js` }) },
      { serviceWorker: { controller, addEventListener() {}, register: async () => ({ active: {}, addEventListener() {}, update: async () => {} }) } },
      { reload() {} }, { getItem: () => null, setItem() {} },
      async () => { asked++; return new Response(`<script src="/monkeygrove/assets/index-${stored}.js"></script>`); },
      (fn, ms) => { if (ms === 10000) later = fn; }, () => 0, class { constructor(_, init) { this.detail = init.detail; } });
    const wait = () => new Promise(resolve => { setTimeout(resolve, 10); });
    await wait();
    if (next) { stored = next; later(); await wait(); }
    return [told, asked];
  };
  assert.deepEqual(await start('Old', 'New'), [['ready'], 1]);
  assert.deepEqual(await start('Same', 'Same'), [[], 1]);
  assert.deepEqual(await start('Old', 'New', { controller: null }), [[], 0], 'a page straight from the server is the newest');
  assert.deepEqual(await start('Old', 'Old', { next: 'New' }), [['ready'], 2], 'also when it took over a moment later');
});

test('a parent who looks for a new version gets an answer, also when the browser gives none', async () => {
  const never = new Promise(() => {}), ask = async ({ answers }) => {
    const timers = [], window = { addEventListener() {}, dispatchEvent: () => true };
    const r = { active: {}, installing: { addEventListener() {} }, addEventListener() {}, scope: 'https://example.org/monkeygrove/', update: () => never, unregister: async () => (answers ? true : never) };
    let loads = 0, gone = 0;
    new Function('window', 'document', 'navigator', 'location', 'sessionStorage', 'caches', 'fetch', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'CustomEvent', readFileSync(root('src/update/page.js'), 'utf8'))(
      window, { hidden: false, readyState: 'complete', currentScript: { getAttribute: () => '/monkeygrove/' }, addEventListener() {}, querySelector: () => ({ src: '/monkeygrove/assets/index-Old.js' }) },
      { serviceWorker: { controller: {}, addEventListener() {}, register: async () => r, getRegistrations: async () => [r] } },
      { href: 'https://example.org/monkeygrove/', reload: () => { loads++; } }, { getItem: () => null, setItem() {} }, { keys: async () => { gone++; return []; } },
      async (url) => new Response(`<script src="/monkeygrove/assets/index-${url.includes('now=') ? 'New' : 'Old'}.js"></script>`),
      (fn, ms) => { timers.push([fn, ms]); }, () => {}, (fn, ms) => { if (ms === 500) timers.push([fn, ms]); }, () => {}, class {});
    const rest = () => new Promise(resolve => { setTimeout(resolve, 5); });
    await rest();
    let said;
    window.groveUpdate.look().then(word => { said = word; });
    let ms = 0;
    for (let i = 0; i < 6 && !said; i++) {
      await rest();
      for (const [fn, wait] of timers.splice(0).filter(t => t[1] !== 10000)) { ms += wait; fn(); }
      await rest();
    }
    return { said, loads, gone, ms };
  };
  const stuck = await ask({ answers: false });
  assert.deepEqual([stuck.said, stuck.loads, stuck.gone], ['close', 0, 0], 'only closing the game helps, and nothing is thrown away');
  assert.ok(stuck.ms < 60000, 'within a minute');
  const slow = await ask({ answers: true });
  assert.deepEqual([slow.said, slow.loads], ['ready', 1], 'a browser that still answers fetches the game again');
});
