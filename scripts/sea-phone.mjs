import assert from 'node:assert/strict';
import { failSave, playFromStart, skipOpening, wrong } from './phone.mjs';

// The growing sea as a child meets it: an island out of the mist, a walk on it, its three neighbours, a plan that
// costs bananas and a seed for the garden at home. No fixture and no debug hook until the old save at the end.
await playFromStart('sea', async ({ page, tap, profile, errors, size, shot }) => {
  page.setDefaultTimeout(28000);
  const steps = async (...ids) => { for (const id of ids) await tap('#' + id); };
  const lay = async (tab, id, ...cells) => { await steps('sb-tab-' + tab, 'sb-pick-' + id); for (const i of cells) await steps('sb-cell-' + i); };
  const talk = page.locator('#btn-action').filter({ hasText: '💬' }), hammer = page.locator('#btn-action').filter({ hasText: '🔨' });
  const step = async key => { await page.keyboard.press('Arrow' + key); await page.waitForTimeout(850); };
  const visit = async () => { await steps('btn-atlas', 'town', 'walk-0'); await hammer.waitFor(); };

  await steps('group-6', 'age-10', 'btn-atlas', 'town');
  await shot('mist');
  const start = await profile();
  await steps('isle-0', 'sb-cell-12', 'sb-undo');
  assert(await page.locator('#sb-save').isDisabled());
  await lay(0, 'road', 10, 11, 12, 13, 14);
  await lay(1, 'home', 5, 6);
  await lay(4, 'garden', 7, 8, 9);
  await lay(4, 'wood', 15, 16);
  assert.match(await page.locator('#sb-wishes').textContent(), /3\/3/);
  await shot('table');
  assert.equal((await profile()).sea.isles, undefined);
  await steps('sb-save');
  await page.locator('.sb-page [role=status]').waitFor();
  await shot('party');
  const built = await profile();
  assert.deepEqual([built.bananas, built.groveLand.water, built.sea.done[0]], [start.bananas, 1, 8]);
  await steps('sb-close', 'sb-back', 'walk-0');
  await hammer.waitFor();
  await page.reload();
  await steps('attract-start');
  await visit();
  await shot('island', 1500);

  await step('Left');
  await talk.waitFor();
  await steps('btn-action');
  await tap(wrong(3));
  assert.equal((await profile()).bananas, start.bananas);
  const pending = await profile();
  for (let i = 0; i < 2; i++) {
    await failSave(page);
    await steps('answer-3');
    const p = await profile();
    for (const key of ['bananas', 'sea', 'groveLand']) assert.deepEqual(p[key], pending[key]);
    assert.equal(await page.locator('[id^=answer-]').count(), 1);
  }
  await shot('retry');
  await page.keyboard.press('Enter');
  await page.locator('#order-plant').waitFor();
  await shot('receipt');
  assert.equal((await profile()).bananas, start.bananas + 3);
  await steps('order-1', 'answer-4', 'order-2');
  await shot('ice-hint');
  assert.equal(await page.locator('[id^=answer-]').count(), 0);
  assert.deepEqual((await profile()).sea.done[0], 11);
  await steps('improve');
  await lay(1, 'home', 0);
  await lay(2, 'wind', 17);
  await lay(2, 'shop', 18);
  await lay(2, 'factory', 19);
  await shot('plan');
  await steps('sb-save', 'sb-back');
  await hammer.waitFor();
  assert.equal((await profile()).bananas, start.bananas + 7 - 6);
  await step('Left');
  await talk.waitFor();
  await steps('btn-action', 'order-2', 'answer-4', 'order-plant');
  // The next part of the story was waiting at home. The garden comes after it.
  await skipOpening(page);
  await page.locator('[id^=seed-][aria-pressed=true]').waitFor();
  await steps('flower-0');
  await page.reload();
  await steps('attract-start');
  const sold = await profile();
  assert.deepEqual([sold.bananas, sold.sea.done[0], sold.town.plans], [start.bananas + 5, 15, ['factory']]);
  assert(sold.groveLand.plots.home.flowers[0] > 0);

  await size(844, 390);
  await visit();
  await shot('wide', 1200);
  await step('Left');
  await steps('btn-action');
  assert.equal(await page.locator('[id^=answer-], #order-plant').count(), 0);
  await steps('walk-back', 'btn-home');
  // The sea opens by itself at home, unless a film came first.
  const sea = page.locator('.sea-screen'), film = page.locator('#cutscene-skip');
  await sea.or(film).first().waitFor();
  if (await film.isVisible()) {
    await skipOpening(page);
    await steps('btn-atlas', 'town');
  }
  await size(360, 640);
  for (const key of ['bananas', 'sea', 'groveLand']) assert.deepEqual((await profile())[key], sold[key]);
  await steps('market');
  await page.locator('#fr-load-0').waitFor();
  await page.reload();
  await steps('attract-start', 'btn-atlas', 'my-plot', 'design', 'town-ferry');
  await page.locator('.sea-screen #walk-0').waitFor();

  await oldSave({ page, steps, profile, shot });
  assert.deepEqual(errors, []);
  console.log('Mist, free building, a party, a walk, three neighbours, a wrong answer, a full device, a paid plan, a seed and an old save passed.');
});

// A child who comes back with a street and a shore of the old bays finds both as islands, and loses nothing.
async function oldSave({ page, steps, profile, shot }) {
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('monkeygrove.save')), p = save.profiles[0], lot = (id, paint = 0) => ({ id, paint, style: 0 });
    const tiles = Array(25).fill(null);
    for (const i of [10, 11, 12, 13, 14]) tiles[i] = lot('road');
    Object.assign(tiles, { 5: lot('home', 3), 6: lot('flat', 2), 7: lot('shop', 4), 18: lot('spa', 1) });
    delete p.sea;
    p.town = { v: 1, plans: ['flat', 'spa'], districts: [tiles], current: 0, badges: 1 };
    p.townOrders = [1];
    p.coasts = [{ v: 1, moves: [[10, 0, 0], [5, 1, 0], [13, 2, 5], [11, 0, 0]], lit: true }];
    localStorage.setItem('monkeygrove.save', JSON.stringify(save));
    location.reload();
  });
  await steps('attract-start');
  const old = await profile();
  assert.equal(old.sea?.isles, undefined);
  await steps('btn-atlas', 'town');
  await page.locator('#walk-1').waitFor();
  await shot('old-sea');
  await steps('walk-0');
  await page.locator('#btn-action').filter({ hasText: '🔨' }).waitFor();
  await shot('old-street', 1500);
  await steps('btn-action', 'sb-cell-24', 'sb-save', 'sb-back');
  await page.locator('#btn-home').waitFor();
  const now = await profile();
  assert.deepEqual([now.town, now.townOrders, now.coasts, now.bananas], [old.town, old.townOrders, old.coasts, old.bananas]);
  assert.equal(now.sea.isles[0].land.length, 10);
  assert.equal(now.sea.isles[1].land.length > 5, true);
}
