import assert from 'node:assert/strict';
import { playFromFerry } from './phone.mjs';
import { seasons, phases } from '../src/seasons.js';

await playFromFerry('sky', async ({ page, tap, profile, size, shot, errors }) => {
  const see = (season, phase) => page.waitForFunction(([s, p]) => {
    const sky = document.getElementById('game-canvas').dataset;
    return sky.season === s && sky.phase === p;
  }, [season, phase]);
  const choose = async (season, phase) => {
    await tap('#btn-settings');
    await page.locator('#sky-season').selectOption(season);
    await page.locator('#sky-phase').selectOption(phase);
    if (season === 'spring' && phase === 'dawn') await shot('settings');
    await tap('#scr-back');
    if (season !== 'auto') await see(season, phase);
  };
  await tap('#trip-home');
  await page.locator('#btn-settings').waitFor();
  await shot('local');
  const before = await profile();
  for (const [i, season] of seasons.entries()) {
    for (const [j, phase] of phases.entries()) {
      await choose(season, phase);
      if (i === j || i === 3) await shot(season + '-' + phase);
      if (i === j) {
        await tap('#btn-villages');
        await tap('[data-do=mill]');
        await page.locator('[data-do=garden]').waitFor();
        await see(season, phase);
        await shot('mill-' + season + '-' + phase, 800);
        await tap('[data-do=home]');
      }
    }
  }
  assert.deepEqual((await profile()).math, before.math);
  await tap('#btn-ferry');
  await page.locator('#trip-home').waitFor();
  await shot('night-ferry');
  await tap('#trip-home');
  await tap('#btn-villages');
  await page.locator('[data-do=moon]').waitFor();
  await shot('night-map');
  await tap('[data-do=mill]');
  await shot('night-mill');
  await tap('[data-do=home]');
  await size(568, 320);
  await page.reload();
  // The title has the light of the island too, under a clear sky.
  await page.locator('#attract-start').waitFor();
  await see('winter', 'night');
  assert.equal(await page.evaluate(() => document.getElementById('game-canvas').dataset.weather), 'clear');
  await shot('night-title-reloaded');
  await tap('#attract-start');
  await see('winter', 'night');
  await shot('night-reloaded');
  await tap('#btn-settings');
  assert.equal(await page.locator('#sky-season').inputValue(), 'winter');
  assert.equal(await page.locator('#sky-phase').inputValue(), 'night');
  await page.locator('#tg-motion').click();
  await tap('#scr-back');
  await choose('auto', 'auto');
  await size(360, 640);
  await tap('#btn-villages');
  await tap('[data-do=mill]');
  await page.locator('[data-do=garden]').waitFor();
  await checkAutomaticLight(page, see, shot);
  assert.deepEqual((await profile()).math, before.math);
  assert.deepEqual(errors, []);
  console.log('All 16 island combinations, ferry, village, persistence and return to automatic time passed');
});

// Only the disposable browser's Date is set. Animation frames and touch input
// keep running while the same village stays open, including through a new season.
async function checkAutomaticLight(page, see, shot) {
  // Keep the native animation frame scheduler. Replacing it with a fake
  // timer during rendering can queue frames faster than software WebGL draws.
  await page.evaluate(() => {
    const RealDate = window.Date;
    let instant = RealDate.now();
    window.setIslandDate = (stamp) => { instant = new RealDate(stamp).getTime(); };
    window.Date = class extends RealDate {
      constructor(...args) { super(...(args.length ? args : [instant])); }
      static now() { return instant; }
    };
  });
  const at = async (stamp, season, phase) => {
    await page.evaluate((s) => window.setIslandDate(s), stamp);
    await see(season, phase);
  };
  for (const [time, phase] of [
    ['05:59', 'night'], ['06:00', 'dawn'], ['06:32', 'dawn'], ['07:05', 'dawn'],
    ['07:38', 'dawn'], ['08:10', 'day'], ['15:49', 'day'], ['15:50', 'dusk'],
    ['16:55', 'dusk'], ['17:28', 'dusk'], ['18:00', 'night'],
  ]) {
    await at('2027-01-01T' + time, 'winter', phase);
    await shot('clock-' + time.replace(':', ''), 240);
  }
  await at('2027-06-01T04:59', 'spring', 'dawn');
  await at('2027-06-01T05:00', 'summer', 'dawn');
  await at('2027-07-01T04:00', 'summer', 'dawn');
  await at('2027-07-01T06:10', 'summer', 'day');
  await at('2027-07-01T17:50', 'summer', 'dusk');
  await at('2027-07-01T20:00', 'summer', 'night');
  console.log('Automatic winter and summer twilight, a 05:00 season change and clock jumps passed');
}
