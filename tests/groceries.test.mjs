import { test } from 'vitest';
import assert from 'node:assert/strict';
import { Rng } from '../src/rng.js';
import { finishRound, readTrail, setLevel } from '../src/math/trail.js';
import { adjustment, pack, shoppingRound } from '../src/villages/groceries.js';
import { counterRound, counterSale, floatCents } from '../src/villages/counter.js';
import { RECIPES } from '../src/business/data.js';
import { createShopState, applyPrepAction, completeOrder, refillCost,
  ensureOrderMakeable, nextBusinessOrder, refillOrder, restockIngredient } from '../src/business/engine.js';

test('supermarket shifts cap sales by supply and demand and reconcile every till without using shop funds', () => {
  for (const level of [0, 1, 2]) {
    const p = {};
    for (let turn = 0; turn < 30; turn++) {
      const { value: b, attempt } = counterRound(p, level);
      assert.equal(counterSale(b, 1), null);
      for (const [source, offer] of b.offers.entries()) {
        b.source = source;
        assert.equal(offer.cost, (source ? RECIPES.margherita : RECIPES.flatbread).basePriceCents);
        for (const units of [0, 4, 1.5, '2']) assert.equal(counterSale(b, units), null);
        for (const units of [1, 2, 3]) {
          const s = counterSale(b, units);
          assert.equal(s.sold, Math.min(offer.demand, units));
          assert.equal(s.sold + s.gift, units);
          assert.equal(s.profit, s.sold * offer.price - units * offer.cost);
          assert.equal(s.balance, floatCents + s.profit);
          assert.equal(s.answer, [s.sold, s.revenue, s.balance][level]);
          assert.equal(new Set(s.options).size, 3);
          assert(s.options.includes(s.answer));
          assert(s.spent <= floatCents);
        }
      }
      finishRound(p, attempt);
      finishRound(p, attempt);
      p.trail = readTrail(p.trail);
      setLevel(p, level);
      assert.equal(p.trail.counter.done, turn + 1);
      assert.deepEqual(Object.keys(p), ['trail']);
    }
  }
});

test('a shopper can undo mistakes and reach one exact till answer in every round', () => {
  for (const level of [0, 1, 2]) {
    const p = {};
    for (let i = 0; i < 180; i++) {
      const { value: b, attempt } = shoppingRound(p, level);
      assert.equal(b.level, level);
      assert(!p.trail?.groceries.recent.includes(attempt.key));
      assert.equal(new Set(b.options).size, 3);
      assert(b.options.every(n => Number.isInteger(n) && n > 0));
      const extra = b.need.indexOf(0);
      pack(b, 'pick' + extra);
      assert.equal(adjustment(b).action, 'undo');
      for (let j = 0; j < 8 && adjustment(b).action !== 'check'; j++) pack(b, adjustment(b).action);
      assert.deepEqual(b.need, b.count);
      assert.equal(adjustment(b).action, 'check');
      assert.equal(b.cost, b.bag.reduce((sum, id) => sum + b.prices[id], 0));
      assert(b.options.includes(level === 2 ? b.paid - b.cost : b.cost));
      assert(b.prices.every(n => n % [100, 50, 25][level] === 0));
      if (level === 2) assert([500, 1000, 2000].includes(b.paid));
      finishRound(p, attempt);
      setLevel(p, level);
    }
    assert.equal(p.trail.groceries.done, 180);
  }
});

test('two solo shops advance, two helped shops ease back, and receipts cannot pay twice', () => {
  const p = {};
  for (const helped of [false, false, true, true]) {
    const { attempt } = shoppingRound(p, 0);
    if (helped) assert.equal(attempt.level, 1);
    attempt.helped = helped;
    finishRound(p, attempt);
    finishRound(p, attempt);
    p.trail = readTrail(JSON.parse(JSON.stringify(p.trail)));
  }
  assert.equal(p.trail.groceries.level, 0);
  assert.equal(p.trail.groceries.solo, 2);
  assert.equal(p.trail.groceries.done, 4);
  assert(!shoppingRound({}, 0).attempt.helped);
});

test('restocking is never a maths miss, stock and costs are consumed exactly once, including after reload', () => {
  const shop = createShopState('bakery');
  shop.stock = { flour: 0, milk: 0, berries: 0 };
  const initial = shop.shopCoins = 1000;
  const order = shop.activeOrder = nextBusinessOrder(shop, {}, { rng: { pick: xs => xs[0] } });
  const task = order.tasks[0];
  assert.equal(applyPrepAction(shop, order, task, task.expected).reason, 'stock');
  assert.deepEqual(shop.progress, {});
  assert(restockIngredient(shop, 'flour', 1).ok);
  assert(refillCost(shop, order) > 0);
  refillOrder(shop, order);
  refillOrder(shop, order);
  assert.equal(initial - shop.shopCoins, order.costCents);
  assert(applyPrepAction(shop, order, task, task.expected).correct);
  const resumed = JSON.parse(JSON.stringify(shop));
  assert.equal(refillCost(resumed, resumed.activeOrder), 0);
  assert(!ensureOrderMakeable(resumed, resumed.activeOrder));
  refillOrder(resumed, resumed.activeOrder);
  assert.equal(resumed.stock.flour, 0);
  const sale = completeOrder(resumed, resumed.activeOrder);
  assert.equal(resumed.shopCoins, initial + sale.profitCents);
  assert.equal(resumed.progress[task.mode].attempts, 1);
});

test('the first bakery day rotates prep and totals, later shops honour exact discounts', () => {
  for (const id of ['bakery', 'pizzeria']) {
    const state = createShopState(id);
    const rng = new Rng(93);
    for (let i = 0; i < 8; i++) {
      const order = nextBusinessOrder(state, { confirmedStage: 'grade_4' }, { rng });
      const prev = state.history.at(-1);
      assert.notEqual(order.tasks[0].mode, prev?.prep);
      assert.notEqual(order.priceCents, prev?.priceCents);
      completeOrder(state, order);
    }
    let discounts = 0;
    for (let i = 0; i < 80; i++) {
      const order = nextBusinessOrder(state, { confirmedStage: 'grade_8' }, { rng });
      const before = state.day.revenueCents;
      const task = order.tasks[1];
      completeOrder(state, order, { tipCents: 25 });
      if (task.mode === 'percentage_discount') {
        discounts++;
        const paid = order.priceCents * .9;
        assert.equal(task.expected.finalCents, paid);
        assert.equal(state.history.at(-1).priceCents, paid);
        assert.equal(state.day.revenueCents - before, paid + 25);
      }
    }
    assert(discounts > 0);
  }
});
