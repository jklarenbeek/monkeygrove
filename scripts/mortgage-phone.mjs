import assert from 'node:assert/strict';
import { chooseLanguage, playFromStart } from './phone.mjs';

await playFromStart('mortgage', async ({ page, tap, profile, errors, size, shot }) => {
  const steps = async (...ids) => { for (const id of ids) await tap('#' + id); };
  const act = (...ids) => steps(...ids.map(id => typeof id === 'number' ? 'answer-' + id : 'home-' + id));
  const card = () => page.locator('.at-card').innerText();
  await steps('group-8','age-12','btn-atlas','my-plot','plant-0','answer-8','design','goal-0','garden');
  assert.equal(await page.locator('#mortgage').count(), 0);
  await steps('trailer','loan-long','loan-storm','answer-0','loan-next','loan-next','loan-next','loan-next',
    'loan-compare','loan-longer','loan-pay-4','loan-exit');
  const old = await profile();
  assert(old.groveLand.plots.home.watered);
  assert.equal(old.groveLand.plots.home.goal, 0);
  await steps('mortgage');
  await act('slow','borrow');
  assert.match(await card(), /0 \+ 6 − 4 = 2/);
  await shot('missed');
  await page.keyboard.press('Escape');
  await page.locator('#mortgage').waitFor();
  await unchanged(old);
  await size(320,568);
  await steps('mortgage');
  await act('slow','borrow','save');
  assert.match(await card(), /🪙 10/);
  await act('next','next','next');
  assert.match(await card(), /🪙 4/);
  assert.match(await card(), /24 − 0 = 24/);
  await shot('saved');
  await act('compare','hint',18);
  await shot('equity');
  await act(16,'borrow');
  await unchanged(old);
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
  await act('save');
  await page.locator('.at-note').filter({ hasText: 'bewaard' }).waitFor();
  await unchanged(old);
  await act('save');
  const paid = await profile();
  assert.equal(paid.bananas, old.bananas + 2);
  assert.equal(paid.groveLand.water, old.groveLand.water + 1);
  const plots = structuredClone(old.groveLand.plots);
  plots.home.gardenSize++;
  assert.deepEqual(paid.groveLand.plots, plots);
  assert.notEqual(paid.groveLand.seedTypes, old.groveLand.seedTypes);
  assert.deepEqual(paid.flags.trailer, old.flags.trailer);
  assert.deepEqual(paid.flags.mortgage, { borrow: false, slow: true, helped: true });
  await shot('earned');
  await size(640,360);
  await act('reset','regular','save','next','next');
  assert.match(await card(), /🪙 2/);
  await act('next','compare',16,'save','exit');
  await unchanged(paid);
  await page.reload();
  await chooseLanguage(page, 'en-GB');
  await size(360,640);
  await steps('attract-start','btn-atlas','my-plot','mortgage');
  await act('regular');
  assert.match(await card(), /8 \+ 20 = 28/);
  await shot('plans');
  await act('borrow');
  for (const [i, equity] of [12,16,20,24].entries()) {
    if (i) await act('next');
    assert((await card()).includes('24 − ' + (24 - equity) + ' = ' + equity));
    assert((await card()).includes('🪙 ' + (i + 1)));
    if (i === 1) await shot('second');
  }
  await act('compare');
  await shot('compare');
  await act(16,'save','exit');
  await unchanged(paid);
  await steps('trade-0','answer-4');
  assert.equal((await profile()).bananas, paid.bananas + 4);
  assert.deepEqual(errors, []);
  console.log('Credit unlock, missed payment, saving, mortgage, equity, retry, prize, reload and harvest passed.');

  async function unchanged(before) {
    const p = await profile();
    for (const key of ['bananas','groveLand','business','town','coasts','freight']) assert.deepEqual(p[key], before[key], key);
    assert.deepEqual(p.flags.trailer, before.flags.trailer);
    assert.deepEqual(p.flags.mortgage, before.flags.mortgage);
  }
});
