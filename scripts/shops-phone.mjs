import assert from 'node:assert/strict';
import { playFromFerry } from './phone.mjs';
import { shoppingRound, adjustment, pack } from '../src/villages/groceries.js';

const pizza = process.argv.includes('--pizza');
const shop = pizza ? 'pizzeria' : 'bakery';

await playFromFerry(pizza ? 'pizza' : 'shops', async ({ page, tap, profile, size, shot, errors }) => {
  const wait = (sel) => page.locator(sel).first().waitFor();
  const act = id => tap(`[data-do="${id}"]`);
  const card = () => page.locator('.business-order-card').waitFor();
  const dry = () => wait('canvas[data-weather=indoors]');
  const checkFit = async () => {
    const bad = await page.locator('.screen button:visible').evaluateAll(nodes => nodes.filter(node => {
      const r = node.getBoundingClientRect();
      return r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.top < -1;
    }).map(n => n.outerHTML.slice(0, 130)));
    assert.deepEqual(bad, []);
  };
  await tap('#trip-home');
  await tap('#btn-settings');
  await page.selectOption('#sky-weather', 'storm');
  await tap('#scr-back');
  await tap('#btn-villages');
  await wait('[data-do=shops]');
  await shot('map');
  await act('shops');
  await shot('street');
  await checkFit();
  const before = await profile();
  await wait('[data-do=pizzeria]');
  if (pizza) {
    assert(!before.island.built.includes(shop));
    await bakeDay({ page, profile, tap, shot, wait, act, card, dry, checkFit });
    const after = await profile();
    assert.deepEqual(after.business.bakery, before.business.bakery);
    assert.deepEqual(after.island.built, before.island.built);
    assert.deepEqual(errors, []);
    console.log('Pizzeria passed with a correction, four sales, reload, fresh stock and separate tills.');
    return;
  }
  for (let level = 0; level < 3; level++) {
    const count = async () => (await page.locator('[data-do=level]').innerText()).trim().length;
    for (let i = 0; i < 3 && await count() !== level + 1; i++) await act('level');
    assert.equal(await count(), level + 1);
    const { value: b } = shoppingRound(await profile(), level);
    assert.equal(b.level, level);
    await act('supermarket');
    await dry();
    if (level === 0) {
      await act('pick' + b.need.indexOf(0));
      await act('check');
      await wait('.v-mark[data-do=undo]');
      await shot('hint');
      await act('undo');
      await act('help');
    }
    for (let j = 0; j < 8; j++) {
      const next = adjustment(b).action;
      if (next === 'check') break;
      await act(next);
      pack(b, next);
    }
    await shot('basket' + level);
    await checkFit();
    await act('check');
    await wait('[data-mode=till]');
    await shot('till' + level);
    await checkFit();
    if (!level) {
      await act('pick' + b.options.findIndex(n => n !== b.answer));
      assert(!(await profile()).trail?.groceries);
      await act('back');
      await act('check');
    }
    await act('pick' + b.options.indexOf(b.answer));
    await wait('[data-mode=receipt]');
    await shot('receipt' + level);
    assert.equal((await profile()).trail.groceries.done, level + 1);
    assert.equal((await profile()).trail.groceries.solo, level);
    assert.match(await page.locator('.v-prize').innerText(), /🍌 \+2/);
    await act('shops');
    if (!level) await size(320, 568);
    if (level === 1) await size(640, 360);
  }
  assert.equal((await profile()).bananas, before.bananas + 6);
  assert.equal((await profile()).groveLand.water, before.groveLand.water + 3);
  await size(360, 640);
  await bakeDay({ page, profile, tap, shot, wait, act, card, dry, checkFit });
  assert.deepEqual(errors, []);
  console.log('Shopping and bakery passed with assisted replay, change, reload, four sales and day two.');
});


async function bakeDay({ page, profile, tap, shot, wait, act, card, dry, checkFit }) {
  const walkIn = async () => {
    await act(shop);
    await dry();
    await wait('#btn-action');
    await shot(shop, 1200);
    await tap('#btn-action');
    await card();
  };
  const state = async () => (await profile()).business[shop];
  await walkIn();
  await shot('order');
  await checkFit();
  await tap('#business-stock');
  await shot('stock');
  await tap('#scr-back');
  await tap('#business-walk');
  await tap('#btn-action');
  await card();
  let previous;
  for (let i = 0; i < 4; i++) {
    if (i) {
      await tap('#btn-action');
      await card();
    }
    const order = (await state()).activeOrder;
    if (await page.locator('#business-restock').isVisible()) {
      await shot('refill');
      await tap('#business-restock');
    }
    await tap('#business-prep');
    const prep = order.tasks.find(t => t.kind === 'prep');
    if (previous) {
      assert.notEqual(previous.mode, prep.mode);
      assert.notEqual(previous.priceCents, order.priceCents);
    }
    previous = { mode: prep.mode, priceCents: order.priceCents };
    const e = prep.expected;
    await shot('prep' + i);
    await checkFit();
    if (!i) {
      await tap('#business-hint');
      await wait('#business-feedback');
    }
    if (pizza && !i) await retrySlice({ e, state, tap, wait, shot, prep });
    if (e.slices) {
      await tap(`[data-slices="${e.slices}"]`);
      await tap(`[data-topping="${e.topping}"]`);
      if (pizza) await shot('slices' + i);
    } else if (e.trays) await tap(`[data-total="${e.trays * e.perTray}"]`);
    else if (e.ingredient) {
      await tap(`[data-ingredient="${e.ingredient}"]`);
      await tap(`[data-amount="${e.amount}"]`);
    } else if (e.factor) {
      for (const [id, n] of Object.entries(e.base)) await tap(`[data-scale-ingredient="${id}"][data-scale-amount="${n * e.factor}"]`);
    } else await tap(`[data-amount="${e.of * e.numerator / e.denominator}"]`);
    await tap('#business-prep-done');
    await tap('#business-bake');
    await tap('#business-pay');
    await shot('pay' + i);
    await checkFit();
    await payBill(order, tap);
    await page.locator('#business-serve:enabled').waitFor({ timeout: 45000 });
    if (!i) {
      await shot('ready');
      const { stock, activeOrder, progress } = await state();
      assert(activeOrder.baked);
      await page.reload();
      await tap('#attract-start');
      await tap('#btn-villages');
      await act('shops');
      await walkIn();
      assert.deepEqual((await state()).stock, stock);
      assert.deepEqual((await state()).progress, progress);
      assert.equal((await state()).activeOrder.id, order.id);
    }
    await tap('#business-serve');
    await page.waitForFunction(([id, n]) =>
      JSON.parse(localStorage.getItem('monkeygrove.save')).profiles[0].business[id].history.length === n, [shop, i + 1]);
    assert.equal((await state()).day.ordersServed, i + 1);
    assert.equal((await state()).history.at(-1).id, order.id);
    assert.equal(await page.locator('#business-serve').count(), 0);
    console.log('Served', prep.mode, order.recipeId, order.quantity);
  }
  await shot('day');
  await page.locator('#business-done').scrollIntoViewIfNeeded();
  await tap('#business-done');
  await wait('[data-do=supermarket]');
  assert.equal((await state()).currentDay, 2);
  if (pizza) {
    await walkIn();
    const before = await state();
    await tap('#business-restock');
    await wait('#business-prep');
    const after = await state();
    assert(after.shopCoins < before.shopCoins);
    assert.equal(after.activeOrder.id, before.activeOrder.id);
    assert.deepEqual(after.progress, before.progress);
    await tap('#business-close');
    await wait('[data-do=pizzeria]');
  } else assert.equal((await profile()).trail.groceries.done, 3);
}

async function payBill(order, tap) {
  const bill = order.tasks.find(t => t.kind === 'payment').expected;
  if (bill.changeCents != null) await tap(`[data-change="${bill.changeCents}"]`);
  else if (bill.finalCents != null) await tap(`[data-final="${bill.finalCents}"]`);
  else {
    let left = bill.amountCents;
    for (const coin of [500, 200, 100, 50, 20, 10, 5]) {
      while (left >= coin) { await tap(`[data-money="${coin}"]`); left -= coin; }
    }
    assert.equal(left, 0);
  }
  await tap('#business-payment-done');
}

async function retrySlice({ e, state, tap, wait, shot, prep }) {
  assert([2, 4].includes(e.slices));
  await tap('button.pizza-board');
  await wait('[data-slices="2"][aria-pressed=true]');
  const { stock } = await state();
  await tap('[data-slices="6"]');
  await tap(`[data-topping="${e.topping}"]`);
  await tap('#business-prep-done');
  await wait('#business-feedback');
  assert.deepEqual((await state()).stock, stock);
  assert.equal((await state()).progress[prep.mode].correct, 0);
  await shot('retry');
}
