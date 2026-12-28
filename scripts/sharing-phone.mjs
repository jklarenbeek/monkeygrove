import assert from 'node:assert/strict';
import { playFromFerry } from './phone.mjs';

// Use only the ferry's starter route. Each rejected write leaves the solved
// board available, including the first arrangement and any help used.
await playFromFerry('sharing', async ({ page, tap, profile, load, size, shot, errors }) => {
  page.setDefaultTimeout(25000);
  const steps = async (...ids) => { for (const id of ids) await tap('#' + id); };
  const retry = async (scene, route, finish) => {
    const before = await profile();
    const id = '#' + scene + '-retry';
    const button = page.locator(id);
    const plant = page.locator('#' + scene + '-plant');
    const skill = scene === 'trip' ? 'sharing' : 'lanterns';
    await rejectRounds(page, skill, before.trail?.[skill]?.done || 0);
    for (let i = 0; i < 2; i++) {
      if (i) await tap(id);
      else await finish();
      await button.waitFor();
      await page.waitForFunction(([sel, n]) => window.rejected.length === n &&
        document.activeElement?.matches(sel + ':enabled'), [id, i + 1]);
      sameProgress(await profile(), before);
      assert(!await plant.isVisible());
      assert(!await page.locator(scene === 'trip' ? '#trip-next' : '#fest-keep').isVisible());
    }
    await layout(page, id);
    await shot('retry-' + route);
    await page.keyboard.press('Enter');
    await plant.waitFor();
    const after = await profile();
    const rejected = await page.evaluate(() => window.rejected);
    sameProgress(rejected[1], rejected[0]);
    sameProgress(after, rejected[1]);
    assert.equal(after.trail[skill].done, (before.trail?.[skill]?.done || 0) + 1);
    assert.equal(after.bananas, before.bananas + 2);
    assert.equal(after.groveLand.water, before.groveLand.water + 1);
    assert.match(await page.locator(scene === 'trip' ? '.trip-prize' : '#fest-prompt').innerText(), /🍌 \+2.*🌱.*💧\s\+1/s);
    assert(!await button.isVisible());
    await layout(page, '#' + scene + '-plant');
    await shot('saved-' + route);
    return after;
  };
  const plant = async (scene, seed, plot) => {
    await tap('#' + scene + '-plant');
    await page.locator('#seed-' + seed + '[aria-pressed=true]').waitFor();
    await tap('#flower-' + plot);
    assert.equal((await profile()).groveLand.plots.home.flowers[plot], seed);
    await page.reload();
    await steps('attract-start');
    await page.locator('#btn-atlas').waitFor();
    assert.equal((await profile()).groveLand.plots.home.flowers[plot], seed);
  };

  await size(320, 568);
  await tap('#trip-help');
  await load('01010');
  const crossing = await retry('trip', 'ferry', () => load('1'));
  assert.equal(crossing.flags.harbour, true);
  assert.equal(crossing.flags.voyage, 2);
  assert.equal(crossing.grove.sharing.aided, true);
  assert.equal(crossing.trail.sharing.solo, 0);
  await plant('trip', 2, 0);

  await tap('#btn-ferry');
  await load('01010101');
  await tap('#trip-next');
  await size(568, 320);
  await load('01201201201');
  const picnic = await retry('trip', 'picnic', () => load('2'));
  assert.equal(picnic.grove.sharing.scene, 'picnic');
  assert.equal(picnic.trail.sharing.solo, 2);
  await plant('trip', 4, 1);

  await tap('#btn-workshop');
  await steps('fest-help','fest-addLight');
  const lit = await retry('fest', 'lanterns', () => tap('#fest-addLight'));
  assert.equal(lit.trail.lanterns.solo, 0);
  await steps('fest-paint', 'fest-share', 'fest-turn');
  assert(!await page.locator('#fest-plant').isVisible());
  await steps('fest-back');
  sameProgress(await profile(), lit);
  await size(320, 568);
  const turned = await retry('fest', 'turn', () => tap('#fest-turn'));
  await steps('fest-turn', 'fest-turn');
  assert(!await page.locator('#fest-plant').isVisible());
  sameProgress(await profile(), turned);
  await steps('fest-another','fest-removeRow','fest-removeRow','fest-addLight','fest-addLight','fest-addLight','fest-addLight');
  await plant('fest', 7, 2);
  const end = await profile();
  assert.equal(end.trail.lanterns.done, 3);
  assert.deepEqual(end.groveLand.plots.home.flowers.slice(0, 3), [2, 4, 7]);
  assert.equal(end.groveLand.water, 6);
  assert.deepEqual(errors, []);
  console.log('Ferry, picnic, three lantern layouts, repeated failures, retries, guest, rotation, planting and reload passed');
});
// A visible game records another ten seconds even while a retry is open.
// All other fields, including the original summary timestamp, must match.
function sameProgress(now, prior) {
  assert(now.stats.msPlayed >= prior.stats.msPlayed);
  assert.deepEqual(now, { ...prior, stats: { ...prior.stats, msPlayed: now.stats.msPlayed } });
}

async function layout(page, selector) {
  const problems = await page.locator(selector).evaluate(action => {
    const rect = action.getBoundingClientRect();
    const errors = [];
    if (rect.left < 0 || rect.top < 0 || rect.right > innerWidth || rect.bottom > innerHeight ||
        rect.width < 48 || rect.height < 48 || action.scrollWidth > action.clientWidth + 1 ||
        !action.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2))) {
      errors.push(action.id);
    }
    const cue = document.querySelector('.trip-cue').getBoundingClientRect();
    for (const button of document.querySelectorAll('.grove-screen nav button')) {
      const r = button.getBoundingClientRect();
      if (r.width && r.left < cue.right && r.right > cue.left && r.top < cue.bottom && r.bottom > cue.top) {
        errors.push(button.id + ' covers the cue');
      }
    }
    return errors;
  });
  assert.deepEqual(problems, []);
}
// Refuse exactly the two attempted completions, regardless of other writes
// while the browser is waiting for the ferry's Web Lock.
async function rejectRounds(page, skill, done) {
  await page.evaluate(([id, count]) => {
    window.rejected = [];
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'monkeygrove.save') {
        const profile = JSON.parse(value).profiles[0];
        if (profile.trail?.[id]?.done > count) {
          window.rejected.push(profile);
          if (window.rejected.length === 2) Storage.prototype.setItem = write;
          throw new DOMException('Storage full', 'QuotaExceededError');
        }
      }
      return write.call(this, key, value);
    };
  }, [skill, done]);
}
