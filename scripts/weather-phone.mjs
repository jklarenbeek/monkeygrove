import assert from 'node:assert/strict';
import { playFromFerry } from './phone.mjs';
import { weatherTypes } from '../src/seasons.js';

await playFromFerry('weather', async ({ page, tap, profile, size, shot, errors }) => {
  const see = (weather) => page.waitForFunction((id) =>
    document.getElementById('game-canvas').dataset.weather === id, weather);
  const act = (id) => tap(`[data-do="${id}"]`);
  await tap('#trip-home');
  const before = await profile();
  for (const [i, weather] of weatherTypes.entries()) {
    await tap('#btn-settings');
    await page.locator('#sky-season').selectOption(['summer', 'spring', 'winter', 'autumn', 'autumn', 'summer'][i]);
    await page.locator('#sky-phase').selectOption(i === 4 ? 'dawn' : 'day');
    await page.locator('#sky-weather').selectOption(weather);
    if (i === 1) await shot('settings');
    await tap('#scr-back');
    await see(weather);
    if (i === 1 || i === 4 || i === 5) await shot(weather + '-hub');
    await tap('#btn-villages');
    await act('mill');
    await page.locator('[data-do=garden]').waitFor();
    await see(weather);
    await shot(weather, 720);
    if (weather === 'storm') {
      await act('explore');
      await act('moon');
      await see('indoors');
      await shot('moon');
      await act('explore');
    }
    await act('home');
  }
  await page.reload();
  await see('clear');
  await tap('#attract-start');
  await see('storm');
  await tap('#btn-settings');
  assert.equal(await page.locator('#sky-weather').inputValue(), 'storm');
  await tap('#tg-motion');
  await tap('#scr-back');
  await size(320, 568);
  await tap('#btn-villages');
  await act('bloom');
  await shot('quiet');
  await act('home');
  await tap('#btn-settings');
  for (const key of ['season', 'phase', 'weather']) await page.locator('#sky-' + key).selectOption('auto');
  await tap('#scr-back');
  await page.evaluate(() => {
    const Real = window.Date;
    let instant = Real.now();
    window.at = (ts) => { instant = new Real(ts).getTime(); };
    window.Date = class extends Real {
      constructor(...args) { super(...(args.length ? args : [instant])); }
      static now() { return instant; }
    };
  });
  await tap('#btn-villages');
  await act('mill');
  await page.locator('[data-do=garden]').waitFor();
  for (const [stamp, expected] of [['2027-01-16T07:59', 'rain'], ['2027-01-16T08:00', 'snow']]) {
    await page.evaluate((s) => window.at(s), stamp);
    await see(expected);
    assert(await page.locator('[data-do=garden]').isVisible());
  }
  assert.deepEqual((await profile()).math, before.math);
  assert.deepEqual(errors, []);
  console.log('Six weather previews, indoor sky, persistence, calm phone, live weather and maths passed');
});
