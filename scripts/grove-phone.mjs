import assert from 'node:assert/strict';
import { chooseLanguage, playFromFerry } from './phone.mjs';

await playFromFerry('grove', async (phone) => {
  const { page, size, tap, shot, production, errors } = phone;
  if (!process.argv.includes('--rooms') && !process.argv.includes('--matrix')) {
    await ferryJourney(phone);
  } else await tap('#trip-home');
  if (!production && !process.argv.includes('--matrix')) {
    await size(360, 640);
    for (const [skill, kind] of [['share', 'share'], ['tables_c', 'array'], ['mult_2digit', 'fetch'], ['frac_magnitude', 'numberline']]) {
      await page.evaluate(async ([id, verb]) => {
        const g = window.__game;
        const { Rng } = await import('./src/rng.js');
        g.rng = new Rng(127);
        g.debugChamber(id, verb);
      }, [skill, kind]);
      await shot(skill, 1150);
      if (kind === 'share') {
        assert((await page.locator('#top-stack').boundingBox()).height <= 160);
        await tap('#bubble-next');
        await shot('next');
        await page.keyboard.press('Enter');
        assert.equal(await page.locator('#bubble').isVisible(), false);
        await tap('#touch-board button:first-child');
        await page.waitForFunction(() => window.__game.verb.shares.pile === 19);
        await tap('#touch-board button:last-child');
        assert.equal(await page.evaluate(() => window.__game.verb.shares.pile), 20);
      }
      if (kind === 'array') {
        await tap('.bed-size button:first-child');
        await tap('.bed-size button:last-child');
        const dims = await page.evaluate(() => window.__game.verb._panel());
        assert.equal(dims.rows, 2);
        assert.equal(dims.cols, 2);
      }
      if (kind === 'fetch') {
        await tap('#btn-hint');
        await shot('model');
        assert.equal(await page.locator('#bubble').isVisible(), false);
        await tap('#model-panel button');
      }
    }
  }
  if (!production) await matrix(page, shot, size, tap);
  assert.deepEqual(errors, []);
  console.log('Grove phone checks passed', { production });
});

async function ferryJourney({ page, profile, size, tap, shot, load, savedSharing }) {
  const starting = await profile();
  await load('00');
  await tap('#trip-help');
  await shot('tip');
  await tap('#trip-help');
  await shot('pair');
  await tap('#trip-undo');
  await load('00011');
  assert.equal(await page.locator('#trip-next').count(), 0);
  await load('1');
  await page.locator('#trip-next').waitFor();
  await shot('lamp', 820);
  await savedSharing(6);
  const earned = await profile();
  assert.equal(earned.bananas, starting.bananas + 2);
  assert.equal(earned.groveLand.water, (starting.groveLand?.water || 0) + 1);
  assert(earned.groveLand.seedTypes > (starting.groveLand?.seedTypes || 1));
  assert.match(await page.locator('.trip-prize').innerText(), /🍌 \+2/);
  assert.equal((await profile()).flags.harbour, true);
  assert.equal((await profile()).grove.sharing.aided, true);
  await tap('#trip-next');
  await size(320, 568);
  await shot('small');
  await load('10101010');
  await page.locator('#trip-next').waitFor();
  await tap('#trip-next');
  await size(390, 844);
  await shot('picnic');
  await load('012');
  await size(640, 360);
  await shot('side');
  await load('210012210');
  await page.locator('#trip-next').waitFor();
  await shot('feast');
  await savedSharing(12);
  assert.equal((await profile()).grove.sharing.aided, false);
  await tap('#trip-again');
  await size(320, 568);
  assert.equal((await profile()).flags.voyage, 5);
  assert.equal(await page.locator('.suggested').count(), 0);
  await tap('#trip-help');
  const guiding = page.locator('[data-load].suggested');
  assert.equal(await guiding.getAttribute('data-load'), '0');
  await shot('together');
  await load('2'); // the child may choose another starting plate
  assert.equal(await guiding.getAttribute('data-load'), '0');
  await load('0');
  assert.equal(await guiding.getAttribute('data-load'), '1');
  await shot('one-each');
  await load('1');
  assert.equal(await guiding.count(), 0);
  await shot('your-turn');
  await load('021200'); // 4, 2, 3 with no rolls left
  await tap('#trip-help');
  assert.equal(await guiding.getAttribute('data-load'), '1');
  await shot('repair');
  await tap('.suggested');
  await page.locator('#trip-next').waitFor();
  await savedSharing(9);
  assert.equal((await profile()).grove.sharing.aided, true);
  assert.equal((await profile()).grove.sharing.matchedFirst, false);
  await tap('#trip-again');
  assert.equal((await profile()).flags.voyage, 3);
  assert.equal(await guiding.count(), 0);
  await load('210021120012');
  await page.locator('#trip-next').waitFor();
  await savedSharing(12);
  assert.equal((await profile()).grove.sharing.aided, false);
  await festivalJourney({ page, profile, size, tap, shot });
  await size(360, 640);
  await load('10100101');
  await shot('spare');
  await tap('#trip-leave');
  await page.locator('#trip-next').waitFor();
  await tap('#trip-home');
  await page.locator('#btn-atlas').waitFor();
  await shot('hub', 1250);
  await tap('#btn-home');
  await tap('#btn-parents');
  await shot('parents');
  await tap('#scr-back');
  await page.reload();
  await tap('#attract-start');
  await tap('#btn-ferry');
  await page.locator('[data-load]').first().waitFor();
  await size(1280, 800);
  await shot('return');
  await tap('#trip-home');
}

// A real language switch, accessibility settings and sibling creation.
// Use DEV only for deterministic problem generation and observing results.
async function matrix(page, shot, size, tap) {
  await page.evaluate(() => window.__game.showTitle());
  const failures = [];
  await size(320, 568);
  await chooseLanguage(page, 'en-GB');
  await tap('#start-settings');
  for (const id of ['tg-contrast', 'tg-textsize', 'tg-textsize', 'tg-motion']) {
    await page.locator('#' + id).click();
  }
  await tap('#scr-back');
  await shot('switcher', 600);
  await page.locator('#switch-explorer').tap();
  await shot('picker', 400);
  await page.locator('#tile-new').tap();
  await tap('#group-skip');
  await tap('#age-skip');
  await page.locator('[data-load]').first().waitFor();
  await shot('english-large', 950);
  const old = await page.evaluate(() => JSON.parse(localStorage.getItem('monkeygrove.save')));
  assert.equal(old.profiles.length, 2);
  assert.equal(old.profiles[1].flags.harbour, undefined);
  assert.equal(old.settings.textScale, 1.3);
  assert.equal(old.settings.highContrast, true);
  await page.keyboard.press('1');
  await page.keyboard.press('2');
  await page.keyboard.press('e');
  await page.keyboard.press('e');
  await shot('english-matching');
  await tap('#trip-home');
  await workshopComfort({ page, shot, size, tap });
  const rooms = [['share', 'share'], ['tables_c', 'array'], ['mult_2digit', 'fetch'], ['frac_magnitude', 'numberline']];
  for (const lang of ['en', 'nl']) {
    await page.evaluate(async (locale) => {
      const { setLang } = await import('./src/i18n.js');
      const { settings } = await import('./src/state.js');
      const { applyComfortSettings } = await import('./src/a11y.js');
      settings().textScale = 1;
      settings().highContrast = false;
      setLang(locale);
      applyComfortSettings();
    }, lang);
    for (const [skill, kind] of rooms) {
      await page.evaluate(async ([id, verb]) => {
        const g = window.__game;
        const { Rng } = await import('./src/rng.js');
        g.rng = new Rng(127);
        g.debugChamber(id, verb);
      }, [skill, kind]);
      for (const [w, h] of [[320, 568], [360, 640], [390, 844], [640, 360], [1280, 800]]) {
        await size(w, h);
        const metrics = await page.evaluate(() => {
          const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
          const targets = [...document.querySelectorAll('#touch-board button, #touch-board input')];
          const missed = targets.flatMap((btn) => {
            const b = btn.getBoundingClientRect();
            const top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
            return b.width >= 48 && b.height >= 48 && btn.contains(top)
              ? [] : [{ x: b.x, y: b.y, w: b.width, h: b.height, coveredBy: top?.outerHTML.slice(0, 60) }];
          });
          return { height: rect('#top-stack').height, targetCount: targets.length, reachable: !missed.length, missed,
            cue: rect('#bubble').height, width: rect('#bubble').width, next: rect('#bubble-next').height };
        });
        console.log(lang, skill, w, JSON.stringify(metrics));
        if (w === 640 && lang === 'nl') await shot('wide-' + skill, 120);
        if (kind === 'share' && w < h && metrics.height > h / 4) failures.push('share cue height');
        if (!(metrics.next >= 48 && metrics.width <= w)) failures.push(`${lang} ${skill} ${w} cue`);
        assert(metrics.targetCount > 0, 'targets were mounted');
        if (!metrics.reachable) {
          failures.push(`${lang} ${skill} ${w} targets`);
          await shot(`fail-${lang}-${skill}-${w}`);
        }
      }
    }
  }
  assert.deepEqual(failures, []);
}

// A touch journey starting at the picnic. The production variants have
// already gone offline before the first crossing and use no development API.
async function festivalJourney({ page, profile, size, tap, shot }) {
  const before = await profile();
  const fact = () => page.locator('#fest-fact').textContent();
  const move = async (...ids) => {
    for (const id of ids) await tap('#fest-' + id);
  };
  await tap('#trip-workshop');
  await page.locator('#fest-help').waitFor();
  await shot('festival', 900);
  await checkWorkshop(page);
  assert.equal(await fact(), '3 × 2 = 6');
  await move('help');
  assert.equal(await page.locator('.suggested').getAttribute('id'), 'fest-addLight');
  await shot('light-help');
  await move('addLight');
  assert.equal(await page.locator('.suggested').count(), 0);
  await size(390, 844);
  await move('addLight');
  await shot('lit');
  assert.equal((await profile()).bananas, before.bananas + 2);
  assert.match(await page.locator('#fest-prompt').innerText(), /🍌 \+2/);
  assert.equal(await fact(), '3 × 4 = 12');
  await move('turn');
  assert.equal((await profile()).bananas, before.bananas + 4);
  assert.equal(await fact(), '4 × 3 = 12');
  await size(568, 320);
  await checkWorkshop(page);
  await shot('rotated');
  await move('share');
  await checkWorkshop(page);
  await move('turn', 'paint');
  assert.equal(await fact(), '3 × 4 = 12');
  assert.equal(await page.locator('#fest-keep').isVisible(), false);
  await move('back');
  assert.equal((await profile()).bananas, before.bananas + 4, 'guest play does not award the host another seed');
  assert.equal(await fact(), '4 × 3 = 12');
  assert.equal((await profile()).workshop, undefined);
  await move('another', 'addLight', 'addLight', 'addLight', 'addLight');
  assert.equal(await fact(), '4 × 6 = 24');
  assert.equal(await page.locator('#fest-delta').textContent(), '12 te veel');
  await shot('overfill');
  await move('removeRow', 'removeRow');
  assert.equal(await fact(), '2 × 6 = 12');
  assert(await page.locator('#fest-turn').isDisabled());
  assert.equal(await page.locator('#fest-score').textContent(), '★★★');
  assert.equal((await profile()).bananas, before.bananas + 6);
  assert.equal((await profile()).groveLand.water, before.groveLand.water + 3);
  await size(360, 640);
  await move('paint');
  await shot('all-three');
  await move('keep');
  await page.locator('#btn-atlas').waitFor();
  await shot('on-island', 1100);
  const stored = await profile();
  assert.deepEqual(stored.workshop, { seed: 'lanterns-12-v1', rows: 2, each: 6, paint: 1 });
  for (const key of ['math', 'grove']) assert.deepEqual(stored[key], before[key]);
  // The first hub visit records today's perks even with no buildings.
  assert.deepEqual(stored.island, { ...before.island, perkDay: stored.streak.giftDay });
  assert.equal(stored.flags.festivalDone, before.flags.festivalDone);
  await page.reload();
  await tap('#attract-start');
  await tap('#btn-workshop');
  await page.locator('#fest-remove').waitFor();
  assert.equal(await fact(), '2 × 6 = 12');
  await size(1280, 800);
  await shot('workshop-return');
  await checkWorkshop(page);
  await move('remove');
  assert.equal((await profile()).workshop, undefined);
  await move('island');
  await tap('#btn-workshop');
  await page.locator('#fest-help').waitFor();
  assert.equal(await fact(), '3 × 2 = 6');
  await move('island');
  await tap('#btn-ferry');
  await page.locator('[data-load]').first().waitFor();
}

async function checkWorkshop(page) {
  const errors = await page.evaluate(() => {
    const errors = [];
    const panel = document.querySelector('.workshop-screen');
    const buttons = [...panel.querySelectorAll('button')].filter((el) => el.offsetWidth);
    const bay = panel.querySelector('#fest-bay').getBoundingClientRect();
    const overlap = (a, b) => a.x < b.right && b.x < a.right && a.y < b.bottom && b.y < a.bottom;
    for (const el of buttons) {
      const r = el.getBoundingClientRect();
      if (r.width < 47.99 || r.height < 47.99 || r.left < 0 || r.top < 0 ||
        r.right > innerWidth || r.bottom > innerHeight || overlap(r, bay) ||
        el.scrollWidth > el.clientWidth + 1 || !el.getAttribute('aria-label')) errors.push(el.id);
      if (buttons.some((other) => other !== el && overlap(r, other.getBoundingClientRect()))) errors.push(el.id + ' overlap');
    }
    if (bay.height < 150 || bay.width < 205 || panel.scrollWidth > innerWidth || panel.scrollHeight > innerHeight ||
      document.querySelectorAll('.screen').length !== 1) errors.push([innerWidth, innerHeight, bay.toJSON()]);
    return errors;
  });
  assert.deepEqual(errors, []);
}

async function workshopComfort({ page, shot, size, tap }) {
  // The returning explorer gets a fresh arrangement after completing 3 × 4.
  for (const [lang, rows] of [['en', 3], ['nl', 2]]) {
    await page.evaluate(async (locale) => {
      const { setLang } = await import('./src/i18n.js');
      setLang(locale);
    }, lang);
    await tap('#btn-workshop');
    await page.locator('#fest-help').waitFor();
    await page.keyboard.press('e');
    assert.equal(await page.locator('.suggested').getAttribute('id'), rows === 3 ? 'fest-addLight' : 'fest-removeRow');
    for (const [w, h] of [[320, 568], [360, 640], [390, 844], [568, 320], [640, 360], [1280, 800]]) {
      await size(w, h);
      await checkWorkshop(page);
      if (w === 320 || w === 568) await shot(`festival-${lang}-${w}`);
    }
    if (rows === 2) await page.locator('#fest-removeRow').press('Enter');
    await page.locator('#fest-addLight').focus();
    for (let each = 2; each < 12 / rows; each++) await page.keyboard.press(each % 2 ? 'Space' : 'Enter');
    assert.equal(await page.locator('#fest-fact').textContent(), `${rows} × ${12 / rows} = 12`);
    await page.locator('#fest-share').waitFor();
    await size(320, 568);
    await checkWorkshop(page);
    await tap('#fest-share');
    await checkWorkshop(page);
    await size(568, 320);
    await checkWorkshop(page);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await page.locator('#btn-atlas').waitFor();
  }
}
