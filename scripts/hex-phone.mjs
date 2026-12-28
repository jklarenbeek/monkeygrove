import assert from 'node:assert/strict';
import { chooseLanguage, failSave, playFromStart } from './phone.mjs';

// Real onboarding and taps only. The same journey runs offline and on Pages.
await playFromStart('hex', async ({ page, tap, profile, errors, size, shot }) => {
  page.setDefaultTimeout(22000);
  const steps = async (...keys) => {
    for (const id of keys) await tap('#' + id);
  };
  const cell = i => page.locator('#hx-cell-' + i);
  const fit = async i => assert.equal(await cell(i).getAttribute('data-slot'), 'fit', String(i));
  await steps('group-4', 'age-9', 'btn-atlas');
  const before = await profile();
  await shot('map');
  await steps('coast');
  await cell(10).waitFor();
  await shot('start');
  await fits(page);
  await fit(10);
  await steps('hx-cell-11', 'hx-turn');
  assert.equal((await profile()).coasts, undefined);
  assert.notEqual(await cell(10).getAttribute('data-slot'), 'fit');
  await steps('hx-cell-10');
  await fit(10);
  assert.equal((await profile()).town, undefined);
  await steps('hx-cell-10', 'hx-piece-1');
  await fit(5);
  await steps('hx-cell-5', 'hx-piece-2', 'hx-piece-2');
  await page.locator('#hx-turn').focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press('Enter');
  await fit(13);
  await shot('village');
  await steps('hx-cell-13', 'hx-piece-0');
  await fit(11);
  const draft = await profile();
  await failSave(page);
  await steps('hx-cell-11');
  for (let i = 0; i < 2; i++) {
    await page.locator('#hx-retry:focus').waitFor();
    assert.equal(await page.locator('#hx-plant').count(), 0);
    assert.deepEqual((await profile()).coasts, draft.coasts);
    assert.deepEqual((await profile()).groveLand, draft.groveLand);
    if (!i) {
      await shot('retry');
      await failSave(page);
    }
    await page.keyboard.press('Enter');
  }
  await page.locator('#hx-plant').waitFor();
  assert.match(await page.locator('#hx-plant').innerText(), /💧\s\+1/);
  await shot('light');
  const p = await profile();
  assert.equal(p.bananas, before.bananas);
  assert.equal(p.groveLand.water, 1);
  assert.equal(p.groveLand.seedTypes, 3);
  assert(p.coasts[0].lit);
  assert.deepEqual(p.coasts[0].moves, [[10,0,3], [5,1,0], [13,2,5,7], [11,0,0]]);
  await size(844,390);
  await shot('wide');
  await fits(page);
  await steps('hx-walk');
  await shot('landing', 1700);
  await page.locator('#btn-action[aria-label=Lichtbaai]').waitFor();
  await steps('btn-action');
  await cell(5).waitFor();
  await steps('hx-piece-1','hx-turn','hx-turn','hx-turn');
  await fit(6);
  await steps('hx-cell-6');
  assert.match(await page.locator('#hx-goal').innerText(), /Zwemfeest/);
  await shot('swim');
  await steps('hx-cell-6');
  await shot('stream', 1100);
  await page.reload();
  await steps('attract-start', 'btn-atlas', 'town', 'bt-map', 'bt-coast');
  await cell(5).waitFor();
  assert.equal(await cell(5).getAttribute('data-slot'), 'built');
  await size(320,568);
  await shot('small');
  await fits(page);
  await steps('hx-undo','hx-undo','hx-cell-11');
  assert.deepEqual((await profile()).coasts, p.coasts);
  assert.deepEqual((await profile()).groveLand, p.groveLand);
  assert.equal(await page.locator('#hx-plant').count(), 0);
  assert.equal((await profile()).groveLand.water, 1);
  await steps('hx-back');
  await page.locator('#bt-lot-5').waitFor();
  assert.deepEqual((await profile()).town, p.town);
  await page.reload();
  await chooseLanguage(page, 'en-GB');
  await tap('#attract-start');
  await page.locator('#btn-atlas').waitFor();
  assert.match(await page.locator('#btn-atlas').innerText(), /Map/);
  await steps('btn-atlas', 'coast');
  await cell(10).waitFor();
  await shot('english');
  assert.match(await page.locator('.hx-screen').innerText(), /Lantern Coast/);
  assert.deepEqual((await profile()).coasts, p.coasts);
  assert.deepEqual(errors, []);
  console.log('Six sides, rotation, hints, four placements, real landing, reload, undo and one garden gift passed.');
});

async function fits(page) {
  const problems = await page.locator('.hx-screen').evaluate(el => {
    const bad = [];
    if (el.scrollWidth > el.clientWidth + 1) bad.push('horizontal overflow');
    for (const button of el.querySelectorAll('button')) {
      const r = button.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      if (r.x < 0 || r.right > innerWidth + 1 || r.width < 47.99 || r.height < 47.99 ||
        button.scrollWidth > button.clientWidth + 2 || button.scrollHeight > button.clientHeight + 2) bad.push(button.id);
    }
    return bad;
  });
  assert.deepEqual(problems, []);
}
