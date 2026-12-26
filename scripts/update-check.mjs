// Does a new release reach a device that has the game? Run after npm run build.
//   node scripts/update-check.mjs [--webkit] [--from <folder with an older build>]
// The server answers slowly and with the same cache rules as GitHub Pages. The newer
// release is this build with another entry name, so no second build is needed.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium, webkit } from 'playwright';
import { findChrome } from './test-browser.mjs';

const args = process.argv.slice(2), safari = args.includes('--webkit');
const from = args.includes('--from') ? args[args.indexOf('--from') + 1] : null;
const shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
const work = mkdtempSync(join(tmpdir(), 'grove-update-'));
const entryOf = dir => readFileSync(join(dir, 'index.html'), 'utf8').match(/assets\/(index-[\w-]+)\.js/)[1];

function nextRelease(dir, name) {
  const to = join(work, name), old = entryOf(dir), fresh = `index-Next${name}`;
  cpSync(dir, to, { recursive: true });
  for (const file of readdirSync(to, { recursive: true })) {
    const path = join(to, file);
    if (!/\.(js|html)$/.test(file)) continue;
    writeFileSync(path, readFileSync(path, 'utf8').replaceAll(old + '.js', fresh + '.js'));
  }
  renameSync(join(to, 'assets', old + '.js'), join(to, 'assets', fresh + '.js'));
  const hash = createHash('md5').update(readFileSync(join(to, 'index.html'))).digest('hex'), sw = join(to, 'sw.js');
  const text = readFileSync(sw, 'utf8'), changed = text.replace(/("?revision"?:")\w+(","?url"?:"index\.html")|("?url"?:"index\.html","?revision"?:")\w+/, (all, a, b, c) => a ? a + hash + b : c + hash);
  assert.notEqual(changed, text, 'the new release has a new page');
  writeFileSync(sw, changed);
  return to;
}

const types = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
let release, broken = null, down = false, asked = [];
const server = http.createServer(async (request, response) => {
  await sleep(60);
  let path = decodeURIComponent(new URL(request.url, 'http://x').pathname).replace(/^\/monkeygrove\//, '/');
  if (path.endsWith('/')) path += 'index.html';
  asked.push(path);
  if (down) return request.socket.destroy();
  const file = join(release, path);
  if (path === broken || !existsSync(file) || !statSync(file).isFile()) return response.writeHead(404).end();
  const body = readFileSync(file), etag = `"${createHash('md5').update(body).digest('hex')}"`;
  const headers = { etag, 'cache-control': 'max-age=600', 'content-type': types[extname(file)] || 'application/octet-stream' };
  if (request.headers['if-none-match'] === etag) return response.writeHead(304, headers).end();
  response.writeHead(200, headers).end(body);
}).listen(0);
await new Promise(resolve => server.on('listening', resolve));
const url = `http://localhost:${server.address().port}/monkeygrove/`;

const browser = await (safari ? webkit : chromium).launch({ headless: true, ...!safari && { executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } });
const version = page => page.evaluate(() => document.querySelector('script[src*="assets/index-"]')?.src.match(/index-[\w-]+/)[0]).catch(() => null);

// A device with this release installed. `loads` counts how often the page started.
async function device(dir) {
  release = dir;
  broken = null;
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } }), page = await context.newPage();
  const it = { context, page, loads: 0, errors: [] };
  page.on('load', () => it.loads++);
  page.on('pageerror', error => it.errors.push(error.message));
  await page.goto(url);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => {}));
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await page.evaluate(() => localStorage.setItem('keep', 'yes'));
  return it;
}
async function becomes(it, dir, seconds = 45) {
  const name = entryOf(dir), started = Date.now();
  while (await version(it.page) !== name) {
    // On a busy computer Chrome now and then keeps a finished version waiting for five minutes,
    // after a page load that was broken off. Then it changes by itself, which is what counts.
    if (seconds < 300 && Date.now() - started > (seconds - 2) * 1000
      && await it.page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting).catch(() => false)) {
      console.log('  the new version is ready and waits for Chrome');
      seconds = 330;
    }
    assert(Date.now() - started < seconds * 1000, `still ${await version(it.page)} after ${seconds} s, expected ${name}`);
    await sleep(200);
  }
  assert.equal(await it.page.evaluate(() => localStorage.getItem('keep')), 'yes', 'saved progress stays');
  return ((Date.now() - started) / 1000).toFixed(1) + ' s';
}
// Let the once-a-minute limit pass, then come back from the background without a page load.
const comeBack = page => page.evaluate(() => {
  const now = Date.now;
  Date.now = () => now() + 120000;
  document.dispatchEvent(new Event('visibilitychange'));
});
const offline = async (it, dir) => {
  down = true;
  await it.page.reload();
  assert.equal(await version(it.page), entryOf(dir), 'the new version also starts without internet');
  await it.page.waitForSelector('#attract-start');
  down = false;
};
// Past the start screen and the first ferry, straight to the island.
async function playing(page) {
  await page.waitForSelector('#attract-start');
  await page.evaluate(() => document.querySelector('#attract-start').click());
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('monkeygrove.save') || '{}').profiles?.length, null, { timeout: 30000 });
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('monkeygrove.save'));
    Object.assign(save.profiles[0].flags, { atFerry: false, needsWelcome: false, introDue: false, introSeen: true });
    localStorage.setItem('monkeygrove.save', JSON.stringify(save));
    Storage.prototype.setItem = () => {};
  });
  await page.reload();
  await page.waitForSelector('#attract-start');
  await page.evaluate(() => document.querySelector('#attract-start').click());
  await page.waitForFunction(() => document.querySelector('#hud').dataset.task === 'hub' && !document.querySelector('#hud').classList.contains('hidden'), null, { timeout: 60000 });
}
const say = (...words) => console.log(safari ? 'webkit' : 'chrome', ...words);

const now = 'dist', next = nextRelease(now, 'One'), later = nextRelease(now, 'Two');
try {
  const only = args.includes('--only-old'), match = args.includes('--match') ? args[args.indexOf('--match') + 1] : null, cases = {
    async 'an older game opens once and changes by itself'() {
      if (!from) return 'skipped, no --from';
      const it = await device(from);
      release = now;
      await it.page.reload();
      const time = await becomes(it, now);
      await it.page.waitForSelector('#attract-start');
      await offline(it, now);
      // A game that looks after its own updates reloads itself once in half a minute at most.
      await it.page.evaluate(() => sessionStorage.removeItem('grove-updated'));
      const loads = it.loads;
      release = next;
      await it.page.reload();
      await becomes(it, next);
      assert(it.loads <= loads + 2, 'one reload for one version');
      await it.context.close();
      return time;
    },
    async 'the first visit never reloads'() {
      const it = await device(now);
      await sleep(3000);
      assert.equal(it.loads, 1);
      assert.deepEqual(it.errors, []);
      await it.context.close();
    },
    async 'the start screen changes when the app comes back'() {
      const it = await device(now);
      release = next;
      await comeBack(it.page);
      const time = await becomes(it, next);
      await sleep(2500);
      assert.equal(it.loads, 2, 'exactly one reload');
      await offline(it, next);
      await it.context.close();
      return time;
    },
    async 'a child who plays is not interrupted'() {
      const it = await device(now), { page } = it;
      await playing(page);
      release = next;
      await comeBack(page);
      await page.waitForFunction(() => window.groveUpdate.state === 'ready', null, { timeout: 45000 });
      await sleep(2000);
      assert.equal(await version(page), entryOf(now), 'the game goes on');
      // The server has only the new files. Places that were never opened still open.
      const gone = readdirSync(join(now, 'assets')).find(file => /^stage-.*\.js$/.test(file) || /^houses-.*\.js$/.test(file));
      rmSync(join(next, 'assets', gone));
      assert.equal(await page.evaluate(path => import(path).then(() => 'opened', error => error.message), `/monkeygrove/assets/${gone}`), 'opened');
      const button = page.locator('#btn-update');
      assert(await button.isVisible(), 'the island shows the new version');
      if (shots) await page.screenshot({ path: join(shots, `update-${safari ? 'webkit' : 'chrome'}.png`) });
      await button.click();
      cpSync(join(now, 'assets', gone), join(next, 'assets', gone));
      const time = await becomes(it, next);
      await it.context.close();
      return time;
    },
    async 'two releases while a child plays end in the newest one'() {
      const it = await device(now), { page } = it;
      await playing(page);
      for (const dir of [next, later]) {
        asked = [];
        release = dir;
        await comeBack(page);
        const entry = `/assets/${entryOf(dir)}.js`, started = Date.now();
        while (!asked.includes(entry) || await page.evaluate(() => window.groveUpdate.state) !== 'ready') {
          assert(Date.now() - started < 45000, `${entry} is not ready`);
          await sleep(200);
        }
        await sleep(1500);
        assert.equal(await version(page), entryOf(now), 'the game goes on');
      }
      const old = readdirSync(join(now, 'assets')).find(file => /^(stage|houses)-.*\.js$/.test(file));
      down = true;
      assert.equal(await page.evaluate(path => import(path).then(() => 'opened', error => error.message), `/monkeygrove/assets/${old}`), 'opened');
      down = false;
      await page.locator('#btn-update').click();
      const time = await becomes(it, later);
      await offline(it, later);
      await it.context.close();
      return time;
    },
    async 'a download that fails leaves the game alone and goes on later'() {
      const it = await device(now), { page } = it;
      release = next;
      broken = `/assets/${entryOf(next)}.js`;
      // A refused file can end the download within a moment, so keep what was announced.
      await page.evaluate(() => {
        window.told = [];
        window.addEventListener('groveupdate', event => window.told.push(event.detail));
      });
      await comeBack(page);
      await page.waitForFunction(() => window.told.includes('idle'), null, { timeout: 45000 });
      assert.deepEqual(await page.evaluate(() => window.told), ['coming', 'idle']);
      await page.reload();
      assert.equal(await version(page), entryOf(now), 'the old game still starts');
      await page.waitForSelector('#attract-start');
      broken = null;
      asked = [];
      await page.reload().catch(() => {}); // the game may be changing by itself right now
      const time = await becomes(it, next);
      const files = asked.filter(path => path.startsWith('/assets/')).length;
      assert(files < 20, `only the missing files come again, not ${files}`);
      await it.context.close();
      return time;
    },
    async 'the button in Settings also repairs a device that is stuck'() {
      const it = await device(now), { page } = it;
      const look = () => page.evaluate(() => window.groveUpdate.look()).catch(() => 'reloaded');
      assert.equal(await look(), 'newest');
      down = true;
      assert.equal(await look(), 'offline');
      down = false;
      // The worker of the new release never installs: only a fresh start can help.
      release = later;
      broken = '/sw.js';
      await look();
      const time = await becomes(it, later);
      await it.context.close();
      return time;
    },
  };
  for (const [name, run] of Object.entries(cases).filter(([name], i) => (!only || !i) && (!match || name.includes(match)))) say('✓', name, await run() ?? '');
} finally {
  await browser.close();
  server.close();
  server.closeAllConnections();
  rmSync(work, { recursive: true, force: true });
}
