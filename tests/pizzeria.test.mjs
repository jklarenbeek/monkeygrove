import { test } from 'vitest';
import assert from 'node:assert/strict';
import { en, nl } from '../src/i18n/tables.js';
import { packMessages } from '../scripts/pack-messages.mjs';
import { SCENES } from '../src/scenes/registry.js';
import { Rng } from '../src/rng.js';
import { createShopState, nextBusinessOrder, completeOrder, refillOrder, applyPrepAction } from '../src/business/engine.js';
import { RECIPES } from '../src/business/data.js';

// Build every language pack with production Zopfli before checking the decoded text.
test('the offline message table restores every English and Dutch line', { timeout: 12_000 }, async () => {
  const packed = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(await packMessages()));
  assert.deepEqual(packed.en, en);
  assert.deepEqual(packed.nl, nl);
});

test('both shops welcome village visitors without granting island buildings', () => {
  const profile = { island: { built: [] } };
  const allowed = (mode, buildId, fromVillage) => SCENES.business.canEnter({ profile, mode }, { buildId, fromVillage });
  for (const id of ['pizzeria', 'bakery']) {
    assert.equal(allowed('villages', id, true), true);
    assert.equal(allowed('villages', id, false), false);
    assert.equal(allowed('hub', id, true), false);
    assert.deepEqual(profile.island.built, []);
  }
  assert.equal(allowed('villages', 'stage', true), false);
  assert.equal(SCENES.business.canEnter({ profile: null, mode: 'villages' }, { buildId: 'pizzeria', fromVillage: true }), false);
  profile.island.built.push('pizzeria');
  assert.equal(allowed('hub', 'pizzeria'), true);
});

test('Olli varies the sharing problem and teaches with pizza ingredients across the curriculum', () => {
  const shares = new Set(), modes = new Set();
  for (let grade = 3; grade <= 8; grade++) {
    const rng = new Rng('pizza' + grade);
    const shop = createShopState('pizzeria');
    const previous = {};
    for (let i = 0; i < 80; i++) {
      const o = nextBusinessOrder(shop, { confirmedStage: 'grade_' + grade }, { rng });
      const { mode, expected: e } = o.tasks[0];
      if (!i) assert.equal(mode, 'portion_halves_quarters');
      if (grade >= 4) assert.notEqual(mode, shop.history.at(-1)?.prep);
      assert.equal(RECIPES[o.recipeId].kind, 'pizza');
      assert.notEqual(o.customerId, 'owl');
      modes.add(mode);
      if (e.parts) {
        const { tomato, mushroom, cheese } = e.parts;
        assert.equal(tomato + mushroom + cheese, e.slices);
        assert(e.slices === (grade >= 6 ? 8 : 4) && (tomato || mushroom));
        assert.equal(o.recipeId, 'party_pizza');
      } else if (e.slices) {
        assert.ok([2,4].includes(e.slices));
        assert.notEqual(e.slices, previous[mode]);
        previous[mode] = e.slices;
        assert(RECIPES[o.recipeId].ingredients[e.topping]);
      } else if (e.perTray) {
        assert.notEqual(e.perTray, previous[mode]);
        previous[mode] = e.perTray;
      } else if (e.ingredient) {
        assert.deepEqual(e, { ingredient: 'sauce', amount: o.quantity * 2, unit: 'spoons' });
      } else if (e.of) {
        assert.equal(e.of, 8 * o.quantity);
        shares.add(e.numerator / e.denominator);
        assert(Number.isInteger(e.of * e.numerator / e.denominator));
      } else {
        assert(e.factor > 1);
        assert.equal(e.factor, o.quantity);
        assert.deepEqual(Object.keys(e.base), Object.keys(RECIPES[o.recipeId].ingredients));
      }
      shop.activeOrder = o;
      refillOrder(shop, o);
      const action = e.parts ? { layout: Object.entries(e.parts).flatMap(([food, n]) => Array(n).fill(food)) } : e.slices || e.ingredient ? e : e.perTray ? { total: e.trays * e.perTray }
        : e.of ? { amount: e.of * e.numerator / e.denominator }
        : { ingredients: Object.fromEntries(Object.entries(e.base).map(([id,n]) => [id, n * e.factor])) };
      const before = { ...shop.stock };
      assert(applyPrepAction(shop, o, o.tasks[0], action).correct);
      for (const [id,n] of Object.entries(RECIPES[o.recipeId].ingredients)) {
        assert.equal(before[id] - shop.stock[id], n * o.quantity);
      }
      completeOrder(shop, o);
    }
  }
  assert.equal(modes.size, 6);
  assert.deepEqual(shares, new Set([.25,.5,.75]));
});
