// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { setLang } from '../src/i18n.js';
import { showBusinessPrep } from '../src/screens/business.js';
import { BusinessController } from '../src/business/controller.js';
import { createShopState, nextBusinessReview, applyReviewAction } from '../src/business/engine.js';
import { showBusinessDaySummary } from '../src/screens/business-summary.js';

const q = sel => document.querySelector(sel);
const all = sel => [...document.querySelectorAll(sel)];
const done = () => q('#business-prep-done');
const order = { recipeId: 'margherita', quantity: 1 };
const share = { mode: 'portion_halves_quarters', expected: { slices: 4, topping: 'cheese' } };

beforeEach(() => {
  document.body.innerHTML = '<div id="screens"></div>';
  setLang('nl');
});
afterEach(() => vi.unstubAllGlobals());

test('cutting the pizza and selecting a number share one state, with a specific topping hint', () => {
  const submitted = [];
  showBusinessPrep({ order, task: share, onClose() {}, onSubmit(a) {
    submitted.push(a);
    return { correct: a.topping === 'cheese' && a.slices === 4 };
  } });
  assert(done().disabled);
  assert.match(q('.business-prompt').textContent, /4 vrienden/);
  const plate = q('button.pizza-board');
  const uncut = plate.innerHTML;
  plate.click();
  assert(q('[data-slices="2"][aria-pressed=true]'));
  assert.notEqual(plate.innerHTML, uncut);
  assert(done().disabled);
  plate.click();
  assert(q('[data-slices="4"][aria-pressed=true]'));
  q('[data-topping=tomato]').click();
  done().click();
  assert(done().disabled);
  assert.match(q('#business-feedback').textContent, /kaas/);
  q('[data-topping=cheese]').click();
  assert(q('#business-feedback').hidden);
  assert(!done().disabled);
  done().click();
  assert.deepEqual(submitted, [{ slices: 4, topping: 'tomato' }, { slices: 4, topping: 'cheese' }]);
});

test('Olli counts basil, measures sauce and shades the selected share in both languages', () => {
  const position = new Set();
  for (const lang of ['nl','en']) {
    setLang(lang);
    const show = (mode, expected, id) => showBusinessPrep({ order, task: { mode, expected, id }, onClose() {} });
    for (let id = 0; id < 24; id++) {
      show('repeated_addition_orders', { trays: 4, perTray: 3 }, String(id));
      assert.match(q('.business-prompt').textContent, /basil/);
      q('#business-hint').click();
      assert.match(q('#business-feedback').textContent.replaceAll('\u00a0', ' '), /3 \+ 3 \+ 3 \+ 3/);
      const opts = all('[data-total]').map(b => Number(b.dataset.total));
      assert.equal(opts.filter(n => n === 12).length, 1);
      position.add(opts.indexOf(12));
    }
    show('recipe_measure_whole', { ingredient: 'sauce', amount: 4, unit: 'spoons' });
    assert(q('[data-ingredient=sauce]'));
    assert(!q('[data-ingredient=flour]'));
    q('#business-hint').click();
    assert.match(q('#business-feedback').textContent, /saus|sauce/);
    assert.equal(all('.pizza-board svg').length, 2);
    show('fraction_of_quantity_recipe', { of: 24, numerator: 3, denominator: 4 });
    assert.equal(all('.pizza-board svg').length, 3);
    q('[data-amount="18"]').click();
    assert.equal(all('.pizza-board path[opacity]').length, 6);
    assert(!done().disabled);
  }
  assert(position.size >= 4);
});

test('reading an order only uses a matching on-device voice and stops on exit', () => {
  const voices = [{ lang: 'nl-NL', localService: false }, { lang: 'en-US', localService: true }];
  const speak = vi.fn(), cancel = vi.fn();
  vi.stubGlobal('speechSynthesis', { getVoices: () => voices, speak, cancel });
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(text) { this.text = text; } });
  const render = () => showBusinessPrep({ task: share, order, onClose() {} });
  render();
  assert(q('.pizza-read').hidden);
  voices.push({ lang: 'nl-NL', localService: true });
  render();
  assert(!q('.pizza-read').hidden);
  q('.pizza-read').click();
  assert.equal(speak.mock.calls[0][0].voice, voices[2]);
  assert.match(speak.mock.calls[0][0].text, /vrienden/);
  q('#scr-back').click();
  assert.equal(cancel.mock.calls.length, 1);
});

test('a saved flour exercise becomes a sauce order without consuming stock or losing progress', () => {
  const shop = createShopState('pizzeria');
  const prep = { mode: 'recipe_measure_whole', kind: 'prep', expected: { ingredient: 'flour', amount: 4, unit: 'cups' } };
  shop.activeOrder = { id: 'existing', recipeId: 'tomato_pizza', quantity: 2, tasks: [prep] };
  const stock = { ...shop.stock };
  const controller = new BusinessController({ profile: { business: { pizzeria: shop } } }, 'pizzeria', true);
  controller.announceBusinessOrder = () => {};
  controller.resumeBusinessOrder(shop);
  assert.equal(shop.activeOrder.id, 'existing');
  assert.deepEqual(prep.expected, { ingredient: 'sauce', amount: 4, unit: 'spoons' });
  assert.deepEqual(shop.stock, stock);
  assert.deepEqual(shop.progress, {});
});

test('the shift review uses this kitchen, shows actual sales and recognises a tie', () => {
  const shop = createShopState('pizzeria');
  shop.day.ordersServed = 4;
  shop.day.demand = { margherita: 3, tomato_pizza: 3 };
  const review = nextBusinessReview(shop, { confirmedStage: 'grade_8' });
  assert.equal(review.length, 4);
  const demand = review.find(t => t.mode === 'demand_chart');
  assert.equal(demand.answer, 'tie');
  assert.deepEqual(new Set(demand.options), new Set(['margherita', 'tomato_pizza', 'party_pizza', 'tie']));
  showBusinessDaySummary({
    report: shop.day, review, onDone() {},
    onReview: (task, value) => applyReviewAction(shop, task, value).correct,
  });
  assert.match(q('.business-review .business-prompt').textContent, /deeg/);
  const next = q('#business-next');
  for (const [i, task] of review.entries()) {
    const visible = all('.business-review').filter(c => !c.hidden);
    assert.equal(visible.length, 1);
    const card = visible[0];
    assert.equal(card.dataset.reviewIndex, String(i));
    if (task === demand) assert.match(card.textContent.replaceAll('\u00a0', ' '), /3 × Tomatenpizza/);
    const choice = card.querySelector(`[data-review-value="${task.answer}"]`);
    assert(next.hidden);
    choice.click();
    assert(choice.classList.contains('correct'));
    assert.equal(shop.progress[task.mode].correct, 1);
    assert.equal(next.hidden, i === review.length - 1);
    if (!next.hidden) next.click();
  }
});
