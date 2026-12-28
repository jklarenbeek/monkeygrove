// Brings an installed game up to date. This is a classic script of its own, beside the
// game (see vite.config.js): when a version cannot start, this still fetches the next one.
// It announces 'groveupdate' with 'coming', 'ready' or 'idle'. The game answers 'ready'
// with preventDefault() when a child is playing, and calls apply() later.
(function () {
  var worker = navigator.serviceWorker;
  if (!worker) return;
  var base = document.currentScript.getAttribute('data-base');
  var minute = 60000, checked = 0, failed = 0, waiting = 0, registration = null;
  // The first installation also brings a new worker, but not a new version.
  var installed = !!worker.controller;
  var update = window.groveUpdate = { state: 'idle', check: check, apply: apply, look: look };

  function tell(state) {
    update.state = state;
    var free = window.dispatchEvent(new CustomEvent('groveupdate', { cancelable: true, detail: state }));
    if (state === 'ready' && free) apply(true);
  }

  // By itself the game reloads once in half a minute at most, so it can never keep reloading.
  function apply(auto) {
    if (auto) {
      try {
        if (Date.now() - Number(sessionStorage.getItem('grove-updated')) < minute / 2) return false;
        sessionStorage.setItem('grove-updated', Date.now());
      } catch (e) { return false; }
    }
    location.reload();
    return true;
  }

  function follow(next) {
    if (!next) return;
    if (installed) tell('coming');
    var whole = false;
    next.addEventListener('statechange', function () {
      if (next.state !== 'redundant') whole = true;
      if (next.state === 'installed' && installed) start(next, 75);
      if (whole) return;
      if (update.state === 'coming') tell('idle');
      retry();
    });
  }

  // About one time in twenty Chrome keeps a whole new version waiting for five minutes, because it
  // thinks the former one is still busy. Asking that version to start once more sets it free (sw.js).
  // Nothing changes on the screen, so this is fine while a child is playing. Loading the page
  // instead also works, but Chrome can hang when the versions change during that load.
  function start(next, times) {
    setTimeout(function () {
      if (next.state !== 'installed') return;
      next.postMessage('start');
      if (times > 1) start(next, times - 1);
    }, 4000);
  }

  // A download broke off. What did arrive stays, so soon there is less to fetch.
  function retry() {
    if (waiting || ++failed > 5) return;
    waiting = setTimeout(function () {
      waiting = 0;
      if (registration && registration.active) check(true); else register();
    }, failed * minute / 4);
  }

  function check(soon) {
    if (!registration || (!soon && Date.now() - checked < minute)) return Promise.resolve();
    checked = Date.now();
    compare();
    return registration.update().catch(retry);
  }

  var entry = function (html) { return (/assets\/index-[\w-]+\.js/.exec(html) || [])[0]; };
  var mine = function () {
    var script = document.querySelector('script[src*="assets/index-"]');
    return script && entry(script.src);
  };

  // The browser does not always announce a change of version, above all when it falls while
  // this page starts. So the page also looks for itself: does the device already have another
  // one? The worker answers from what it keeps, without internet.
  function compare() {
    if (!worker.controller) return;
    fetch(base).then(function (r) { return r.ok ? r.text() : ''; }).then(function (html) {
      var theirs = entry(html);
      if (theirs && mine() && theirs !== mine() && update.state !== 'ready') tell('ready');
    }).catch(function () {});
  }

  // Safari can leave an installation hanging when the page went away just as it began. Then nothing
  // that this page asks of the browser gets an answer. Only a game that is closed for a while heals.
  function within(ms, promise, otherwise) {
    return Promise.race([promise, new Promise(function (resolve) { setTimeout(function () { resolve(otherwise); }, ms); })]);
  }

  // A parent asks. Compare with the server itself, past every cache. When the normal way
  // brings nothing, fetch the game again. Only its files go, never what a child has saved.
  function look() {
    if (update.state === 'ready') return Promise.resolve(apply() && 'ready');
    return fetch(base + '?now=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (html) {
      var theirs = entry(html);
      if (!theirs) return 'offline';
      if (mine() === theirs) return 'newest';
      return within(minute / 2, check(true), 'close').then(function (late) {
        return new Promise(function (resolve) {
          var tries = 0, timer = setInterval(function () {
            var busy = !late && registration && registration.installing;
            if (update.state !== 'ready' && busy && ++tries < 120) return;
            clearInterval(timer);
            if (update.state === 'ready') return resolve(apply() && 'ready');
            resolve(within(minute / 4, again(), 'close'));
          }, 500);
        });
      });
    }).catch(function () { return 'offline'; });
  }

  function again() {
    return worker.getRegistrations().then(function (all) {
      return Promise.all(all.filter(function (r) { return r.scope === new URL(base, location.href).href; }).map(function (r) { return r.unregister(); }));
    }).then(function () { return caches.keys(); }).then(function (names) {
      return Promise.all(names.filter(function (name) { return name.indexOf('workbox-precache') === 0 && name.indexOf(new URL(base, location.href).href) > 0; }).map(function (name) { return caches.delete(name); }));
    }).then(function () { return apply() && 'ready'; });
  }

  worker.addEventListener('controllerchange', function () {
    if (installed) tell('ready');
    installed = true;
  });
  // An app on a home screen comes back without loading a page, so nothing else would ask.
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  window.addEventListener('pageshow', function (event) { if (event.persisted) check(); });
  window.addEventListener('online', function () { check(); });
  setInterval(function () { if (!document.hidden) check(); }, 20 * minute);

  // This mark tells the worker that the page looks after its own updates (sw.js).
  var mark = window.caches ? caches.open('grove-update').then(function (cache) { return cache.put(base + 'pages', new Response('1')); }) : Promise.resolve();
  function register() {
    mark.catch(function () {}).then(function () { return worker.register(base + 'sw.js', { scope: base, updateViaCache: 'none' }); }).then(function (r) {
      if (r.active) installed = true;
      if (r.installing) follow(r.installing);
      // On a slow device a new version can be whole before this page listens.
      else if (r.waiting && installed) start(r.waiting, 75);
      if (r !== registration) r.addEventListener('updatefound', function () { follow(r.installing); });
      registration = r;
      check(true);
      setTimeout(compare, 10000);
    }).catch(retry);
  }
  // On a first visit the game needs the whole line for itself. The copy for playing offline waits
  // until the start screen stands, or until somebody puts the page away.
  function begin() {
    if (installed) return register();
    var begun = false, timer = setTimeout(go, 5000);
    function go() {
      clearTimeout(timer);
      if (!begun) register();
      begun = true;
    }
    document.addEventListener('visibilitychange', go);
  }
  if (document.readyState === 'complete') begin();
  else window.addEventListener('load', begin);
}());
