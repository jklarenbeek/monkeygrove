import { visitPrize } from './lesson-prize.mjs';
import assert from 'node:assert/strict';
import { chooseLanguage, playFromStart } from './phone.mjs';

await playFromStart('bike', async ({ page, tap, profile, errors, size, shot }) => {
  const steps = async (...ids) => {
    for (const id of ids) await tap('#' + id);
  };
  const ride = (...ids) => steps(...ids.map(id => typeof id === 'number' ? 'answer-' + id : 'bike-' + id));
  const text = () => page.locator('.at-card').innerText();
  await steps('group-4', 'age-9', 'btn-atlas', 'my-plot', 'plant-1', 'answer-12', 'design', 'goal-0', 'garden');
  const before = await profile();
  assert.equal(before.groveLand.plots.home.goal, 0);
  assert(before.groveLand.plots.home.watered);
  await shot('garden');
  await steps('bike');
  await shot('start');
  await ride(16);
  assert.match(await page.locator('.at-note').innerText(), /8 \+ 10 − 4/);
  await ride(14);
  await shot('plans');
  await ride('now', 'storm');
  await shot('short');
  assert.match(await text(), /4 − 2 = 2/);
  await page.keyboard.press('Escape');
  await page.locator('#bike').waitFor();
  await unchanged(before);
  await size(320,568);
  await steps('bike');
  await ride(14, 'now', 'storm', 'rewind', 'wait');
  await ride('hint');
  await shot('reserve');
  await ride(10);
  await shot('saved');
  await ride('now');
  await shot('safe');
  await ride('storm');
  await shot('repair');
  await ride('quiet', 4);
  await shot('loss');
  await unchanged(before);
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'monkeygrove.save') {
        Storage.prototype.setItem = write;
        throw new DOMException('Storage full', 'QuotaExceededError');
      }
      return write.call(this, key, value);
    };
  });
  await ride(2);
  await page.locator('.at-note:not([hidden])').waitFor();
  await unchanged(before);
  await ride(2);
  const after = await profile();
  assert.deepEqual(after.flags.bike, { wait: true, storm: true, quiet: true, helped: true });
  assert.equal(after.bananas, before.bananas + 2);
  assert.equal(after.groveLand.water, before.groveLand.water + 1);
  assert.equal(after.groveLand.plots.home.goal, 0);
  assert.equal(after.groveLand.plots.home.crop, 2);
  assert(after.groveLand.plots.home.watered);
  await shot('earned');
  await visitPrize(page, profile, tap, 2);
  await ride('busy', 8);
  await unchanged(after);
  await size(640,360);
  await ride('again', 14, 'now', 'sun', 'quiet', 0);
  await shot('zero');
  await unchanged(after);
  await page.reload();
  await chooseLanguage(page, 'en-GB');
  await size(360,640);
  await steps('attract-start', 'btn-atlas', 'my-plot', 'bike');
  await ride(14, 'wait', 10, 'now', 'sun', 'busy', 12);
  assert.match(await text(), /Cash left 🪙 12/);
  await shot('gain');
  await ride('back');
  await unchanged(after);
  await steps('trade-0', 'answer-9');
  assert.equal((await profile()).bananas, after.bananas + 12);
  assert.deepEqual(errors, []);
  console.log('Ripe crop, goal, storm, rewind, loss, failed save, prize retry, zero, gain, reload and harvest passed.');

  async function unchanged(old) {
    const p = await profile();
    for (const key of ['bananas','groveLand','business','town','coasts','freight']) assert.deepEqual(p[key], old[key], key);
    assert.deepEqual(p.flags.bike, old.flags.bike);
  }
});
