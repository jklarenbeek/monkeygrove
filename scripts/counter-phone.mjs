import assert from 'node:assert/strict';
import { playFromFerry } from './phone.mjs';
import { counterRound, counterSale } from '../src/villages/counter.js';

await playFromFerry('counter', async ({ page, tap, profile, size, shot, errors }) => {
  const act = id => tap(`[data-do="${id}"]`);
  const money = n => '€' + (n / 100).toFixed(2).replace('.', ',');
  await tap('#trip-home');
  await tap('#btn-villages');
  await act('shops');
  const before = await profile();
  await shot('shops');
  for (const level of [0, 1, 2]) {
    const count = async () => (await page.locator('[data-do=level]').innerText()).trim().length;
    for (let i = 0; i < 3 && await count() !== level + 1; i++) await act('level');
    const { value: b } = counterRound(await profile(), level);
    assert.equal(b.level, level);
    await act('counter');
    await shot('offers' + level);
    if (!level) {
      await act('help');
      await act('source0');
      await act('stock1');
      await act('undoJob');
    }
    b.source = level === 1 ? 0 : 1;
    const units = [3, 1, 2][level];
    const s = counterSale(b, units);
    await act('source' + b.source);
    await shot('order' + level);
    await act('stock' + units);
    await shot('shelf' + level);
    const pick = 'cash' + s.options.indexOf(s.answer);
    if (!level) {
      await act('cash' + s.options.findIndex(n => n !== s.answer));
      assert.equal((await profile()).trail?.counter, undefined);
      assert.equal((await profile()).bananas, before.bananas);
    }
    if (level === 2) {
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
      await act(pick);
      assert.equal((await profile()).trail.counter.done, level);
      assert.equal(await page.locator('.v-prize').count(), 0);
    }
    await act(pick);
    await page.locator('[data-mode=receipt]').waitFor();
    await shot('result' + level);
    if (s.profit < 0) assert((await page.locator('.v-cue').innerText()).includes('Verlies ' + money(-s.profit)));
    if (units !== b.offers[b.source].demand) {
      const alternative = counterSale(b, b.offers[b.source].demand);
      assert((await page.locator('.v-note').innerText()).includes(money(alternative.balance)));
    }
    assert((await page.locator('.v-note').innerText()).includes(money(s.balance)));
    assert.match(await page.locator('.v-prize').innerText(), /🍌 \+2/);
    const after = await profile();
    assert.equal(after.trail.counter.done, level + 1);
    assert.equal(after.trail.counter.solo, level);
    assert.equal(after.bananas, before.bananas + 2 * (level + 1));
    assert.deepEqual(after.business, before.business);
    if (level < 2) {
      await act('shops');
      if (!level) await size(320, 568);
      else await size(640, 360);
    }
  }
  await act('pizzeria');
  await tap('#btn-action');
  await page.locator('.business-order-card').waitFor();
  await page.reload();
  await tap('#attract-start');
  assert.equal((await profile()).trail.counter.done, 3);
  assert.equal((await profile()).bananas, before.bananas + 6);
  assert.deepEqual(errors, []);
  console.log('Both suppliers, three shifts, retry, rewards, separate shop funds, pizzeria and reload passed.');
});
