import assert from 'node:assert/strict';
import { chooseLanguage, playFromStart, refusePayouts } from './phone.mjs';
import { milkRound, readFarm } from '../src/farm/fields.js';

// Reach the cow from the map, including in an installed game with no debug hooks.
await playFromStart('farmgarden', async ({ page, tap, profile, size, shot, errors }) => {
  page.setDefaultTimeout(25000);
  // The German seed name wraps in landscape and used to hide the return button.
  await page.reload();
  await chooseLanguage(page, 'de');
  await tap('#attract-start');
  for (const id of ['group-4','age-9','btn-atlas','farm']) await tap('#' + id);
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  await size(900,600);
  await shot('farm', 1200);
  const fields = ['bananas', 'farm', 'business', 'groveLand'];
  const check = (actual, expected) => {
    for (const field of fields) assert.deepEqual(actual[field], expected[field], field);
  };
  for (let n = 1; n <= 5; n++) {
    await page.touchscreen.tap(658,310);
    await page.locator('#churn-total').waitFor();
    const before = await profile();
    const { goal, jugs } = milkRound(readFarm(before.farm), 1);
    for (let left = goal; left > 0;) {
      const jug = jugs.find(j => j <= left);
      await tap('[data-jug="' + jug + '"]');
      left -= jug;
    }
    if (n === 5) {
      await size(320,568);
      await refusePayouts(page, before.bananas);
      for (let i = 1; i <= 2; i++) {
        await tap('#farm-done');
        assert.equal(await page.evaluate(() => window.refused.length), i);
        check(await profile(), before);
        assert.equal(await page.locator('#farm-plant,.reward-item').count(), 0);
      }
    }
    await tap('#farm-done');
    const receipt = await page.locator('.farm-load .reward-item').innerText();
    const saved = await profile();
    assert.equal(saved.farm.done, n);
    const paid = saved.bananas - before.bananas;
    assert(paid >= 2 && paid <= 4 && receipt.includes('🍌 +' + paid));
    if (n < 5) {
      assert.doesNotMatch(receipt, /🌱|💧/);
      assert.equal(await page.locator('.farm-goal').innerText(), '✓ ' + n + ' / 5 → 🌱 💧');
      if (n === 4) await shot('almost');
      assert.equal(await page.locator('#farm-plant').count(), 0);
      await tap('#farm-on');
    } else {
      for (const attempt of await page.evaluate(() => window.refused)) check(saved, attempt);
      assert.match(receipt, /🌱.*💧\s\+1/u);
      assert.equal(saved.groveLand.water, before.groveLand.water + 1);
      await shot('earned', 900);
      await size(568,320);
      const card = page.locator('.farm-load');
      await shot('landscape', 900);
      assert.deepEqual(await card.evaluate(node => {
        const bounds = node.getBoundingClientRect();
        return [...node.querySelectorAll('button')].filter(button => {
          const r = button.getBoundingClientRect();
          return r.top < Math.max(0, bounds.top) || r.bottom > Math.min(innerHeight, bounds.bottom)
            || r.left < 0 || r.right > innerWidth || r.height < 48 || button.scrollWidth > button.clientWidth + 1;
        }).map(button => button.id);
      }), [], 'All receipt buttons fit in a short landscape viewport');
      await size(320,568);
      await tap('#farm-plant');
      await page.locator('#seed-2[aria-pressed=true]').waitFor();
      await tap('#flower-0');
      await shot('sunflower');
      await page.reload();
      await page.locator('#attract-start').waitFor();
      saved.groveLand.plots.home.flowers[0] = 2;
      check(await profile(), saved);
    }
  }
  assert.deepEqual(errors, []);
  console.log('Five milk deliveries, two declined payments, one sunflower planted, no duplicate deliveries and reload passed.');
});
