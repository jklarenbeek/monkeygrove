import { retryWin } from './village-retry.mjs';
import assert from 'node:assert/strict';
import { playFromFerry, failSave } from './phone.mjs';
import { mission, nudge, adjust, signals } from '../src/villages/moon.js';

await playFromFerry('bay', async ({ page, profile, size, tap, shot, load, savedSharing, errors }) => {
  const act = (id) => tap(`[data-do="${id}"]`);
  const scene = (mode) => page.locator(`.village-screen[data-mode="${mode}"]`).waitFor();
  await load('010101');
  await savedSharing(6);
  await tap('#trip-villages');
  await scene('map');
  // Claim the first island-arrival gift before measuring signal rewards.
  await act('home');
  await tap('#btn-villages');
  await scene('map');
  await shot('map');
  await act('moon');
  await scene('moon');
  await shot('intro');
  const recent = {};
  for (let trip = 0; trip < 3; trip++) {
    await act('tide');
    for (const id of signals) {
      await scene('signal');
      const old = await profile();
      const { value: b, attempt } = mission(old, id, 1);
      assert.notEqual(recent[id], attempt.key);
      recent[id] = attempt.key;
      if (id !== 'pilot') assert.equal(attempt.level, trip < 2 ? 1 : 2);
      await size(320, 568);
      await shot(id + trip);
      if (id === 'pilot' && trip === 0) {
        await act('send');
        assert.equal((await profile()).trail.pilot, undefined);
        assert.equal((await profile()).bananas, old.bananas);
        assert.equal(await page.locator('.v-prize').count(), 0);
        await act('help');
        assert(await page.locator('.v-mark').isVisible());
        await shot('pilot-tip');
        await act('help');
        assert.equal(await page.locator('.v-mark').count(), 0);
      }
      if (!trip) {
        await size(568, 320);
        await shot(id + '-wide');
      }
      for (let i = 0; i < 24 && nudge(b) !== 'send'; i++) {
        const move = nudge(b);
        assert(adjust(b, move));
        await act('pick' + move);
      }
      assert.equal(nudge(b), 'send');
      const retry = trip === 0 || (trip === 2 && id === 'pilot');
      if (retry) await failSave(page);
      await act('send');
      if (retry) await retryWin({ page, profile, shot }, id, old);
      await scene('discovery');
      const earned = (await profile()).trail[id];
      assert.equal((await profile()).bananas, old.bananas + 2);
      assert.equal((await profile()).groveLand.water, old.groveLand.water + 1);
      assert.match(await page.locator('.v-prize').innerText(), /🍌 \+2/);
      assert.equal(earned.done, trip + 1);
      assert.equal(earned.solo, trip + (id === 'pilot' ? 0 : 1));
      assert.equal(earned.recent[0], attempt.key);
      if (id !== 'pilot') await act(signals[signals.indexOf(id) + 1]);
    }
    await size(390, 844);
    await shot('surprise' + trip, 800);
    await act('splash');
    if (!trip) await shot('seasonal', 800);
    if (trip === 2) await plantStar({ page, profile, act, tap, shot });
    await act('moon');
    await shot('chapter' + (trip + 1));
    if (trip === 0) {
      const completed = await profile();
      await page.reload();
      await tap('#attract-start');
      await tap('#btn-villages');
      await scene('map');
      assert.deepEqual((await profile()).trail, completed.trail);
      assert.equal((await profile()).bananas, completed.bananas);
      assert.deepEqual((await profile()).groveLand, completed.groveLand);
      await shot('visitor');
      await act('moon');
    }
  }
  await act('level');
  await act('level');
  assert.equal((await profile()).trail.beam.level, 0);
  await act('beam');
  await act('help');
  await act('back');
  assert.equal((await profile()).trail.beam.done, 3);
  await act('explore');
  await act('home');
  await tap('#btn-home');
  await tap('#btn-parents');
  await tap('.family-details summary');
  const record = page.locator('[data-trail]');
  await record.scrollIntoViewIfNeeded();
  assert.match(await record.textContent(), /Klokkijken 3\/3/);
  assert.match(await record.textContent(), /Koers bepalen 2\/3/);
  await shot('ledger');
  assert.deepEqual(errors, []);
  console.log('Three rescues, new items, automatic levels, hints, manual choice, reload, parent ledger passed');
});

async function plantStar({ page, profile, act, tap, shot }) {
  const completed = await profile();
  await act('plant');
  await page.locator('#seed-9[aria-pressed=true]').waitFor();
  await tap('#flower-0');
  await shot('starflower');
  await page.reload();
  await tap('#attract-start');
  await tap('#btn-villages');
  assert.equal((await profile()).groveLand.plots.home.flowers[0], 9);
  assert.equal((await profile()).bananas, completed.bananas);
}
