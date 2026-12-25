import { visitPrize } from './lesson-prize.mjs';
import assert from 'node:assert/strict';
import { chooseLanguage, playFromStart } from './phone.mjs';

await playFromStart('press', async ({ page, tap, profile, errors, size, shot }) => {
  const steps = async (...ids) => { for (const id of ids) await tap('#' + id); };
  const act = (...ids) => steps(...ids.map(id => 'kt-' + id));
  await steps('group-8','age-12','btn-atlas','my-plot','plant-0','answer-8','design','goal-0','garden');
  assert.equal(await page.locator('#kite-press').count(),0);
  await steps('trailer','loan-long','loan-storm','answer-0','loan-next','loan-next','loan-next','loan-next',
    'loan-compare','loan-longer','loan-pay-4','loan-exit');
  const before = await profile();
  const check = async n => {
    const p = await profile();
    assert.equal(p.bananas,before.bananas + 2*n);
    assert.equal(p.groveLand.water,before.groveLand.water + n);
    assert(p.groveLand.plots.home.watered);
    assert.equal(p.groveLand.plots.home.goal,0);
    assert.deepEqual(p.flags.trailer,before.flags.trailer);
    for (const key of ['business','town','coasts','freight']) assert.deepEqual(p[key],before[key]);
    return p;
  };
  await size(320,568);
  await steps('kite-press');
  await shot('discount');
  await act('colour','discount-30','discount-10','price-30','borrow-20','fee-hint');
  await page.keyboard.press('Escape');
  await page.locator('#kite-press').waitFor();
  assert.equal((await check(0)).flags.press.fee.first,null);
  await page.reload();
  await chooseLanguage(page,'en-GB');
  await size(360,640);
  await steps('attract-start','btn-atlas','my-plot','kite-press');
  assert.match(await page.locator('#kt-story').innerText(),/20 ÷ 10/);
  await shot('interest');
  await page.locator('#kt-fee-2').focus();
  await page.keyboard.press('Space');
  await act('repay-22','total-22','total-32','gap-2','plan-wait','real-reset');
  await shot('terms');
  const pending = await check(0);
  assert.equal(pending.flags.press.plan.helped,false);
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'monkeygrove.save') {
        Storage.prototype.setItem = write;
        throw new DOMException('Storage full', 'QuotaExceededError');
      }
      return write.call(this,key,value);
    };
  });
  await act('real-check');
  await page.locator('.at-card [role="alert"]').waitFor();
  const failed = await check(0);
  assert.deepEqual(failed.flags.press,pending.flags.press);
  assert.deepEqual(failed.groveLand,pending.groveLand);
  await act('real-check');
  const paid = await check(1);
  const record = paid.flags.press;
  assert.deepEqual(record.real,{ first:'reset', helped:true, answer:'check' });
  assert.deepEqual(record.discount,{ first:'30', helped:true, answer:'10' });
  assert.deepEqual(record.fee,{ first:'2', helped:true, answer:'2' });
  await shot('earned');
  await visitPrize(page, profile, tap, 3);
  await size(640,360);
  await act('again','discount-10','price-30','borrow-20','fee-2','repay-22','total-32','gap-2','plan-wait','real-check','exit');
  const replay = await check(1);
  assert.deepEqual(replay.flags,paid.flags);
  assert.deepEqual(replay.groveLand,paid.groveLand);
  await steps('trade-0','answer-4');
  assert.equal((await profile()).bananas,paid.bananas+4);
  await page.reload();
  await size(360,640);
  await steps('btn-parents');
  await page.locator('.family-details > summary').click();
  const report = page.locator('[data-press]');
  assert.equal(await report.locator('b').count(),9);
  assert.match(await report.innerText(),/22 → 32 · with help/);
  assert.match(await report.innerText(),/Count on a restart → Check the terms, fees and total · with help/);
  await report.locator('b').last().scrollIntoViewIfNeeded();
  await shot('family');
  assert.deepEqual(errors,[]);
  console.log('Printer unlock, discount, interest, total, shortfall, real terms, retry, prize, harvest and family review passed.');
});
