import assert from 'node:assert/strict';
import { arriveHome, failSave, playFromFerry } from './phone.mjs';
import { weighMove, weighRound } from '../src/villages/weigh.js';
import { boxesOf, earned, levelOf, milkRound, restOf, stallRound, waterAnswer } from '../src/farm/fields.js';

// Three fields from seed to shop, the cow, the stall and the barn, on a phone.
await playFromFerry('farm', async ({ page, tap, profile, size, shot, errors }) => {
  page.setDefaultTimeout(25000);
  const fits = async () => assert.deepEqual(await page.locator('.screen button:visible').evaluateAll(all => all.filter(el => {
    const r = el.getBoundingClientRect();
    return r.left < -1 || r.right > innerWidth + 1;
  }).map(el => el.outerHTML.slice(0, 120))), []);
  const closed = () => page.locator('#screens .farm-task').waitFor({ state: 'detached' });
  // A real tap on a place in the farm.
  const go = async id => {
    await page.locator('#scene-transition').waitFor({ state: 'hidden' });
    const spot = await page.evaluate(id => {
      const g = window.__game, p = g.place.spotOf(id);
      return g.world.screenPos(g.place.worldPos(p.x, p.z, .3));
    }, id);
    const [w, h] = [page.viewportSize().width, page.viewportSize().height];
    if (spot.x > 5 && spot.x < w - 5 && spot.y > 80 && spot.y < h - 5) await page.touchscreen.tap(spot.x, spot.y);
    else await page.evaluate(id => window.__game.farm.open(id), id);
    await page.locator('#screens .farm-task').waitFor();
    await page.waitForTimeout(400); // the click after a tap must not press a new button
    const last = await page.evaluate(() => window.__game.farm.last);
    if (last !== id) await shot('wrong-' + id);
    assert.equal(last, id, `the tap at ${Math.round(spot.x)}, ${Math.round(spot.y)} opens the right place`);
  };
  await tap('#trip-home');
  await tap('#btn-atlas');
  await tap('#farm');
  await page.waitForFunction(() => window.__game?.mode === 'farm' && !window.__game.transitioning);
  await shot('farm', 900);

  async function grow(id, crop) {
    const before = await profile();
    await go(id);
    if (crop) {
      await fits();
      await tap(`[data-crop="${crop}"]`);
    }
    const job = async () => (await profile()).farm.beds[id];
    let now = await job();
    assert.equal(now.step, 0);
    await tap('#farm-done'); // two rows of two are not enough
    await page.locator('#business-feedback:not([hidden])').waitFor();
    const rows = [2, 3, 4, 5, 6, 7, 8, 9, 10].find(n => now.total % n === 0 && now.total / n <= 10 && now.total / n >= 2);
    for (let i = 2; i < rows; i++) await tap('#hand-rows-more');
    for (let i = 2; i < now.total / rows; i++) await tap('#hand-inRow-more');
    await shot(id + '-sow');
    await fits();
    if (id === 'bakery') { // a full device keeps the field as it was
      await failSave(page);
      await tap('#farm-done');
      assert.equal((await job()).step, 0);
    }
    await tap('#farm-done');
    // The field grows first, then the next question comes by itself.
    await page.locator('[data-water]').first().waitFor();
    now = await job();
    assert.equal(now.step, 1);
    await tap(`[data-water="${waterAnswer(now)}"]`);
    await shot(id + '-water');
    await tap('#farm-done');
    await page.locator('[data-boxes]').first().waitFor();
    await tap(`[data-boxes="${boxesOf(now)}"]`);
    if (now.level > 1) await tap(`[data-rest="${restOf(now)}"]`);
    await fits();
    await tap('#farm-done');
    await page.locator('#farm-bring').waitFor();
    if (id === 'pizzeria') { // the boxes also wait for a child who comes back later
      await page.reload();
      await tap('#attract-start');
      await tap('#btn-atlas');
      await tap('#farm');
      await page.waitForFunction(() => window.__game?.mode === 'farm' && !window.__game.transitioning);
      await go(id);
    }
    await tap('#farm-bring');
    await page.locator('#farm-on').waitFor();
    await shot(id + '-receipt');
    const after = await profile();
    assert.equal(after.farm.beds[id], null);
    assert(after.bananas > before.bananas);
    if (crop) {
      const given = after.business[id].stock[crop] - (before.business?.[id]?.stock?.[crop] ?? after.business[id].stock[crop]);
      assert(given >= 0 && after.business[id].stock[crop] <= after.business[id].stockLimit);
    } else assert.equal(after.farm.shelf, before.farm.shelf + boxesOf(now));
    await tap('#farm-on');
    await closed();
  }
  await grow('bakery', 'berries');
  await size(320, 568);
  await grow('pizzeria', 'mushroom');
  await size(844, 390);
  await grow('grocery');
  await size(390, 844);
  assert.equal((await profile()).farm.done, 3);

  const level = async () => levelOf(Number((await profile()).curriculum.confirmedStage?.split('_')[1]) || 4);
  await go('cow');
  const p = await profile(), churn = milkRound(p.farm, await level());
  for (let left = churn.goal; left > 0;) {
    const jug = churn.jugs.find(n => n <= left);
    await tap(`[data-jug="${jug}"]`);
    left -= jug;
  }
  await shot('milk');
  await tap('#farm-done');
  await tap('#farm-on');
  await go('stall');
  const round = stallRound((await profile()).farm, await level());
  const best = round.prices.toSorted((a, b) => earned(round, b).cash - earned(round, a).cash);
  await tap(`[data-price="${best.at(-1)}"]`);
  await tap('#farm-done');
  await page.locator('#business-feedback:not([hidden])').waitFor();
  await tap(`[data-price="${best[0]}"]`);
  await shot('stall');
  await fits();
  await tap('#farm-done');
  await tap('#farm-on');
  await go('barn');
  await shot('barn');
  await tap('#farm-to-bakery');
  await page.waitForFunction(() => window.__game?.mode === 'business' && !window.__game.transitioning);
  await page.evaluate(() => window.__game.confirmHome());
  await page.waitForFunction(() => window.__game?.mode === 'farm' && !window.__game.transitioning);
  assert.equal((await profile()).farm.done, 5);
  // The carrots are on the shelf of Rin, who weighs them.
  await page.evaluate(() => window.__game.confirmHome());
  await arriveHome(page);
  await tap('#btn-atlas');
  await tap('#btn-villages');
  const act = id => tap(`[data-do="${id}"]`);
  await act('shops');
  await shot('street');
  await size(320, 568);
  await fits();
  const { value: b } = weighRound(await profile(), 1), start = await profile();
  await act('weigh');
  await act('check');
  await page.locator('.v-mark').first().waitFor();
  for (let i = 0; i < 20; i++) {
    const move = weighMove(b);
    await act(move);
    if (move === 'check') break;
    b.on.push(Number(move.at(-1)));
  }
  await shot('weigh');
  await fits();
  await failSave(page);
  await act('pick' + b.options.indexOf(b.answer));
  await page.locator('[data-do=retrywin]').waitFor();
  assert.equal((await profile()).farm.shelf, start.farm.shelf, 'nothing is sold until it is saved');
  await act('retrywin');
  await page.locator('[data-mode=receipt]').waitFor();
  assert.equal((await profile()).farm.shelf, start.farm.shelf - 1);
  assert.equal((await profile()).bananas, start.bananas + 2);
  assert.deepEqual(errors, []);
  console.log('Three fields, a refused save, a break, milk, the stall and the way to the bakery and to the scales of Rin passed.');
});
