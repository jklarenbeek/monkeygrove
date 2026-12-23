import assert from 'node:assert/strict';
import { chooseLanguage, playFromStart } from './phone.mjs';

await playFromStart('fares', async ({ page, tap, profile, errors, size, shot }) => {
  const steps = async (...ids) => {
    for (const id of ids) {
      if (id.startsWith('fare-') || id === 'fr-fares') await page.locator('#' + id).scrollIntoViewIfNeeded();
      await tap('#' + id);
    }
  };
  const act = (...ids) => steps(...ids.map(id => 'fare-' + id));
  const open = () => steps('attract-start','btn-atlas','coast','hx-trade','fr-fares');
  await steps('group-4','age-9','btn-atlas','coast','hx-trade','fr-load-0','hx-cell-10','hx-trade','fr-load-0');
  await shot('market');
  const before = await profile();
  assert(before.freight.yards[0].crates[0] > 0);
  const check = async n => {
    const p = await profile();
    assert.equal(p.bananas, before.bananas + n * 2);
    assert.equal(p.groveLand.water, before.groveLand.water + n);
    for (const key of ['freight','town','coasts','business']) assert.deepEqual(p[key], before[key]);
    return p.flags.fares;
  };
  await steps('fr-fares');
  await shot('equal');
  await act('equal-alone','dock-hint');
  await page.keyboard.press('Escape');
  await page.locator('#fr-fares').waitFor();
  assert.deepEqual((await check(0)).dock, { first:null, helped:true, answer:null });
  await steps('fr-fares');
  await size(320,568);
  await shot('dock');
  await act('dock-bear','entry-paint');
  await shot('paint');
  await page.reload();
  await chooseLanguage(page, 'en-GB');
  await open();
  assert.match(await page.locator('#fare-story').innerText(), /paint/i);
  await act('entry-open','rider-mimi');
  await shot('deal');
  await page.locator('#fare-deal-pact').focus();
  await page.keyboard.press('Enter');
  await act('choice-four');
  await shot('choice');
  const pending = await check(0);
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
  await act('choice-free');
  await page.locator('.hx-screen [role="alert"]').waitFor();
  assert.deepEqual(await check(0), pending);
  await act('choice-free');
  await shot('earned');
  const records = await check(1);
  assert.deepEqual(records.entry, { first:'paint', helped:true, answer:'open' });
  assert.deepEqual(records.dock, { first:'bear', helped:true, answer:'bear' });
  assert.deepEqual(records.choice, { first:'four', helped:true, answer:'free' });
  for (const key of ['equal','rider','deal']) assert.equal(records[key].helped, false);
  await size(640,360);
  await act('again','equal-match','equal-alone','dock-bear','entry-open','rider-mimi','deal-pact','choice-free','exit');
  assert.deepEqual(await check(1), records);
  await page.reload();
  await size(360,640);
  await steps('btn-parents');
  await page.locator('.family-details > summary').click();
  const report = page.locator('[data-fares]');
  await report.scrollIntoViewIfNeeded();
  await shot('family');
  const text = await report.innerText();
  assert.match(text, /Paint one of Bear’s boats blue → Open the dock to Pip/);
  assert.equal(text.match(/with help/g)?.length, 3);
  assert.equal(text.match(/without opening Help/g)?.length, 3);
  assert.deepEqual(await check(1), records);
  assert.deepEqual(errors, []);
  console.log('Boat owners, open access, equal fares, price fixing, affordability, recovery, one prize and family report passed.');
});
