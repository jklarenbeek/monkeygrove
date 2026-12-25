// @vitest-environment happy-dom
import { beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { setLang } from '../src/i18n.js';
import { showBusinessPrep } from '../src/screens/business.js';
import { applyPrepAction, completeOrder, createShopState, ensureShop, nextBusinessOrder, refillOrder } from '../src/business/engine.js';
import { regionalPacks } from '../src/curriculum/regional.js';
import { Rng } from '../src/rng.js';

const q = sel => document.querySelector(sel);
const done = () => q('#business-prep-done');
beforeEach(() => { document.body.innerHTML = '<div id="screens"></div>'; setLang('en'); });

// Find an order that is made by hand, together with the shop that sells it.
function find(shopId, mode, grade, seed = 0) {
  const shop = createShopState(shopId);
  shop.history.push({ prep: 'other', recipeId: 'other', priceCents: 1 });
  for (let i = seed; i < seed + 300; i++) {
    const order = nextBusinessOrder(shop, { confirmedStage: 'grade_' + grade }, { rng: new Rng('hand' + i), shopId });
    if (order.tasks[0].mode === mode) { shop.activeOrder = order; refillOrder(shop, order); return { shop, order, task: order.tasks[0] }; }
  }
  assert.fail(`no ${mode} in grade ${grade}`);
}

test('a child tops the pizza slice by slice, gets a hint and can change a slice', () => {
  const { shop, order, task } = find('pizzeria', 'topping_fractions', 6);
  const { slices, parts } = task.expected, seen = [];
  showBusinessPrep({ order, task, onClose() {}, onSubmit(answer) {
    seen.push(structuredClone(answer));
    return { correct: applyPrepAction(shop, order, task, answer).correct };
  } });
  assert.equal(document.querySelectorAll('[data-piece]').length, slices);
  assert(done().disabled, 'an unfinished pizza is not served');
  q('[data-brush=cheese]').click();
  for (let i = 0; i < slices; i++) q(`[data-piece="${i}"]`).click();
  assert(!done().disabled);
  assert.match(q('[data-piece="0"]').getAttribute('aria-label'), /Slice 1: Cheese/);
  const before = { ...shop.stock };
  done().click();
  assert.match(q('#business-feedback').textContent, /equal groups/);
  assert.deepEqual(shop.stock, before, 'a miss costs nothing');
  let i = 0;
  for (const food of ['tomato', 'mushroom']) {
    q(`[data-brush=${food}]`).click();
    for (let n = 0; n < parts[food]; n++) q(`[data-piece="${i++}"]`).click();
  }
  assert(q('#business-feedback').hidden, 'a change clears the hint');
  done().click();
  assert.equal(seen.length, 2);
  assert.equal(task.stockConsumed, true);
  assert.equal(shop.stock.mushroom, before.mushroom - order.quantity);
});

test('every equal arrangement on the baking tray is right, one long row is not', () => {
  const { shop, order, task } = find('bakery', 'tray_array', 4);
  task.expected.total = 12;
  const ok = (rows, inRow) => applyPrepAction(shop, order, { ...task, stockConsumed: true }, { rows, inRow }).correct;
  for (const [a, b] of [[2, 6], [6, 2], [3, 4], [4, 3]]) assert(ok(a, b), `${a} × ${b}`);
  for (const [a, b] of [[1, 12], [12, 1], [3, 3], [2, 5], [2.4, 5]]) assert(!ok(a, b), `${a} × ${b}`);
  assert(!ok(undefined, 12));
  showBusinessPrep({ order, task, onClose() {}, onSubmit: answer => applyPrepAction(shop, order, task, answer) });
  assert.match(q('.business-prompt').textContent, /12 rolls/);
  for (let i = 0; i < 2; i++) q('#hand-inRow-more').click();
  assert.equal(q('[data-count=inRow]').textContent, '4');
  done().click();
  assert(!q('#business-feedback').hidden);
  assert(!/12|3/.test(q('#business-feedback').textContent), 'the hint does not give the answer');
  q('#hand-rows-more').click();
  done().click();
  assert.equal(task.stockConsumed, true);
});

test('hand-made orders fit the school year, keep changing and never come twice in a row', () => {
  for (let grade = 4; grade <= 8; grade++) for (const [shopId, mode] of [['pizzeria', 'topping_fractions'], ['bakery', 'tray_array']]) {
    const shop = createShopState(shopId), rng = new Rng(shopId + grade);
    let count = 0, last;
    for (let i = 0; i < 90; i++) {
      const order = nextBusinessOrder(shop, { confirmedStage: 'grade_' + grade }, { rng }), { mode: now, expected: e } = order.tasks[0];
      shop.activeOrder = order;
      refillOrder(shop, order);
      if (now === mode) {
        count++;
        assert.notEqual(shop.history.at(-1)?.prep, mode);
        const key = JSON.stringify(e);
        assert.notEqual(key, last);
        last = key;
        if (e.parts) {
          assert.equal(e.slices, grade >= 6 ? 8 : 4);
          if (e.percent) assert(grade >= 7 && Object.values(e.parts).every(n => Number.isInteger(100 * n / e.slices)));
        } else {
          assert(Array.from({ length: 9 }, (_, n) => n + 2).some(n => e.total % n === 0 && e.total / n >= 2 && e.total / n <= 10), String(e.total));
          assert(e.total <= (grade >= 7 ? 48 : grade >= 5 ? 24 : 12));
        }
      }
      completeOrder(shop, order);
    }
    assert(count > 8, `${mode} in grade ${grade}: ${count}`);
  }
});

test('every school route offers both, and an old shop gets mushrooms on its shelf', () => {
  for (const pack of Object.values(regionalPacks)) for (const mode of ['topping_fractions', 'tray_array']) {
    assert(pack.objectives.some(o => o.businessModes?.includes(mode)), `${pack.id} ${mode}`);
  }
  const p = { business: { pizzeria: { ...createShopState('pizzeria'), stock: { dough: 1, sauce: 2, cheese: 0, tomato: 3 } } } };
  assert.deepEqual(ensureShop(p, 'pizzeria').stock, { dough: 1, sauce: 2, cheese: 0, tomato: 3, mushroom: 4 });
});
