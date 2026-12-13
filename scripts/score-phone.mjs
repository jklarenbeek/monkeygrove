import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

// Observe actual periodic voices on the installed build, without a debug API.
function probe() {
  const Base = window.AudioContext;
  window.pitches = [];
  window.AudioContext = class extends Base {
    createOscillator() {
      const o = super.createOscillator(), start = o.start.bind(o);
      o.start = t => {
        if (o.type === 'custom') window.pitches.push(Math.round(69 + 12 * Math.log2(o.frequency.value / 440)));
        return start(t);
      };
      return o;
    }
  };
}

await playFromStart('score', async ({ page, tap, errors }) => {
  page.setDefaultTimeout(25000);
  async function hear(id, midi) {
    await page.evaluate(() => { window.pitches = []; });
    await tap(id);
    await page.waitForFunction(n => window.pitches.includes(n), midi);
    console.log(id, 'played', midi);
  }
  await tap('#group-4');
  await hear('#age-9', 36);
  await tap('#btn-settings');
  await page.locator('#sky-phase').selectOption('night');
  await page.locator('#sky-weather').selectOption('snow');
  await page.locator('#sky-season').selectOption('winter');
  await tap('#tg-music');
  await page.evaluate(() => { window.pitches = []; });
  await page.waitForTimeout(1100);
  assert.deepEqual(await page.evaluate(() => window.pitches), []);
  await hear('#tg-music', 36);
  await tap('#scr-back');
  await tap('#btn-atlas');
  await hear('#coast', 38);
  await hear('#hx-trade', 33);
  await hear('#hx-back', 38);
  await hear('#hx-back', 36);
  await hear('#my-plot', 76);
  await tap('#atlas-close');
  await tap('#btn-villages');
  await hear('[data-do=mill]', 43);
  await tap('[data-do=explore]');
  await hear('[data-do=bloom]', 41);
  await tap('[data-do=explore]');
  await hear('[data-do=cape]', 38);
  await tap('[data-do=home]');
  await page.locator('#btn-atlas').waitFor();
  assert.deepEqual(errors, []);
}, probe);
