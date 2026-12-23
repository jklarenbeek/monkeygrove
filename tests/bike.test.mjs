// @vitest-environment happy-dom
import { beforeEach, afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { createProfile, persistNow } from '../src/state.js';
import { closeScreen } from '../src/screens/core.js';
import { estate } from '../src/atlas/estate.js';
import { deliveryPlan, finishRide } from '../src/atlas/deliveries.js';
import { gardenPrize } from '../src/atlas/grove.js';

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '<div id="hud"></div><div id="screens"></div>';
});
afterEach(() => { closeScreen(); localStorage.clear(); });

test('all eight budgets separate spendable coins, reserves and the owned bike', () => {
  for (const wait of [false,true]) for (const storm of [false,true]) for (const quiet of [false,true]) {
    const b = deliveryPlan(wait, storm, quiet);
    assert.equal(b.first, 14);
    assert.equal(b.reserve, wait ? 4 : 0);
    assert.equal(b.available + b.reserve, 14);
    assert.equal(b.cash, wait ? 8 : 2);
    assert.equal(b.months, wait ? 2 : 1);
    assert.equal(b.short, storm && !wait ? 2 : 0);
    assert.equal(b.result, quiet ? -2 : 4);
    if (b.short) {
      assert.equal(b.left, null);
      continue;
    }
    assert.equal(b.left + b.price + b.repair + b.food * b.months + b.upkeep,
      b.saved + b.income * b.months + b.orders * 2);
    assert(b.left >= 0);
  }
});

test('failed plans and malformed or incorrect results cannot pay a prize', () => {
  const p = { bananas: 2 }, pay = vi.fn();
  const game = { step: 'work', wait: false, storm: true, quiet: true, helped: false };
  assert(!finishRide(p, game, null, pay));
  assert(!finishRide(p, { ...game, wait: 1 }, 2, pay));
  assert(!finishRide(p, { ...game, wait: true }, 4, pay));
  assert(!finishRide(p, { ...game, wait: true, step: 'start' }, 2, pay));
  assert.deepEqual(p, { bananas: 2 });
  assert.equal(pay.mock.calls.length, 0);
});

test('zero is a possible final balance and a retry or replay cannot mint bananas', () => {
  const game = { step: 'work', wait: false, storm: false, quiet: true, helped: false };
  const p = { bananas: 11, flags: { picnicLock: 'solo' } };
  const before = structuredClone(p);
  assert(!finishRide(p, game, 0, () => { gardenPrize(p, 2); throw Error('full'); }));
  assert.deepEqual(p, before);
  const pay = vi.fn(gardenPrize);
  assert(finishRide(p, game, 0, pay));
  assert(!finishRide(p, game, 0, pay));
  const again = JSON.parse(JSON.stringify(p));
  assert(finishRide(again, { ...game, step: 'work', quiet: false }, 6, pay));
  assert.deepEqual(again, p);
  assert.equal(pay.mock.calls.length, 1);
  assert.equal(p.bananas, 13);
  assert.equal(p.groveLand.water, 1);
  assert.equal(p.flags.picnicLock, 'solo');
});

const tap = (...ids) => ids.forEach(id => document.getElementById(id).click());
function ride() {
  const profile = createProfile('Explorer', { lang: 'en' });
  const g = { profile, refreshHudCounts: vi.fn() };
  estate(g, 'home', closeScreen);
  tap('bike','answer-14','bike-wait','answer-10','bike-now','bike-storm','bike-busy');
  return g;
}

test('a sibling changing profiles on the last delivery cancels the lesson', () => {
  const g = ride(), first = g.profile, cash = first.bananas;
  const second = createProfile('Sibling'), other = second.bananas;
  tap('answer-8');
  assert.equal(first.bananas, cash);
  assert.equal(second.bananas, other);
  assert(!first.flags.bike && !second.flags.bike);
  assert.equal(g.refreshHudCounts.mock.calls.length, 0);
  assert(!document.querySelector('.at-card'));
});

test('a stale tab closes before awarding and cannot overwrite the newer save', () => {
  const g = ride(), p = g.profile;
  p.groveLand = { plots: { home: { crop: 3, watered: true } } };
  assert(persistNow());
  const before = { ...p }, key = 'monkeygrove.save', newer = localStorage.getItem(key) + ' ';
  localStorage.setItem(key, newer);
  tap('answer-8');
  assert.equal(p.flags, before.flags);
  assert.equal(p.groveLand, before.groveLand);
  assert.equal(p.bananas, before.bananas);
  assert.equal(localStorage.getItem(key), newer);
  assert.equal(g.refreshHudCounts.mock.calls.length, 0);
  assert(!document.querySelector('.at-card'));
});
