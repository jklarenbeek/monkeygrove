import { test } from 'vitest';
import assert from 'node:assert/strict';
import {
  BUSINESS_MODES,
  CUSTOMER_IDS,
  INGREDIENTS,
  RECIPES,
  UPGRADES,
} from '../src/business/data.js';
import {
  applyPrepAction,
  applyPaymentAction,
  applyReviewAction,
  bakeDurationMs,
  buyUpgrade,
  completeOrder,
  createShopState,
  dailyBusinessReport,
  ensureOrderMakeable,
  ensureShop,
  nextBusinessOrder,
  nextBusinessReview,
  orderIsMakeable,
  ordersPerDay,
  stockPlan,
  restockIngredient,
  classifyBusinessMiss,
  aggregateBusinessReport,
  ensureBusinessState,
} from '../src/business/engine.js';
import { createCurriculumState } from '../src/curriculum/placement.js';
import { Rng } from '../src/rng.js';

test('business data reuses the four helper customers', () => {
  assert.deepEqual(CUSTOMER_IDS, ['turtle', 'bunny', 'duckling', 'owl']);
  assert.equal(RECIPES.margherita.titleKey, 'business.recipe.margherita');
  assert.ok(INGREDIENTS.dough);
  assert.ok(UPGRADES.extra_oven);
});

test('fresh business state is local, gentle, and stocked for first orders', () => {
  const state = createShopState('pizzeria');
  assert.equal(state.level, 1);
  assert.equal(state.shopCoins, 0);
  assert.deepEqual(state.upgrades, []);
  assert.equal(state.day.ordersServed, 0);
  assert.ok(state.stock.dough >= 4);
  assert.ok(state.stock.sauce >= 4);
});

// ---------------------------------------------------------------------------
// Phase 5: the business world DIAGNOSES, it does not just check totals. A wrong
// answer is tagged with the same misconception vocabulary the four worlds use.

test('classifyBusinessMiss tags the part-vs-whole percent slip', () => {
  const expected = { originalCents: 600, percent: 10, finalCents: 540 };
  // paid the full price (forgot the discount)
  assert.equal(classifyBusinessMiss('percentage_discount', expected, { finalCents: 600 }), 'whole_number_bias');
  // returned just the discount amount
  assert.equal(classifyBusinessMiss('percentage_discount', expected, { finalCents: 60 }), 'whole_number_bias');
  // a different near miss is not over-claimed as the named trap
  assert.equal(classifyBusinessMiss('percentage_discount', expected, { finalCents: 545 }), 'near_miss');
});

test('classifyBusinessMiss tags the comma slip in money change', () => {
  const expected = { paidCents: 1000, changeCents: 250 };
  assert.equal(classifyBusinessMiss('decimal_money_change', expected, { changeCents: 2500 }), 'comma_misalign');
  assert.equal(classifyBusinessMiss('decimal_money_change', expected, { changeCents: 25 }), 'comma_misalign');
  assert.equal(classifyBusinessMiss('decimal_money_change', expected, { changeCents: 240 }), 'near_miss');
});

test('classifyBusinessMiss tags forgetting to scale a recipe', () => {
  const expected = { factor: 3, base: { flour: 2, berries: 1 } };
  // left every ingredient at the base amount
  assert.equal(classifyBusinessMiss('scale_recipe', expected, { ingredients: { flour: 2, berries: 1 } }), 'whole_number_bias');
  assert.equal(classifyBusinessMiss('scale_recipe', expected, { ingredients: { flour: 6, berries: 2 } }), 'near_miss');
});

test('a wrong payment surfaces its misconception tag, not just a false total', () => {
  const state = createShopState('pizzeria');
  const task = {
    id: 'o1:pay:discount', kind: 'payment', mode: 'percentage_discount',
    objectiveId: 'nl_po.grade7.percentages_intro',
    expected: { originalCents: 800, percent: 10, finalCents: 720 },
  };
  const res = applyPaymentAction(state, { id: 'o1' }, task, { finalCents: 800 });
  assert.equal(res.correct, false);
  assert.equal(res.tag, 'whole_number_bias');
  // a correct answer is tagged 'correct'
  const ok = applyPaymentAction(state, { id: 'o1' }, task, { finalCents: 720 });
  assert.equal(ok.correct, true);
  assert.equal(ok.tag, 'correct');
});

test('order generation chooses stage-appropriate tasks from curriculum', () => {
  const curriculum = createCurriculumState({ age: 8 });
  const state = createShopState('pizzeria');
  const order = nextBusinessOrder(state, curriculum, { rng: new Rng(123) });

  assert.ok(CUSTOMER_IDS.includes(order.customerId));
  assert.ok(order.recipeId in RECIPES);
  assert.ok(order.tasks.length >= 2);
  assert.ok(order.tasks.every((task) => task.objectiveId.startsWith('nl_po.')));
  assert.ok(order.tasks.some((task) => task.kind === 'prep'));
  assert.ok(order.tasks.some((task) => task.kind === 'payment'));
});

test('orders never carry a task the serve flow cannot complete', () => {
  const curriculum = createCurriculumState({ age: 11 }); // grade 8 — the old inert-task case
  const state = createShopState('pizzeria');
  for (let i = 0; i < 12; i++) {
    const order = nextBusinessOrder(state, curriculum, { rng: new Rng(`order-${i}`) });
    for (const task of order.tasks) {
      assert.ok(task.kind === 'prep' || task.kind === 'payment',
        `order task ${task.mode} is a completable prep/payment step`);
    }
  }
});

test('extra ovens bake faster (the extra_oven upgrade has a real effect)', () => {
  const state = createShopState('pizzeria');
  const oneOven = bakeDurationMs(state);
  assert.ok(oneOven > 0, 'a single oven has a positive bake time');

  state.shopCoins = 99999;
  buyUpgrade(state, 'extra_oven'); // grants ovenSlots
  assert.equal(bakeDurationMs(state), Math.round(oneOven / 2), 'a second oven bakes twice as fast');

  state.ovenSlots = 0; // a bad value must never divide by zero
  assert.equal(bakeDurationMs(state), oneOven);
});

test('the shop can never soft-lock: a broke, empty shop still gets makeable orders', () => {
  const curriculum = createCurriculumState({ age: 11 }); // grade 8 — biggest quantities
  const state = createShopState('pizzeria');
  for (let i = 0; i < 60; i++) {
    state.stock = {};     // worst case: nothing on the shelves
    state.shopCoins = 0;  // and no coins to restock with
    const order = nextBusinessOrder(state, curriculum, { rng: new Rng(`lock-${i}`) });
    assert.ok(orderIsMakeable(state, order),
      `order ${i} (${order.recipeId} x${order.quantity}) is completable from empty + broke`);
    assert.equal(order.supplied, true, 'the supplier steps in when the child would be stuck');
  }
});

test('a stocked shop earns its own restocks — no free supply needed', () => {
  const curriculum = createCurriculumState({ age: 8 });
  const state = createShopState('pizzeria'); // starting stock, 0 coins
  const order = nextBusinessOrder(state, curriculum, { rng: new Rng('econ-1') });
  assert.equal(order.supplied, false, 'a freshly stocked shop is not handed free crates');
  assert.ok(orderIsMakeable(state, order));

  const before = state.shopCoins;
  const result = completeOrder(state, order, {});
  assert.ok(result.profitCents > 0, 'orders turn a profit');
  assert.ok(state.shopCoins > before, 'profit is banked as shop coins');
  assert.ok(state.shopCoins >= 100, 'one sale funds several restocks (cheapest ingredient ~25c)');
});

test('a restock forecast uses the actual shelf, including the batch waiting for prep', () => {
  const b = createShopState('bakery');
  b.activeOrder = { recipeId: 'flatbread', quantity: 2, tasks: [{}] };
  // Four flour and two milk for each batch. Six flour and four milk on hand.
  assert.deepEqual(stockPlan(b), { repeat: true, cost: 60 });
  b.stock = { flour: 2, milk: 2 };
  assert.deepEqual(stockPlan(b), { repeat: false, cost: 60 });
  b.activeOrder.tasks[0].stockConsumed = true;
  assert.deepEqual(stockPlan(b), { repeat: true, cost: 60 });
  b.shopCoins = 1200;
  const orders = ordersPerDay(b);
  assert(buyUpgrade(b, 'bright_sign').ok);
  assert(!buyUpgrade(b, 'bright_sign').ok);
  assert.equal(ordersPerDay(JSON.parse(JSON.stringify(b))), orders + 1);
  assert.equal(b.shopCoins, 0);
});

test('supplier gifts cost nothing, survive reload and never reimburse an unused paid pack', () => {
  for (const id of ['bakery', 'pizzeria']) {
    const shop = createShopState(id);
    const ingredient = id === 'bakery' ? 'flour' : 'dough';
    const cost = INGREDIENTS[ingredient].unitCostCents;
    shop.stock = {};
    shop.shopCoins = cost;
    shop.activeOrder = nextBusinessOrder(shop, { confirmedStage: 'grade_4' }, { rng: { pick: xs => xs[0] } });
    const b = JSON.parse(JSON.stringify(shop)), order = b.activeOrder;
    assert(order.supplied && order.giftCents > cost);
    assert.equal(order.costCents, 0);
    assert(!ensureOrderMakeable(b, order));
    assert(restockIngredient(b, ingredient, 1).ok);
    const prep = order.tasks[0];
    assert(applyPrepAction(b, order, prep, prep.expected).correct);
    assert.equal(order.prepaidCents, 0);
    assert.equal(b.stock[ingredient], 1);
    assert.equal(b.bought[ingredient], 1);
    const receipt = completeOrder(b, order);
    assert.equal(receipt.shopCoins, order.priceCents);
    assert.equal(b.day.profitCents, b.day.revenueCents);
    assert.equal(b.day.costCents, 0);
  }
});

test('non-order modes surface as a graded end-of-day review (grade 6 and up)', () => {
  const curriculum = createCurriculumState({ age: 11 }); // grade 8 -> all four review modes
  const state = createShopState('pizzeria');
  state.day = {
    ordersServed: 3, revenueCents: 1350, costCents: 420, profitCents: 930, wasteCents: 0,
    demand: { flatbread: 2, margherita: 1 },
  };
  const review = nextBusinessReview(state, curriculum, { rng: new Rng(7) });
  const modes = review.map((task) => task.mode);
  for (const m of ['unit_conversion_stock', 'price_compare', 'profit_margin', 'demand_chart']) {
    assert.ok(modes.includes(m), `review includes ${m} at grade 8`);
  }
  for (const task of review) {
    assert.equal(task.kind, 'review');
    assert.ok(task.options.length >= 2, `${task.mode} offers choices`);
    assert.ok(task.options.map(String).includes(String(task.answer)), `${task.mode} answer is on the board`);
    assert.equal(applyReviewAction(state, task, task.answer).correct, true, `${task.mode} grades correct`);
    const wrong = task.options.map(String).find((o) => o !== String(task.answer));
    assert.equal(applyReviewAction(state, task, wrong).correct, false, `${task.mode} grades wrong`);
  }
  assert.equal(review.find((t) => t.mode === 'profit_margin').answer, 1350 - 420);
  assert.equal(review.find((t) => t.mode === 'demand_chart').answer, 'flatbread');
  // the graded answers accrue toward coverage in the daily report
  assert.ok(dailyBusinessReport(state).modes.profit_margin.attempts > 0);
});

test('younger graders get no review modes, and summary modes need a played day', () => {
  const young = createCurriculumState({ age: 8 }); // grade 5 -> review modes are grade 6+
  assert.deepEqual(nextBusinessReview(createShopState('pizzeria'), young, { rng: new Rng(1) }), []);

  const g8 = createCurriculumState({ age: 11 });
  const modes = nextBusinessReview(createShopState('pizzeria'), g8, { rng: new Rng(1) }).map((t) => t.mode);
  assert.ok(modes.includes('unit_conversion_stock'), 'synthetic stock question always available');
  assert.ok(modes.includes('price_compare'), 'synthetic deal question always available');
  assert.ok(!modes.includes('profit_margin'), 'profit needs a played day');
  assert.ok(!modes.includes('demand_chart'), 'demand needs sales');
});

test('order generation filters recipes by the generated quantity stock', () => {
  const curriculum = createCurriculumState({ age: 8 });
  const state = createShopState('bakery'); // bakery sells flatbread + berry tart
  state.stock = {
    flour: 4,
    berries: 0,
    milk: 2,
  };
  const rng = {
    pick(items) {
      if (items.every((item) => typeof item === 'number')) return Math.max(...items);
      return items[0];
    },
  };

  const order = nextBusinessOrder(state, curriculum, { rng });
  const recipe = RECIPES[order.recipeId];

  assert.equal(order.quantity, 2);
  assert.equal(order.recipeId, 'flatbread');
  for (const [ingredientId, units] of Object.entries(recipe.ingredients)) {
    assert.ok(state.stock[ingredientId] >= units * order.quantity);
  }
});

test('prep actions consume stock only on correct completion', () => {
  const state = createShopState('pizzeria');
  const order = {
    id: 'o-test',
    recipeId: 'margherita',
    quantity: 1,
    priceCents: 450,
    costCents: 160,
    customerId: 'bunny',
    tasks: [{
      id: 'prep-halves',
      kind: 'prep',
      mode: 'portion_halves_quarters',
      objectiveId: 'nl_po.grade4.fair_sharing_intro',
      expected: { slices: 4, topping: 'cheese' },
    }],
  };
  const before = state.stock.dough;

  const wrong = applyPrepAction(state, order, order.tasks[0], { slices: 3, topping: 'cheese' });
  assert.equal(wrong.correct, false);
  assert.equal(state.stock.dough, before);

  const right = applyPrepAction(state, order, order.tasks[0], { slices: 4, topping: 'cheese' });
  assert.equal(right.correct, true);
  assert.equal(state.stock.dough, before - 1);
});

test('prep actions refuse correct completion when recipe stock is insufficient', () => {
  const state = createShopState('pizzeria');
  state.stock.dough = 1;
  state.stock.sauce = 1;
  state.stock.cheese = 1;
  const order = {
    id: 'o-understocked',
    recipeId: 'margherita',
    quantity: 2,
    priceCents: 900,
    costCents: 320,
    customerId: 'bunny',
    tasks: [{
      id: 'prep-understocked',
      kind: 'prep',
      mode: 'portion_halves_quarters',
      objectiveId: 'nl_po.grade4.fair_sharing_intro',
      expected: { slices: 4, topping: 'cheese' },
    }],
  };

  const result = applyPrepAction(state, order, order.tasks[0], { slices: 4, topping: 'cheese' });

  assert.equal(result.correct, false);
  assert.equal(result.reason, 'stock');
  assert.equal(state.stock.dough, 1);
  assert.equal(state.stock.sauce, 1);
  assert.equal(state.stock.cheese, 1);
});

test('payment action accepts exact payment and correct change', () => {
  const state = createShopState('pizzeria');
  const order = {
    id: 'o-pay',
    recipeId: 'flatbread',
    quantity: 1,
    priceCents: 375,
    costCents: 125,
    customerId: 'owl',
    tasks: [{
      id: 'pay-change',
      kind: 'payment',
      mode: 'decimal_money_change',
      objectiveId: 'nl_po.grade5.decimal_money_context',
      expected: { paidCents: 500, changeCents: 125 },
    }],
  };

  assert.equal(applyPaymentAction(state, order, order.tasks[0], { paidCents: 500, changeCents: 100 }).correct, false);
  assert.equal(applyPaymentAction(state, order, order.tasks[0], { paidCents: 500, changeCents: 125 }).correct, true);
});

test('completeOrder records profit, business progress, and no-loss retries', () => {
  const state = createShopState('pizzeria');
  const order = {
    id: 'o-done',
    recipeId: 'margherita',
    quantity: 1,
    priceCents: 450,
    costCents: 160,
    customerId: 'turtle',
    tasks: [
      { id: 'prep', kind: 'prep', mode: 'portion_halves_quarters', objectiveId: 'nl_po.grade4.fair_sharing_intro' },
      { id: 'pay', kind: 'payment', mode: 'money_make_amounts', objectiveId: 'nl_po.grade4.money_to_100' },
    ],
  };

  completeOrder(state, order, {
    attempts: [
      { taskId: 'prep', correct: false },
      { taskId: 'prep', correct: true },
      { taskId: 'pay', correct: true },
    ],
  });

  assert.equal(state.shopCoins, 290);
  assert.equal(state.day.ordersServed, 1);
  assert.equal(state.day.profitCents, 290);
  assert.equal(state.progress.portion_halves_quarters.correct, 1);
  assert.equal(state.progress.portion_halves_quarters.attempts, 2);
  assert.equal(state.progress.money_make_amounts.correct, 1);
});

test('completeOrder adds a fresh-serve tip as pure upside (revenue, profit, coins, history)', () => {
  const state = createShopState('pizzeria');
  const order = {
    id: 'o-tip', recipeId: 'margherita', quantity: 1,
    priceCents: 450, costCents: 160, customerId: 'turtle', tasks: [],
  };

  const result = completeOrder(state, order, { tipCents: 45 });

  // base profit is 290 (450 - 160); the tip is added on top, never subtracted
  assert.equal(result.tipCents, 45);
  assert.equal(result.profitCents, 335, 'tip is added to profit');
  assert.equal(state.shopCoins, 335, 'tip is banked as shop coins');
  assert.equal(state.day.revenueCents, 495, 'tip counts as revenue (450 + 45)');
  assert.equal(state.day.profitCents, 335);
  assert.equal(state.history.at(-1).tipCents, 45, 'the tip is recorded in history');
});

test('completeOrder without a tip earns the base profit only (a cooled/late serve)', () => {
  const state = createShopState('pizzeria');
  const order = {
    id: 'o-notip', recipeId: 'margherita', quantity: 1,
    priceCents: 450, costCents: 160, customerId: 'turtle', tasks: [],
  };

  const result = completeOrder(state, order, {}); // no tipCents -> defaults to 0

  assert.equal(result.tipCents, 0);
  assert.equal(result.profitCents, 290, 'no tip means base profit, never a penalty');
  assert.equal(state.day.revenueCents, 450, 'base price only, still a full sale');
});

test('aggregateBusinessReport gives a per-shop breakdown and merges coverage across shops', () => {
  const profile = {};
  const shops = ensureBusinessState(profile);
  // one served order in each shop, with different profits
  completeOrder(shops.bakery, {
    id: 'b1', recipeId: 'flatbread', quantity: 1, priceCents: 375, costCents: 125, customerId: 'owl', tasks: [],
  }, {});
  completeOrder(shops.pizzeria, {
    id: 'p1', recipeId: 'margherita', quantity: 1, priceCents: 450, costCents: 160, customerId: 'turtle', tasks: [],
  }, { tipCents: 45 });

  const report = aggregateBusinessReport(profile);
  assert.ok(report.shops.bakery && report.shops.pizzeria, 'per-shop breakdown is present');
  assert.equal(report.shops.bakery.ordersServed, 1);
  assert.equal(report.shops.pizzeria.ordersServed, 1);
  assert.equal(report.shops.bakery.profitCents, 250, 'bakery keeps its own profit');
  assert.equal(report.shops.pizzeria.profitCents, 335, 'pizzeria profit includes its tip');
  assert.equal(report.ordersServed, 2, 'totals still sum across shops');
  assert.equal(report.profitCents, 585);
});

test('completeOrder does not double-count attempts already recorded by actions', () => {
  const state = createShopState('pizzeria');
  const order = {
    id: 'o-action-recorded',
    recipeId: 'flatbread',
    quantity: 1,
    priceCents: 375,
    costCents: 125,
    customerId: 'owl',
    tasks: [{
      id: 'pay-action-recorded',
      kind: 'payment',
      mode: 'money_make_amounts',
      objectiveId: 'nl_po.grade4.money_to_100',
      expected: { amountCents: 375 },
    }],
  };

  const attempt = applyPaymentAction(state, order, order.tasks[0], { amountCents: 375 });
  completeOrder(state, order, { attempts: [attempt] });

  assert.equal(state.progress.money_make_amounts.attempts, 1);
  assert.equal(state.progress.money_make_amounts.correct, 1);
});

test('completeOrder records unevaluated completion attempts once', () => {
  const state = createShopState('pizzeria');
  const order = {
    id: 'o-unevaluated',
    recipeId: 'flatbread',
    quantity: 1,
    priceCents: 375,
    costCents: 125,
    customerId: 'owl',
    tasks: [{
      id: 'pay-unevaluated',
      kind: 'payment',
      mode: 'money_make_amounts',
      objectiveId: 'nl_po.grade4.money_to_100',
    }],
  };

  completeOrder(state, order, { attempts: [{ taskId: 'pay-unevaluated', correct: true }] });

  assert.equal(state.progress.money_make_amounts.attempts, 1);
  assert.equal(state.progress.money_make_amounts.correct, 1);
});

test('restock and upgrades spend only shop coins and never create debt', () => {
  const state = createShopState('pizzeria');
  assert.equal(restockIngredient(state, 'dough', 10).ok, false);
  assert.equal(state.shopCoins, 0);

  state.shopCoins = 1000;
  const restocked = restockIngredient(state, 'dough', 5);
  assert.equal(restocked.ok, true);
  assert.equal(state.stock.dough, createShopState('pizzeria').stock.dough + 5);

  const upgraded = buyUpgrade(state, 'extra_oven');
  assert.equal(upgraded.ok, true);
  assert.ok(state.upgrades.includes('extra_oven'));
  assert.ok(state.shopCoins >= 0);
});

test('restock buys the affordable shelf-room quantity before rejecting', () => {
  const state = createShopState('pizzeria');
  state.stockLimit = state.stock.dough + 1;
  state.shopCoins = INGREDIENTS.dough.unitCostCents;

  const restocked = restockIngredient(state, 'dough', 5);

  assert.equal(restocked.ok, true);
  assert.equal(restocked.bought, 1);
  assert.equal(restocked.costCents, INGREDIENTS.dough.unitCostCents);
  assert.equal(state.stock.dough, state.stockLimit);
  assert.equal(state.shopCoins, 0);
});

test('ensureShop heals partial day fields without losing existing counters', () => {
  const profile = {
    business: {
      bakery: {
        day: {
          ordersServed: 2,
        },
      },
    },
  };

  const business = ensureShop(profile, 'bakery');
  completeOrder(business, {
    id: 'o-heal',
    recipeId: 'flatbread',
    quantity: 1,
    priceCents: 375,
    costCents: 125,
    customerId: 'duckling',
    tasks: [],
  });

  assert.equal(business.day.ordersServed, 3);
  assert.equal(business.day.revenueCents, 375);
  assert.equal(business.day.costCents, 125);
  assert.equal(business.day.profitCents, 250);
  assert.deepEqual(business.day.demand, { flatbread: 1 });
});

test('dailyBusinessReport summarizes demand, profit, and modes', () => {
  const state = createShopState('pizzeria');
  state.day.ordersServed = 3;
  state.day.revenueCents = 1500;
  state.day.costCents = 600;
  state.day.profitCents = 900;
  state.day.demand = { margherita: 2, flatbread: 1 };
  state.progress.money_make_amounts = { attempts: 4, correct: 3 };
  state.progress.portion_halves_quarters = { attempts: 3, correct: 3 };

  const report = dailyBusinessReport(state);
  assert.equal(report.ordersServed, 3);
  assert.equal(report.profitCents, 900);
  assert.deepEqual(report.topRecipes, ['margherita', 'flatbread']);
  assert.deepEqual(Object.keys(report.modes).sort(), Object.keys(BUSINESS_MODES).sort());
  assert.equal(report.modes.money_make_amounts.coverage, 'partial');
  assert.equal(report.modes.portion_halves_quarters.coverage, 'covered');
  assert.equal(report.modes.decimal_money_change.coverage, 'playable');
});
