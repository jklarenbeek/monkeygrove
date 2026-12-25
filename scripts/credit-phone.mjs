import { visitPrize } from './lesson-prize.mjs';
import assert from 'node:assert/strict';
import { chooseLanguage, playFromStart } from './phone.mjs';

await playFromStart('credit', async ({ page, tap, profile, errors, size, shot }) => {
  const steps = async (...ids) => { for (const id of ids) await tap('#' + id); };
  const act = (...ids) => steps(...ids.map(id => typeof id === 'number' ? 'answer-' + id : 'loan-' + id));
  const card = () => page.locator('.at-card').innerText();
  const receipt = () => page.locator('.at-receipt').innerText();
  const last = async cash => {
    await act('next','next','next','next');
    assert((await receipt()).includes('🪙 ' + cash));
    await act('compare');
  };
  await steps('group-8','age-12','btn-atlas','my-plot','plant-0','answer-8','design','goal-0','garden');
  const old = await profile();
  assert(old.groveLand.plots.home.watered);
  assert.equal(old.groveLand.plots.home.goal, 0);
  await steps('trailer');
  await shot('menu');
  await act('cash','storm',8);
  assert.match(await receipt(), /10 − 2 = 8/);
  await page.keyboard.press('Escape');
  await steps('trailer');
  await act('short');
  await shot('short');
  await act('storm',3);
  assert.match(await card(), /14 − 0 = 14/);
  assert.match(await receipt(), /🪙 4/);
  await shot('missed');
  await unchanged(old);
  await size(320,568);
  await act('reset','long');
  assert.match(await card(), /4 \+ 4 \+ 4 \+ 3/);
  await shot('contract');
  await act('storm','hint',2,0);
  assert.match(await card(), /15 − 4 = 11/);
  assert.equal(await page.locator('.at-card progress').getAttribute('value'), '11');
  await shot('first');
  for (const value of ['11 − 4 = 7','7 − 4 = 3','3 − 3 = 0']) {
    await act('next');
    assert((await card()).includes(value));
  }
  await shot('last');
  assert.equal(await page.locator('.at-card progress').getAttribute('value'), '0');
  await act('next','compare','higher');
  await shot('explain');
  await act('longer','pay-7');
  await shot('fit');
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
  await act('pay-4');
  await page.locator('.at-note').filter({ hasText: 'bewaard' }).waitFor();
  await unchanged(old);
  await act('pay-4');
  const paid = await profile();
  assert.equal(paid.bananas, old.bananas + 2);
  assert.equal(paid.groveLand.water, old.groveLand.water + 1);
  assert.equal(paid.groveLand.plots.home.crop, old.groveLand.plots.home.crop);
  assert.equal(paid.groveLand.plots.home.goal, 0);
  assert.deepEqual(paid.flags.trailer, { route: 'long', storm: true, helped: true });
  await shot('earned');
  await visitPrize(page, profile, tap, 2);
  await size(640,360);
  await act('reset','save','storm',10);
  await last(16);
  await act('longer','pay-4','reset','cash','regular',8);
  await last(40);
  await act('longer','pay-4');
  await unchanged(paid);
  await page.reload();
  await chooseLanguage(page, 'en-GB');
  await size(360,640);
  await steps('attract-start','btn-atlas','my-plot','trailer');
  await act('short','regular',13);
  await last(38);
  for (const pair of ['18 / 🪙 40','18 / 🪙 36','20 / 🪙 38','21 / 🪙 37']) assert((await card()).includes(pair));
  await shot('compare');
  await act('longer','pay-4','exit');
  await unchanged(paid);
  await steps('trade-0','answer-4');
  assert.equal((await profile()).bananas, paid.bananas + 4);
  assert.deepEqual(errors, []);
  console.log('Cash, saving, both loans, blocked payments, final instalment, save retry, prize, reload and harvest passed.');

  async function unchanged(before) {
    const p = await profile();
    for (const key of ['bananas','groveLand','business','town','coasts','freight']) assert.deepEqual(p[key], before[key], key);
    assert.deepEqual(p.flags.trailer, before.flags.trailer);
  }
});
