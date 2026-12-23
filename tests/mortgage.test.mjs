// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { createProfile } from '../src/state.js';
import { closeScreen } from '../src/screens/core.js';
import { estate } from '../src/atlas/estate.js';
import { canBuyHome, cottage, homePlan, finishHome } from '../src/atlas/credit.js';
import { gardenPrize } from '../src/atlas/grove.js';

beforeEach(() => {
  document.body.innerHTML = '<div id="hud"></div><div id="screens"></div>';
});
afterEach(() => { closeScreen(); localStorage.clear(); });

test('all four plans reconcile cash, value, debt and interest, including the first missed payment', () => {
  assert.deepEqual(cottage.payments, [5,5,5,5]);
  assert.equal(cottage.total, 20);
  assert.equal(cottage.cost, 28);
  assert.equal(homePlan(false, null), undefined);
  for (const borrow of [true,false]) for (const slow of [true,false]) {
    const rows = homePlan(borrow, slow);
    let cash = borrow ? 0 : 8, debt = borrow ? 16 : 0, interest = 0, cost = borrow ? 8 : 0;
    for (const r of rows) {
      assert.equal(r.opening, cash);
      cash += r.income - r.food - r.paid - r.purchase;
      cost += r.paid + r.purchase;
      interest += r.fee;
      debt -= r.paid - r.fee;
      assert(cash >= 0);
      assert.equal(r.cash, cash);
      assert.equal(r.debt, debt);
      assert.equal(r.equity + r.debt, r.owned ? 24 : 0);
    }
    const last = rows.at(-1);
    if (borrow && slow) {
      assert.equal(rows.length, 1);
      assert.equal(last.missing, 3);
      assert.equal(last.due, 5);
      assert.equal(last.paid, 0);
      assert.equal(last.cash, 2);
      assert.equal(last.equity, 8);
      assert.equal(last.debt, 16);
    } else {
      assert.equal(last.month, 4);
      assert.equal(last.cash, borrow || slow ? 4 : 8);
      assert.equal(last.equity, 24);
      assert.equal(debt, 0);
      assert.equal(interest, borrow ? 4 : 0);
      assert.equal(cost, borrow ? 28 : 24);
      if (borrow) assert.deepEqual(rows.map(r => r.equity), [12,16,20,24]);
      else assert.equal(rows.find(r => r.purchase).month, slow ? 4 : 3);
    }
  }
});

const credit = { route: 'save', storm: true, helped: true };
test('require an older learner and a valid trailer finish, even if the player needed help', () => {
  const p = { curriculum: { groep: 7 }, flags: {} };
  for (const trailer of [undefined, true, {}, { ...credit, route: 'short' }, { ...credit, helped: 1 }]) {
    p.flags.trailer = trailer;
    assert(!canBuyHome(p));
  }
  p.flags.trailer = credit;
  assert(canBuyHome(p));
  p.curriculum.groep = 5;
  assert(!canBuyHome(p));
});

test('both explanations and an affordable finish are required, and reward failure is reversible', () => {
  const p = { bananas: 10, curriculum: { groep: 6 }, flags: { trailer: credit } };
  const game = { step: 'risk', borrow: true, slow: false, helped: false, index: 3, equity: 16 };
  const award = vi.fn(gardenPrize);
  for (const patch of [{ step:'month' },{ equity:18 },{ index:1 },{ slow:true,index:0 },{ slow:null }]) {
    assert(!finishHome(p, { ...game, ...patch }, 'save', award));
  }
  assert(!finishHome(p, game, 'borrow', award));
  assert.equal(award.mock.calls.length, 0);
  const old = structuredClone(p);
  assert(!finishHome(p, game, 'save', () => { gardenPrize(p, 2); throw Error('full'); }));
  assert.deepEqual(p, old);
  assert(finishHome(p, game, 'save', award));
  assert(!finishHome(p, game, 'save', award));
  assert(finishHome(p, { ...game, step:'risk', borrow:false, slow:true }, 'save', award));
  assert.equal(p.flags.mortgage.borrow, true);
  assert.equal(p.bananas, 12);
  assert.equal(award.mock.calls.length, 1);
});

test('a change of explorer before the final choice closes the story without paying either sibling', () => {
  const p = createProfile('Explorer'), before = p.bananas;
  p.curriculum.groep = 8;
  p.flags.trailer = credit;
  estate({ profile:p, refreshHudCounts:vi.fn() }, 'home', closeScreen);
  for (const id of ['mortgage','home-regular','home-borrow','home-next','home-next','home-next','home-compare','answer-16']) {
    document.getElementById(id).click();
  }
  const sibling = createProfile('Second'), other = sibling.bananas;
  document.getElementById('home-save').click();
  assert(!p.flags.mortgage && !sibling.flags.mortgage);
  assert.equal(p.bananas, before);
  assert.equal(sibling.bananas, other);
  assert(!document.querySelector('.at-card'));
});
