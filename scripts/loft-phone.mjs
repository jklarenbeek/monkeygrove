import assert from 'node:assert/strict';
import { chooseLanguage, playFromStart } from './phone.mjs';

await playFromStart('loft', async ({ page, tap, profile, errors, size, shot }) => {
  const steps = async (...ids) => { for (const id of ids) await tap('#' + id); };
  const act = (...ids) => steps(...ids.map(id => 'kt-' + id));
  await steps('group-8','age-12','btn-atlas','my-plot','plant-0','answer-8','design','goal-0','garden');
  assert.equal(await page.locator('#kite-loft').count(),0);
  await steps('trailer','loan-long','loan-storm','answer-0','loan-next','loan-next','loan-next','loan-next',
    'loan-compare','loan-longer','loan-pay-4','loan-exit');
  assert.equal(await page.locator('#kite-loft').count(),0);
  await steps('mortgage','home-slow','home-borrow','home-save','home-next','home-next','home-next',
    'home-compare','answer-16','home-save');
  const before = await profile();
  assert.deepEqual(before.flags.mortgage,{ borrow:false, slow:true, helped:false });
  const check = async n => {
    const p = await profile();
    assert.equal(p.bananas,before.bananas + 2*n);
    assert.equal(p.groveLand.water,before.groveLand.water + n);
    assert(p.groveLand.plots.home.watered);
    assert.equal(p.groveLand.plots.home.goal,0);
    assert.deepEqual(p.flags.trailer,before.flags.trailer);
    assert.deepEqual(p.flags.mortgage,before.flags.mortgage);
    assert(!p.flags.press);
    for (const key of ['business','town','coasts','freight']) assert.deepEqual(p[key],before[key]);
    return p;
  };
  await size(320,568);
  await steps('home-loft');
  const picture = () => page.locator('.at-card svg').innerHTML();
  const original = await picture();
  await act('colour');
  assert.notEqual(await picture(),original);
  await shot('workshop');
  await act('start-12','term-long','term-short','fits-long','part-hint');
  await page.keyboard.press('Escape');
  await page.locator('#kite-loft').waitFor();
  assert.equal((await check(0)).flags.loft.part.first,null);
  await page.reload();
  await chooseLanguage(page,'en-GB');
  await size(360,640);
  await steps('attract-start','btn-atlas','my-plot','kite-loft');
  assert.match(await page.locator('#kt-story').innerText(),/4 − 1/);
  await shot('principal');
  await page.locator('#kt-part-3').focus();
  await page.keyboard.press('Space');
  await act('left-9','share-11','fall-11','fall-8','risk-garden');
  await shot('security');
  const pending = await check(0);
  assert.equal(pending.flags.loft.fits.helped,false);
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
  await act('risk-shop');
  await page.locator('.at-card [role="alert"]').waitFor();
  const failed = await check(0);
  assert.deepEqual(failed.flags.loft,pending.flags.loft);
  assert.deepEqual(failed.groveLand,pending.groveLand);
  await act('risk-shop');
  const paid = await check(1);
  const record = paid.flags.loft;
  assert.deepEqual(record.risk,{ first:'garden', helped:true, answer:'shop' });
  assert.deepEqual(record.term,{ first:'long', helped:true, answer:'short' });
  assert.deepEqual(record.part,{ first:'3', helped:true, answer:'3' });
  await shot('earned');
  await size(640,360);
  await act('again','start-12','term-short','fits-long','part-3','left-9','share-11','fall-8','risk-shop','exit');
  const replay = await check(1);
  assert.deepEqual(replay.flags,paid.flags);
  assert.deepEqual(replay.groveLand,paid.groveLand);
  await steps('trade-0','answer-4');
  assert.equal((await profile()).bananas,paid.bananas+4);
  await page.reload();
  await size(360,640);
  await steps('btn-parents');
  await page.locator('.family-details > summary').click();
  const report = page.locator('[data-loft]');
  assert.equal(await report.locator('b').count(),8);
  assert.match(await report.innerText(),/11 → 8 · with help/);
  assert.match(await report.innerText(),/Your garden → His workshop · with help/);
  await report.locator('b').last().scrollIntoViewIfNeeded();
  await shot('family');
  assert.deepEqual(errors,[]);
  console.log('Workshop unlock, term, affordability, principal, equity, value change, collateral, retry, prize, harvest and family review passed.');
});
