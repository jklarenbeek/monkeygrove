import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';
import { clear } from './solve-chamber.mjs';

// Real local explorers. Start from the cold title, without opening the map.
const solo = process.argv.includes('--solo');
await playFromStart(solo ? 'challenge' : 'duel', async ({ page, tap, size, shot, errors }) => {
  page.setDefaultTimeout(28000);
  const players = () => page.evaluate(() => JSON.parse(localStorage.getItem('monkeygrove.save')).profiles);
  const press = async selector => {
    await page.locator(selector).evaluate(el => el.scrollIntoView({ block: 'nearest', behavior: 'instant' }));
    await tap(selector);
  };
  await tap('#group-4');
  await tap('#age-9');
  await page.locator('#btn-atlas').waitFor();
  await page.reload();
  await tap('#switch-explorer');
  await tap('#tile-new');
  await tap('#group-4');
  await tap('#age-9');
  await page.locator('#btn-atlas').waitFor();
  // Let both first-arrival gifts finish saving before measuring the duel.
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('monkeygrove.save'))
    .profiles.every(p => p.streak.giftDay && p.bananas > 0));
  await page.reload();
  await tap('#btn-duel');
  const before = await players();
  assert.equal(before.length, 2);
  const pick = i => press(`[data-pid="${before[i].id}"]`);
  await pick(0);
  if (solo) {
    await page.locator('#code-in').fill('T3-0');
    await press('#code-play');
  } else {
    await pick(1);
    await press('[data-world=tide]');
    await press('#duel-start');
  }
  await shot('ready');
  const turns = solo ? 1 : 2;
  for (let round = 1; round <= 3; round++) for (let i = 0; i < turns; i++) {
    if (i) await press('#duel-go'); // Pass the phone.
    await press('#duel-go');
    await page.locator('#hud[data-task=fetch]').waitFor({ state: 'attached' });
    await page.locator('#scene-transition').waitFor({ state: 'hidden' });
    const target = round === 3 && i === turns - 1 ? '#duel-done' : '#duel-go';
    const retry = round === 3 && !i;
    if (retry) await rejectFinal(page);
    await clear(page, name => shot(name + '-' + round + '-' + i), retry ? '#res-retry' : target);
    if (retry) {
      await shot('retry');
      await tap('#res-retry');
      const p = (await players())[i];
      assert.equal(p.stats.chambers, 2);
      assert.deepEqual(p.groveLand, before[i].groveLand);
      assert.equal(await page.evaluate(() => window.refused), 2);
      await page.locator('#res-retry').focus();
      await page.keyboard.press('Enter');
    }
    await page.locator(target).waitFor();
    const saved = await players(), p = saved[i];
    assert.equal(p.stats.chambers, round);
    assert.equal(p.stats.correct, 3 * round);
    assert.equal(p.groveLand.water, round === 3 ? 1 : 0);
    assert.equal(p.groveLand.seedTypes, round === 3 ? 3 : 1);
    assert.equal(p.groveLand.plots.tide.flags, 0);
    if (solo || !i && round === 3) assert.deepEqual(saved[1].groveLand, before[1].groveLand);
    assert(p.bananas > before[i].bananas);
    await shot('paid-' + round + '-' + i);
  }
  const done = await players();
  await size(320,568);
  await shot('final');
  assert.equal(await page.locator('[id^=duel-plant-]').count(), turns);
  for (let i = 0; i < turns; i++) {
    const row = await page.locator('.duel-receipt').nth(i).innerText();
    const earned = done[i].bananas - before[i].bananas;
    console.log('Explorer', i + 1, 'earned', earned, 'bananas');
    assert(row.includes('🍌 +' + earned), row);
    assert.match(row, /🌱.*💧\s\+1/);
  }
  if (solo) assert.match(await page.locator('.duel-round').innerText(), /T3-0/);
  await size(568,320);
  await shot('wide');
  await press('#duel-plant-0');
  await page.locator('#seed-2[aria-pressed=true]').waitFor();
  await press('#flower-0');
  await shot('planted');
  await page.reload();
  await page.locator('#attract-start').waitFor();
  const restored = await players();
  assert.equal(restored[0].groveLand.plots.home.flowers[0], 2);
  assert.equal(restored[0].groveLand.water, 1);
  assert.equal(restored[0].bananas, done[0].bananas);
  assert.deepEqual(restored[1].groveLand, done[1].groveLand);
  // The play clock may tick once more while the garden is open.
  assert.deepEqual({ ...restored[1].stats, msPlayed: 0 }, { ...done[1].stats, msPlayed: 0 });
  assert.deepEqual(errors, []);
  console.log(solo ? 'Code' : 'Two explorers', 'three rounds, two failed saves, named rewards, planting and reload passed');
});

async function rejectFinal(page) {
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    window.refused = 0;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'monkeygrove.save' && JSON.parse(value).profiles[0].stats.chambers === 3) {
        if (++window.refused === 2) Storage.prototype.setItem = write;
        throw new DOMException('Storage full', 'QuotaExceededError');
      }
      return write.call(this, key, value);
    };
  });
}
