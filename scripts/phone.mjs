import { documentLanguage } from '../src/locales.js';
// Use a clean Chrome profile and real touchscreen events. Run after npm run build
// with --offline to test the production service worker without the DEV hook.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { findChrome } from './test-browser.mjs';
import { createServer, preview } from 'vite';

// Refuse one payout. The play time is saved every ten seconds as well, and must
// not use up the failure meant for the reward.
export async function refuseReward(page, bananas) {
  await page.evaluate((wallet) => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'monkeygrove.save' && JSON.parse(value).profiles[0].bananas > wallet) {
        Storage.prototype.setItem = write;
        throw new DOMException('Storage full', 'QuotaExceededError');
      }
      return write.call(this, key, value);
    };
  }, bananas);
}

// Refuse the next two payouts, leaving the periodic play-time save alone.
export async function refusePayouts(page, wallet, index = 0) {
  await page.evaluate(([bananas, index]) => {
    window.refused = [];
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'monkeygrove.save') {
        const profile = JSON.parse(value).profiles[index];
        if (profile.bananas > bananas) {
          window.refused.push(profile);
          if (window.refused.length === 2) Storage.prototype.setItem = write;
          throw new DOMException('Full', 'QuotaExceededError');
        }
      }
      return write.call(this, key, value);
    };
  }, [wallet, index]);
}

// The storage is full for the next thing a child does. The game also saves the time played, every
// ten seconds: that save passes, or it would come between the preparation and the tap.
// A button with another answer than the right one. Which numbers stand there is up to the game.
export const wrong = right => `[id^=answer-]:not(#answer-${right}) >> nth=0`;

export const failSave = page => page.evaluate(() => {
  const write = Storage.prototype.setItem, played = raw => raw?.replace(/"msPlayed":\d+/g, '');
  Storage.prototype.setItem = function (key, value) {
    if (key === 'monkeygrove.save' && played(value) !== played(this.getItem(key))) {
      Storage.prototype.setItem = write;
      throw new DOMException('Storage full', 'QuotaExceededError');
    }
    return write.call(this, key, value);
  };
});

// A sum that stays on one line has spaces that do not break. The checks read them as ordinary spaces.
function plainSpaces(page) {
  const locator = Object.getPrototypeOf(page.locator('body'));
  if (locator.plain) return page;
  locator.plain = true;
  const plain = text => typeof text === 'string' ? text.replace(/\u00a0/g, ' ') : text;
  for (const name of ['innerText', 'textContent']) {
    const read = locator[name];
    locator[name] = async function (...args) { return plain(await read.apply(this, args)); };
  }
  const all = locator.allInnerTexts;
  locator.allInnerTexts = async function () { return (await all.call(this)).map(plain); };
  return page;
}

// A new explorer first sees how the story begins. Journeys about something else skip it.
export async function skipOpening(page) {
  const skip = page.locator('#cutscene-skip');
  await skip.waitFor({ timeout: 30000 });
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  await skip.tap();
  await page.locator('#cutscene-ui').waitFor({ state: 'hidden' });
}

// Coming home can bring a story card, a scene or an egg first. Tap them away.
export async function arriveHome(page) {
  const more = page.locator('#story-next:visible, #cutscene-skip:visible, #hatch-egg:visible').first();
  for (let i = 0; i < 40; i++) {
    if (await page.evaluate(() => window.__game?.mode === 'hub')) return;
    if (await more.isVisible()) await more.tap().catch(() => {});
    await page.waitForTimeout(500);
  }
  throw new Error('Never came home: ' + await page.evaluate(() => window.__game?.mode + ' ' + document.querySelector('#screens')?.innerText.slice(0, 90)));
}

export async function playFromFerry(name, play) {
  return playFromStart(name, async phone => {
    const { tap, page, shot, profile } = phone;
    await tap('#group-skip');
    await tap('#age-skip');
    await page.locator('[data-load]').first().waitFor();
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.ferry-screen')).opacity === '1');
    await shot('ferry', 550);
    assert.equal((await profile()).curriculum.ageAtStart, null);
    await play(phone);
  });
}

export async function playFromStart(name, play, init, firstButton = '#attract-start') {
  const portable = process.argv.includes('--file');
  const pages = process.argv.includes('--pages');
  const production = portable || pages || process.argv.includes('--offline');
  const host = { host: '127.0.0.1', port: 0, open: false };
  const server = portable || pages ? null : production ? await preview({ preview: host }) : await createServer({ server: host });
  if (!production) await server.listen();
  const url = pages ? 'https://jklarenbeek.github.io/monkeygrove/' : portable ? pathToFileURL('tmp/Monkey-Grove.html').href : server.resolvedUrls.local[0];
  const out = 'tmp/' + name + (pages ? '-pages' : portable ? '-file' : production ? '-offline' : '');
  mkdirSync(out, { recursive: true });
  const chrome = findChrome();
  let browser;
  const errors = [];
  try {
    browser = await chromium.launch({ executablePath: chrome, headless: true,
      args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });
    const page = await browser.newPage({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, locale: 'nl-NL' });
    plainSpaces(page).setDefaultTimeout(12000);
    page.on('pageerror', (err) => { console.error(err); errors.push(err.message); });
    page.on('request', (r) => { if (!r.url().startsWith(url) && r.url().startsWith('http')) errors.push(r.url()); });
    const shot = async (id, ms = 450) => {
      await page.waitForTimeout(ms);
      await page.screenshot({ path: `${out}/${id}.png` });
      console.log(id);
    };
    if (init) await page.addInitScript(init);
    const tap = async (sel) => {
      if (['#btn-villages', '#btn-ferry', '#btn-workshop'].includes(sel) && !await page.locator(sel).isVisible()) {
        await tap('#btn-atlas');
        if (sel !== '#btn-villages') await tap('#more');
      }
      if (sel === '#btn-home' && await page.locator('#btn-atlas').isVisible()) {
        await tap('#btn-atlas');
        await tap('#more');
        sel = '#title';
      }
      // Journeys about something else skip the name and start as the monkey.
      if (sel.startsWith('#group-')) {
        await page.locator(sel + ',#name-skip').first().waitFor();
        if (await page.locator('#name-skip').isVisible()) await tap('#name-skip');
      }
      const target = page.locator(sel);
      await target.waitFor();
      await page.locator('#scene-transition').waitFor({ state: 'hidden' });
      // A screen stays where the last change was made, so scroll up to close it.
      await target.evaluate(el => { if (el.matches('#scr-back') || el.closest('.at-paper,.dr-cards')) el.scrollIntoView({ block: 'nearest', behavior: 'instant' }); });
      const box = await target.boundingBox();
      assert.ok(box && box.width > 0 && box.height > 0, sel);
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      if (sel.startsWith('#age-')) {
        await page.locator('.at-arrive').waitFor({ state: 'detached' });
        if (await page.locator('.dress').count()) {
          await tap('#wear');
          await skipOpening(page);
        }
      }
    };
    const profile = () => page.evaluate(() => JSON.parse(localStorage.getItem('monkeygrove.save')).profiles[0]);
    // The ferry summary and prize share a single write under a Web Lock.
    const savedSharing = (total) => page.waitForFunction((n) =>
      JSON.parse(localStorage.getItem('monkeygrove.save')).profiles[0].grove?.sharing?.total === n, total);
    const load = async (s) => {
      for (const i of s) await tap(`[data-load="${i}"]`);
    };
    const size = async (width, height) => {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(([w, h]) => innerWidth === w && innerHeight === h, [width, height]);
      // A cold WebGL resize can span several frames on a software renderer.
      await page.evaluate(() => new Promise((resolve) => {
        const start = performance.now();
        let frames = 5;
        function settle() {
          if (--frames > 0 || performance.now() - start < 200) requestAnimationFrame(settle);
          else resolve();
        }
        requestAnimationFrame(settle);
      }));
    };
    if (portable) await page.context().setOffline(true);
    await page.goto(url);
    if (pages) {
      const expected = readFileSync('dist/index.html', 'utf8').match(/src="[^"]*\/(index-[\w-]+\.js)"/)?.[1];
      assert(expected, 'Missing release entry');
      assert(await page.locator(`script[src$="/${expected}"]`).count(), 'Wrong GitHub Pages build');
      console.log('Verified GitHub Pages entry', expected);
    }
    await page.locator('#attract-start').waitFor();
    await shot('title', 850);
    if (production && !portable) {
      await page.evaluate(async () => { await navigator.serviceWorker.ready; });
      await page.reload();
      await page.waitForFunction(() => !!navigator.serviceWorker.controller);
      // Let the controlled document finish loading its startup packs before
      // cutting the network and navigating away for the offline check.
      await page.locator('#attract-start').waitFor();
      await page.context().setOffline(true);
      await page.reload();
    }
    const title = page.locator('.attract-logo');
    await title.waitFor();
    assert.equal(await title.textContent(), '🐵 Monkey Grove 🍌');
    const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
    const label = page.locator('.attract-version');
    assert.equal(await label.innerText(), 'v' + version);
    assert.ok(await label.isVisible(), 'show the installed version on the introduction');
    assert.ok(await title.locator('.lw').evaluateAll((parts) =>
      parts.every((el) => el.offsetWidth && el.offsetTop === parts[0].offsetTop)), 'keep both mascots on the title line');
    await tap(firstButton);
    await play({ page, profile, size, tap, shot, load, savedSharing, production, portable, errors });
  } finally {
    await browser?.close();
    await server?.close();
  }
}

export async function chooseLanguage(page, lang) {
  await page.locator('.language-picker').tap();
  const dialog = page.locator('dialog.language-dialog[open]');
  await dialog.locator(`[data-lang="${lang}"]`).tap();
  await dialog.waitFor({ state: 'detached' });
  await page.locator(`html[lang="${documentLanguage(lang)}"]`).waitFor({ state: 'attached' });
}
