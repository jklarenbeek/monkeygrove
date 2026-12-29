// @vitest-environment happy-dom
// Real-DOM coverage of the business panels: render each one, click through it, and
// assert it shows only its own controls and submits the exact action the engine grades.
// This is the DOM layer the source-based business-wiring tests can't reach.
import { test, beforeEach } from 'vitest';
import assert from 'node:assert/strict';
import { setLang } from '../src/i18n.js';
import {
  showBusinessOrder, showBusinessPrep, showBusinessPayment, showBusinessStock, showBusinessUpgrades,
} from '../src/screens/business.js';
import { showBusinessDaySummary } from '../src/screens/business-summary.js';

const host = () => document.getElementById('screens');
const q = (sel) => host().querySelector(sel);
const qa = (sel) => [...host().querySelectorAll(sel)];

beforeEach(() => {
  document.body.innerHTML = '<div id="screens"></div>';
  setLang('en'); // pin money formatting to €x.yy
});

test('a tool can be affordable and still leave too little for the missing flour', () => {
  const business = {
    id: 'bakery', shopCoins: 700, stock: { flour: 0, milk: 1 }, stockLimit: 12, upgrades: [],
    activeOrder: { recipeId: 'flatbread', quantity: 1, tasks: [{}] },
  };
  showBusinessUpgrades({ business, onClose() {}, onBuy() {} });
  assert.match(q('.shop-plan').textContent, /Refill · €0\.60/);
  assert.match(q('.shop-short').textContent, /€0\.50 left · Too little for stock/);
  assert.equal(q('[data-upgrade=extra_oven]').disabled, false);
  assert.equal(q('[data-upgrade=bigger_pantry]').disabled, true);
  business.stock.flour = 4;
  business.stock.milk = 2;
  showBusinessUpgrades({ business, onClose() {}, onBuy() {} });
  assert.equal(q('.shop-short'), null);
  assert.match(q('.shop-plan').textContent, /Refill · €0\.00/);
});

test('the day report distinguishes cash from sales and waits for the profit answer', () => {
  const report = { ordersServed: 4, revenueCents: 1600, costCents: 600, profitCents: 1000 };
  const review = [{ mode: 'profit_margin', ...report, options: [350, 1000], answer: 1000 }];
  showBusinessDaySummary({ report, till: 350, review, onDone() {}, onReview: () => true });
  const reportText = () => q('.business-summary').textContent;
  assert.match(reportText(), /€16\.00.*€6\.00.*Profit \?.*Till €3\.50/);
  q('[data-review-value="1000"]').click();
  assert.match(reportText(), /Profit €10\.00/);
});

test('prep / portion: shows only slice + topping controls and submits {slices, topping}', () => {
  let submitted = null;
  showBusinessPrep({
    task: { mode: 'portion_halves_quarters', objectiveId: 'nl_po.grade4.fair_sharing_intro', expected: { slices: 4, topping: 'cheese' } },
    onSubmit: (a) => { submitted = a; return { correct: true }; },
    onClose: () => {},
  });
  assert.ok(q('[data-slices="4"]'), 'renders the correct slice choice');
  assert.ok(q('[data-topping="cheese"]'), 'renders the topping choice');
  assert.equal(q('[data-total]'), null, 'no repeated-addition control leaks in');
  assert.equal(q('[data-scale-ingredient]'), null, 'no scale control leaks in');

  q('[data-slices="4"]').click();
  q('[data-topping="cheese"]').click();
  q('#business-prep-done').click();
  assert.deepEqual(submitted, { slices: 4, topping: 'cheese' });
});

test('prep / repeated-addition: shows only the total choices and submits {total}', () => {
  let submitted = null;
  showBusinessPrep({
    task: { mode: 'repeated_addition_orders', objectiveId: 'nl_po.grade4.tables_2_5_10', expected: { trays: 2, perTray: 4 } },
    onSubmit: (a) => { submitted = a; return { correct: true }; },
    onClose: () => {},
  });
  assert.ok(q('[data-total="8"]'), 'renders the correct total (2×4)');
  assert.equal(q('[data-slices]'), null, 'no portion control leaks in');

  q('[data-total="8"]').click();
  q('#business-prep-done').click();
  assert.deepEqual(submitted, { total: 8 });
});

test('payment / make-amount: coins accumulate to the target and submit {amountCents}', () => {
  let submitted = null;
  showBusinessPayment({
    task: { mode: 'money_make_amounts', objectiveId: 'nl_po.grade4.money_to_100', expected: { amountCents: 450 } },
    onSubmit: (a) => { submitted = a; return { correct: true }; },
    onClose: () => {},
  });
  q('[data-money="200"]').click();
  q('[data-money="200"]').click();
  q('[data-money="50"]').click();
  assert.equal(q('#pay-total').textContent, '€4.50', 'running total reflects the coins tapped');

  q('#business-payment-done').click();
  assert.deepEqual(submitted, { amountCents: 450 });
});

test('payment / change: payment is given, child picks change, submits {paidCents, changeCents}', () => {
  let submitted = null;
  showBusinessPayment({
    task: { mode: 'decimal_money_change', objectiveId: 'nl_po.grade5.decimal_money_context', expected: { paidCents: 1000, changeCents: 475 } },
    onSubmit: (a) => { submitted = a; return { correct: true }; },
    onClose: () => {},
  });
  assert.ok(q('[data-change="475"]'), 'renders the correct change choice');
  assert.equal(q('[data-money]'), null, 'no make-amount coins leak in');

  q('[data-change="475"]').click();
  q('#business-payment-done').click();
  assert.deepEqual(submitted, { paidCents: 1000, changeCents: 475 });
});

test('a wrong answer keeps the panel open and reveals a hint', () => {
  showBusinessPayment({
    task: { mode: 'money_make_amounts', objectiveId: 'nl_po.grade4.money_to_100', expected: { amountCents: 450 } },
    onSubmit: () => ({ correct: false }), // engine says wrong
    onClose: () => {},
  });
  q('[data-money="200"]').click(); // only 200 — wrong
  q('#business-payment-done').click();

  const fb = q('#business-feedback');
  assert.equal(fb.hidden, false, 'feedback area is revealed');
  assert.ok(fb.textContent.trim().length, 'a hint message is shown');
  assert.ok(q('#business-payment-done'), 'the panel is still open for another try');
});

test('the hint button reveals a mode-specific hint on demand', () => {
  showBusinessPrep({
    task: { mode: 'fraction_of_quantity_recipe', objectiveId: 'nl_po.grade6.fraction_of_quantity', expected: { numerator: 1, denominator: 2, of: 8 } },
    onSubmit: () => ({ correct: true }),
    onClose: () => {},
  });
  assert.equal(q('#business-feedback').hidden, true, 'hint is hidden until asked');
  q('#business-hint').click();
  assert.equal(q('#business-feedback').hidden, false, 'tapping 💡 reveals the hint');
});

test('order panel shows the current bake status', () => {
  const order = { recipeId: 'flatbread', priceCents: 375, tasks: [{ kind: 'prep', mode: 'portion_halves_quarters', objectiveId: 'nl_po.grade4.fair_sharing_intro' }] };
  for (const status of ['raw', 'baking', 'ready']) {
    showBusinessOrder({
      order, customerName: 'Tuk', activeTask: order.tasks[0], bakeStatus: status,
      onPrep() {}, onPay() {}, onServe() {}, onExit() {},
    });
    assert.ok(q(`.business-bake-${status}`), `bake status line reflects '${status}'`);
  }
});

test('day-summary review: tapping an answer grades it and locks the question', () => {
  let graded = null;
  showBusinessDaySummary({
    report: { ordersServed: 3, profitCents: 930 },
    review: [{ mode: 'demand_chart', objectiveId: 'nl_po.grade8.advanced_data_reasoning', options: ['flatbread', 'margherita'], answer: 'flatbread' }],
    onReview: (task, value) => { graded = value; return value === task.answer; },
    onDone: () => {},
  });
  const card = q('[data-review-index="0"]');
  card.querySelector('[data-review-value="flatbread"]').click();
  assert.equal(graded, 'flatbread', 'the chosen value is graded');
  assert.ok(qa('[data-review-value]').every((b) => b.disabled), 'all choices lock after one tap');
});

test('the order card offers only the next step, leaves the shop in view and closes to the island', () => {
  const tasks = [{ kind: 'prep', mode: 'repeated_addition_orders' }, { kind: 'payment', mode: 'money_make_amounts' }];
  const steps = ['restock', 'prep', 'bake', 'pay', 'serve'];
  const open = () => steps.filter(id => !q('#business-' + id).hidden && !q('#business-' + id).disabled);
  const log = [];
  const on = name => () => log.push(name);
  const show = extra => showBusinessOrder({
    order: { recipeId: 'flatbread', quantity: 2, priceCents: 375, tasks }, customerName: 'A & <b>', activeTask: tasks[0],
    onPrep: task => log.push(task.mode), onPay: task => log.push(task.mode), onServe: on('serve'), onExit: on('exit'),
    onRefill: on('refill'), onStock: on('stock'), onWalk: on('walk'), onBake: on('bake'), ...extra,
  });
  show({ refill: 50 });
  assert.ok(q('.screen').classList.contains('business-screen'), 'the 3D shop stays visible behind the card');
  assert.equal(q('.chip').textContent, 'A & <b>');
  assert.equal(q('#business-close').getAttribute('aria-label'), 'Close', 'an icon has a name');
  assert.equal(q('h3').textContent.replaceAll('\u00a0', ' '), '2 × Flatbread · €3.75');
  assert.deepEqual(open(), ['restock']);
  q('#business-restock').click();
  show({});
  assert.deepEqual(open(), ['prep']);
  q('#business-prep').click();
  show({ activeTask: tasks[1] });
  assert.deepEqual(open(), ['bake']);
  q('#business-bake').click();
  show({ activeTask: tasks[1], bakeStatus: 'baking' });
  assert.deepEqual(open(), ['pay']);
  q('#business-pay').click();
  show({ activeTask: { kind: 'done' }, bakeStatus: 'baking' });
  assert.deepEqual(open(), []);
  show({ activeTask: { kind: 'done' }, bakeStatus: 'cooled' });
  assert.deepEqual(open(), ['serve']);
  for (const id of ['serve', 'stock', 'walk', 'close']) q('#business-' + id).click();
  assert.deepEqual(log, ['refill', 'repeated_addition_orders', 'bake', 'money_make_amounts', 'serve', 'stock', 'walk', 'exit']);
});

test('every task has its own choices and its own hint, and one tap picks one tile per group', () => {
  const modes = [
    [showBusinessPrep, 'recipe_measure_whole', { ingredient: 'milk', amount: 4, unit: 'cups' }, ['[data-ingredient="milk"]', '[data-amount="4"]'], { ingredient: 'milk', amount: 4, unit: 'cups' }],
    [showBusinessPrep, 'fraction_of_quantity_recipe', { numerator: 3, denominator: 4, of: 8 }, ['[data-amount="6"]'], { amount: 6 }],
    [showBusinessPrep, 'scale_recipe', { base: { flour: 2, milk: 1 }, factor: 3 }, ['[data-scale-ingredient="flour"][data-scale-amount="6"]', '[data-scale-ingredient="milk"][data-scale-amount="3"]'], { ingredients: { flour: 6, milk: 3 } }],
    [showBusinessPayment, 'percentage_discount', { percent: 10, originalCents: 500, finalCents: 450 }, ['[data-final="450"]'], { finalCents: 450 }],
  ];
  const hints = new Set();
  for (const [show, mode, expected, choices, answer] of modes) {
    let submitted = null;
    show({ task: { id: 'x', mode, expected }, onClose() {}, onSubmit: (a) => { submitted = a; return { correct: true }; } });
    for (const choice of choices) {
      const other = [...q(choice).parentElement.children].find(b => b !== q(choice));
      other.click();
      assert.ok(other.classList.contains('equipped'));
      q(choice).click();
      assert.ok(q(choice).classList.contains('equipped') && !other.classList.contains('equipped'));
    }
    assert.equal(qa('.equipped').length, choices.length);
    q('#business-hint').click();
    hints.add(q('#business-feedback').textContent);
    q(show === showBusinessPrep ? '#business-prep-done' : '#business-payment-done').click();
    assert.deepEqual(submitted, answer, mode);
  }
  assert.equal(hints.size, modes.length);
});

test('coins can be put back', () => {
  let submitted = null;
  showBusinessPayment({ task: { mode: 'money_make_amounts', expected: { amountCents: 50 } }, onClose() {}, onSubmit: (a) => { submitted = a; } });
  q('[data-money="200"]').click();
  q('#pay-reset').click();
  assert.equal(q('#pay-total').textContent, '€0.00');
  q('[data-money="50"]').click();
  q('#business-payment-done').click();
  assert.deepEqual(submitted, { amountCents: 50 });
});

test('the money of the day never gives the answer away', () => {
  const report = { ordersServed: 4, revenueCents: 1000, costCents: 300, profitCents: 700 };
  const review = [{ mode: 'profit_margin', revenueCents: 1000, costCents: 300, options: [700, 800, 600], answer: 700 }];
  showBusinessDaySummary({ report, till: 700, review, onDone() {}, onReview: () => false });
  assert.equal(q('.money-tray'), null);
  q('[data-review-value="800"]').click();
  assert.equal(q('.business-review .money-tray').getAttribute('aria-label'), '€7.00');
  showBusinessDaySummary({ report, till: 700, review: [], onDone() {} });
  assert.ok(q('.business-summary .money-tray'));
  showBusinessDaySummary({ report: { ...report, profitCents: -50 }, till: 0, review: [], onDone() {} });
  assert.equal(q('.money-tray'), null, 'a day without profit has nothing to count');
});

test('a coin on the tray goes back with one tap, and the customer lays the real amount down', () => {
  let submitted = null;
  showBusinessPayment({ task: { mode: 'money_make_amounts', expected: { amountCents: 250 } }, onClose() {}, onSubmit: (a) => { submitted = a; } });
  for (const coin of [50, 200, 100]) q(`[data-money="${coin}"]`).click();
  assert.deepEqual([...document.querySelectorAll('[data-back]')].map(b => b.dataset.back), ['200', '100', '50']);
  q('[data-back="100"]').click();
  assert.equal(q('#pay-total').textContent, '€2.50');
  assert.equal(q('[data-back="100"]'), null);
  q('#business-payment-done').click();
  assert.deepEqual(submitted, { amountCents: 250 }, 'the tray itself is no part of the answer');

  showBusinessPayment({ task: { mode: 'decimal_money_change', expected: { paidCents: 3500, changeCents: 475 } }, order: { customerId: 'owl' }, onClose() {}, onSubmit() {} });
  assert.equal(document.querySelectorAll('.money-tray svg.note').length, 3, 'twenty, ten and five');
  assert.equal(q('.money-tray').getAttribute('aria-label'), '€35.00');
  assert.ok(q('.pay-guest svg'));
});

test('stock and upgrades count on while the same buttons stay under the thumb', () => {
  const business = { id: 'bakery', shopCoins: 900, stockLimit: 5, stock: { flour: 1 }, upgrades: [] };
  showBusinessStock({ business, onClose() {}, onRestock: (id) => { business.stock[id] = (business.stock[id] || 0) + 1; business.shopCoins -= 50; } });
  const buy = q('[data-restock="flour"]'), row = buy.closest('.skill-row');
  buy.focus();
  buy.click();
  buy.click();
  assert.equal(row.querySelector('.curriculum-count').textContent, '3/5');
  assert.equal(q('.chip').textContent.slice(-5), '€8.00');
  assert.equal(q('[data-restock="flour"]'), buy);
  assert.equal(row.querySelectorAll('.pantry-shelf svg').length, 3, 'every packet stands on the shelf');
  assert.equal(row.querySelectorAll('.pantry-shelf .free').length, 2, 'and every free place is there to see');
  assert.equal(document.activeElement, buy);

  showBusinessUpgrades({ business, onClose() {}, onBuy: (id) => { business.upgrades.push(id); } });
  const all = qa('[data-upgrade]'), [first, second] = all;
  first.click();
  assert.equal(qa('[data-upgrade]').length, all.length - 1);
  assert.equal(qa('[data-upgrade]')[0], second);
});
