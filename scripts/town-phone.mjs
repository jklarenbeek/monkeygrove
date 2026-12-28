import assert from 'node:assert/strict';
import { failSave, playFromStart } from './phone.mjs';

// Start on the real island, including the installed PWA when offline or public.
await playFromStart('town', async ({ page, tap, profile, errors, size, shot }) => {
  page.setDefaultTimeout(22000);
  const steps = async (...keys) => {
    for (const id of keys) await tap('#bt-' + id);
  };
  const open = async () => {
    await tap('#btn-atlas');
    await tap('#town');
    await page.locator('#bt-lot-24').waitFor();
  };
  await tap('#group-4');
  await tap('#age-9');
  await tap('#btn-atlas');
  await shot('map');
  const before = await profile();
  const wallet = before.bananas;
  assert.equal(wallet, 8);
  await tap('#town');
  await page.locator('#bt-lot-0').waitFor();
  await shot('start');
  await fits(page);
  assert.equal(await page.locator('.bt-tile').count(), 25);
  await steps('lot-13', 'lot-14');
  assert.match(await page.locator('#bt-wishes').textContent(), /bus/);
  assert.equal((await profile()).town, undefined);
  await steps('tab-3', 'pick-wood', 'lot-24', 'wishes');
  await shot('wishes');
  await steps('party');
  await shot('party', 1400);
  assert.equal(await page.locator('.bt-sea .bt-animal').count(), 1);
  await checkAward({ page, profile, before, steps, shot, size });
  let saved = await profile();
  assert.equal(saved.bananas, wallet);
  assert.equal(saved.town.districts.length, 2);
  await steps('save');
  await shot('cross');
  await steps('map', 'visit-0', 'tab-2', 'pick-spa', 'lot-17', 'lot-17', 'tint-3', 'cycle');
  await shot('paint');
  await fits(page);
  await steps('move', 'lot-18', 'close', 'lot-17');
  assert.equal((await profile()).bananas, wallet);
  assert.match(await page.locator('#bt-save').textContent(), /🍌 4/);
  await steps('save');
  saved = await profile();
  const home = saved.town.districts[0];
  assert.deepEqual(home[18], { id: 'spa', paint: 3, style: 1 });
  assert.equal(home[17].id, 'spa');
  assert.equal(saved.bananas, wallet - 4);
  await size(320, 568);
  await steps('tab-0', 'pick-factory', 'lot-8');
  await shot('short');
  await fits(page);
  assert(await page.locator('#bt-save').isDisabled());
  assert.equal((await profile()).town.districts[0][8], null);
  await steps('undo', 'dice', 'undo', 'lot-10', 'erase', 'back', 'discard');
  assert.deepEqual((await profile()).town, saved.town);
  await tap('#atlas-close');
  await page.reload();
  await tap('#attract-start');
  await open();
  assert.equal((await profile()).bananas, wallet - 4);
  await size(844, 390);
  await steps('map', 'visit-1', 'tab-2', 'pick-spa', 'lot-11');
  await shot('wide');
  await fits(page);
  await steps('save', 'map', 'visit-0');
  await size(390, 844);
  await steps('tab-1', 'pick-porch', 'lot-15', 'save');
  await shot('home');
  const after = await profile();
  assert.deepEqual(after.town.plans.sort(), ['porch', 'spa']);
  assert.equal(after.town.districts[1][11].id, 'spa');
  assert.equal(after.town.districts[0][15].id, 'porch');
  assert.equal(after.bananas, wallet - 6);
  assert.deepEqual(after.groveLand, saved.groveLand);
  assert.equal(after.groveLand.water, 1);
  assert.equal(after.town.badges, 1);
  for (const key of ['island', 'avatar', 'math']) assert.deepEqual(after[key], before[key], key);
  await steps('back');
  await tap('#my-plot');
  await tap('#design');
  await page.locator('#goal-0').waitFor();
  await tap('#town-ferry');
  await page.locator('#bt-lot-15').waitFor();
  assert.match(await page.locator('#bt-lot-15').getAttribute('aria-label'), /Veranda/);
  await steps('back');
  await page.locator('#goal-0').waitFor();
  await tap('#atlas-close');
  await tap('#atlas-close');
  assert.equal(await page.locator('.bt-screen').count(), 0);
  assert.deepEqual(errors, []);
  console.log('Free bus, party, new land, two spas for one price, move, undo, discard, denied purchase, reload, reuse, old garden and return passed');
});

async function checkAward({ page, profile, before, steps, shot, size }) {
  // A party is a preview. Neither a failed save nor a replay pays.
  assert.deepEqual((await profile()).groveLand, before.groveLand);
  assert.match(await page.locator('#bt-save').innerText(), /🌱/);
  for (let i = 0; i < 2; i++) {
    await failSave(page);
    await steps('save');
    assert.equal((await profile()).town, undefined);
    assert.deepEqual((await profile()).groveLand, before.groveLand);
    assert.equal(await page.locator('#bt-prize').count(), 0);
    assert.match(await page.locator('#bt-wishes').innerText(), /Niet bewaard/);
  }
  await shot('retry');
  await page.locator('#bt-save').focus();
  await page.keyboard.press('Enter');
  await page.locator('#bt-plant').waitFor();
  assert.match(await page.locator('#bt-prize').innerText(), /🌱.*💧\s\+1/);
  await fits(page);
  await shot('award');
  await size(320, 568);
  await fits(page);
  await size(568, 320);
  await fits(page);
  await size(360, 640);
  const saved = await profile();
  assert.equal(saved.town.badges, 1);
  assert.equal(saved.groveLand.seedTypes, 3);
  assert.equal(saved.groveLand.water, 1);
  await steps('close', 'wishes', 'party');
  assert.equal(await page.locator('#bt-prize').count(), 0);
  assert.deepEqual((await profile()).groveLand, saved.groveLand);
}

async function fits(page) {
  const problems = await page.locator('.bt-screen').evaluate(el => {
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
