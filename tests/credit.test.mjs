// @vitest-environment happy-dom
import { beforeEach, afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { createProfile, persistNow } from '../src/state.js';
import { closeScreen } from '../src/screens/core.js';
import { estate } from '../src/atlas/estate.js';
import { contract, offers, trailerPlan, finishTrailer, canCompare } from '../src/atlas/credit.js';
import { gardenPrize } from '../src/atlas/grove.js';

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '<div id="hud"></div><div id="screens"></div>';
});
afterEach(() => { closeScreen(); localStorage.clear(); });

test('whole-coin schedules amortise exactly, including the smaller final payment', () => {
  assert.deepEqual(offers.short.payments, [7,7]);
  assert.deepEqual(offers.long.payments, [4,4,4,3]);
  assert.equal(offers.short.cost, 20);
  assert.equal(offers.long.cost, 21);
  for (let price = 2; price <= 50; price++) for (let months = 1; months <= price; months++) {
    const o = contract(price, 1, 1, months);
    assert.equal(o.borrowed + o.deposit, price);
    assert.equal(o.total, o.borrowed + o.interest);
    assert.equal(o.cost, o.deposit + o.total);
    assert.equal(o.payments.length, months);
    assert(o.payments.every(n => Number.isSafeInteger(n) && n > 0));
    assert(Math.max(...o.payments) - Math.min(...o.payments) <= 1);
    assert.equal(o.payments.reduce((debt, payment) => debt - payment, o.total), 0);
  }
  for (const bad of [[10,-1,1,1],[10,10,1,1],[10,1,0,0],[10,1,.5,2],[10,1,0,10],
    [Infinity,1,0,2],[Number.MAX_SAFE_INTEGER,1,1,2],[100,1,2,1000]]) assert(!contract(...bad));
});

test('cash, goods, payments and obligations reconcile through each of the eight delivery stories', () => {
  const expected = { cash: [40,-8], save: [36,16], short: [38,-3], long: [37,21] };
  for (const [route, totals] of Object.entries(expected)) for (const storm of [false,true]) {
    const plan = trailerPlan(route, storm);
    let cash = 18 - plan.upfront, debt = plan.terms?.total ?? 0;
    let owned = route !== 'save', cost = plan.upfront;
    for (const r of plan.rows) {
      assert.equal(r.opening, cash);
      assert.equal(r.extra, owned && !r.repair ? 2 : 0);
      cash += r.earnings + r.extra - r.food;
      assert.equal(r.available, cash);
      if (cash >= r.repair) cash -= r.repair;
      assert.equal(r.paid, r.missing ? 0 : r.due);
      cash -= r.paid + r.purchase;
      debt -= r.paid;
      cost += r.paid + r.purchase;
      owned ||= !!r.purchase;
      assert.equal(r.owned, owned);
      assert.equal(r.remaining, debt);
      assert.equal(r.cash, cash);
      assert(cash >= 0 && debt >= 0);
    }
    const end = plan.rows.at(-1);
    assert.equal(end.missing ? -end.missing : end.cash, totals[Number(storm)]);
    if (end.missing) {
      assert.equal(end.month, 1);
      assert.equal(debt, plan.terms?.total ?? 0);
    } else {
      assert.equal(end.month, 5);
      assert(owned && !debt);
      assert.equal(cost, plan.terms?.cost ?? plan.price);
    }
    if (route === 'save') assert.equal(plan.rows.find(r => r.purchase).month, storm ? 5 : 2);
  }
});

const older = { groep: 8 };
test('only an affordable finished route and both answers award the first prize', () => {
  const p = { bananas: 2, flags: { bike: { helped: false } }, curriculum: older };
  const game = { step: 'afford', route: 'save', storm: true, reason: 'longer', index: 4, helped: false };
  const reward = vi.fn(gardenPrize);
  for (const patch of [{ reason:'higher' },{ index:1 },{ step:'menu' },{ route:'invalid' },{ route:'short',index:0 }]) {
    assert(!finishTrailer(p, { ...game, ...patch }, 4, reward));
  }
  assert(!finishTrailer(p, game, 7, reward));
  assert.equal(reward.mock.calls.length, 0);
  const before = structuredClone(p);
  assert(!finishTrailer(p, game, 4, () => { gardenPrize(p, 2); throw Error('full'); }));
  assert.deepEqual(p, before);
  assert(finishTrailer(p, game, 4, reward));
  assert(!finishTrailer(p, game, 4, reward));
  assert(finishTrailer(p, { ...game, step:'afford', route:'long' }, 4, reward));
  assert.equal(reward.mock.calls.length, 1);
  assert.equal(p.flags.trailer.route, 'save');
  assert.equal(p.flags.bike.helped, false);
  assert.equal(p.bananas, 4);
});

const tap = (...ids) => ids.forEach(id => document.getElementById(id).click());
test('younger explorers keep the bike, and an older sibling cannot claim another explorer’s result', () => {
  const profile = createProfile('Explorer', { lang: 'en' }), cash = profile.bananas;
  const g = { profile, refreshHudCounts: vi.fn() };
  profile.curriculum.groep = 4;
  estate(g, 'home', closeScreen);
  assert(!document.getElementById('trailer'));
  assert(document.getElementById('bike'));
  profile.curriculum.groep = 8;
  assert(canCompare(profile));
  assert(persistNow());
  estate(g, 'home', closeScreen);
  tap('trailer','loan-short','loan-regular','answer-13');
  for (let i = 0; i < 4; i++) tap('loan-next');
  tap('loan-compare','loan-longer');
  const sibling = createProfile('Second'), other = sibling.bananas;
  tap('loan-pay-4');
  assert(!profile.flags.trailer && !sibling.flags.trailer);
  assert.equal(profile.bananas, cash);
  assert.equal(sibling.bananas, other);
  assert(!document.querySelector('.at-card'));
});
