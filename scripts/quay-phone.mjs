import assert from 'node:assert/strict';
import { chooseLanguage, playFromStart } from './phone.mjs';

await playFromStart('quay', async ({ page, tap, profile, errors, size, shot }) => {
  const steps = async (...ids) => {
    for (const id of ids) {
      if (/^(q-|answer-)/.test(id)) await page.locator('#' + id).scrollIntoViewIfNeeded();
      await tap('#' + id);
    }
  };
  const forecast = async expected => assert.match(await page.locator('.q-board .fr-store').innerText(), expected);
  const crane = async n => assert.equal(await page.locator('.fr-map .fr-crane').count(), n);
  await steps('group-4', 'age-9', 'btn-atlas', 'coast', 'hx-trade', 'fr-quay');
  await forecast(/0 → 0/);
  await steps('hx-back', 'fr-load-0', 'hx-cell-10', 'hx-trade', 'fr-quay');
  await forecast(/2 → 3/);
  await shot('intro');
  const before = await profile();
  await steps('q-tax', 'answer-10');
  await shot('hint');
  await steps('answer-8', 'q-reset-plan', 'q-tax', 'answer-8');
  await shot('fund');
  await size(320,568);
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      // A scheduled hub save can run while scrolling on a slow phone.
      if (key === 'monkeygrove.save' && JSON.parse(value).profiles[0].flags.quay) {
        Storage.prototype.setItem = write;
        throw new DOMException('Storage full', 'QuotaExceededError');
      }
      return write.call(this, key, value);
    };
  });
  await steps('answer-2');
  await page.locator('.q-actions [role=alert]').waitFor();
  assert.equal((await profile()).flags.quay, undefined);
  assert.equal((await profile()).bananas, before.bananas);
  await steps('answer-2');
  const built = await profile();
  assert.equal(built.bananas, before.bananas + 2);
  assert.equal(built.groveLand.water, before.groveLand.water + 1);
  assert.equal(built.flags.quay.fees, false);
  assert.deepEqual(built.coasts, before.coasts);
  await shot('built');
  await page.reload();
  await chooseLanguage(page, 'en-GB');
  await size(360,640);
  await steps('attract-start', 'btn-atlas', 'coast', 'hx-trade');
  await crane(1);
  await shot('market');
  await steps('fr-load-0', 'fr-quay');
  assert.match(await page.locator('.q-board').innerText(), /Practice coins/);
  assert.deepEqual((await profile()).freight.yards[0].crates, [3,0]);
  await steps('q-switch', 'hx-back');
  await crane(0);
  await steps('fr-load-0');
  assert.deepEqual((await profile()).freight.stock, [2,0]);
  assert.deepEqual((await profile()).freight.yards[0].crates, [1,0]);
  await size(640,360);
  await steps('fr-quay', 'q-switch', 'q-trade', 'fr-load-0');
  const delivered = await profile();
  assert.deepEqual(delivered.freight.stock, [3,0]);
  const n = 2 + Number(delivered.freight.day.slice(-2)) % 2, income = 2*n - 1;
  await steps('fr-friend-0', 'answer-' + income);
  const sold = await profile();
  assert.equal(sold.groveLand.water, built.groveLand.water + 1);
  assert.equal(sold.groveLand.seedTypes, 7);
  assert.equal(sold.groveLand.plots.home.gardenSize, 4);
  assert.equal(sold.bananas, built.bananas + income);
  await page.locator('#hx-plant').waitFor();
  await steps('fr-back', 'fr-quay', 'q-reset', 'q-fee');
  await shot('fees');
  await steps('q-credit', 'answer-12', 'answer-2', 'answer-0');
  await shot('discount');
  assert.match(await page.locator('.q-actions .q-credit').innerText(), /Tuk 8 → 12 · Pip 14 → 12/);
  assert.match(await page.locator('.q-actions .q-credit').innerText(), /2 → 0/);
  const revised = await profile();
  assert.deepEqual(revised.freight.stock, [3-n,0]);
  assert.equal(revised.bananas, built.bananas + income);
  assert.deepEqual(revised.groveLand, sold.groveLand);
  assert(revised.flags.quay.credit && revised.flags.quay.fees);
  await page.keyboard.press('Escape');
  await crane(1);
  assert.deepEqual(errors, []);
  console.log('Shared crane, budget retry, pause with cargo, trade, fees and rebate passed.');
});
