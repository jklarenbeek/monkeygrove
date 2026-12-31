// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { build } from '../src/sea/build.js';
import { quote, served, view } from '../src/sea/deals.js';
import { cells, put } from '../src/sea/isle.js';
import { openMarket } from '../src/sea/market.js';
import { orders } from '../src/sea/orders.js';
import { readSea, saveIsle } from '../src/sea/save.js';
import { closeScreen } from '../src/screens/core.js';
import { createProfile, persistNow, selectProfile, settings } from '../src/state.js';

const click = id => document.getElementById(id).click();
const text = q => document.querySelector(q).textContent;
let p, g;
// A road from the blue flag to the red one, homes, and a stream that the boat can use.
const plan = [[10, 'road'], [11, 'road'], [12, 'road'], [13, 'road'], [14, 'road'], [19, 'road'], [24, 'road'], [5, 'home'], [6, 'home'], [7, 'garden'], [0, 'stream'], [1, 'stream'], [2, 'stream']];
const land = plan.reduce((l, [i, id]) => put(l, i, { id }), Array(cells).fill(null));
beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '<div id="hud"></div><div id="screens"></div>';
  p = createProfile('Ada', { lang: 'en' });
  selectProfile(p.id);
  settings().lang = 'en';
  p.bananas = 50;
  assert.ok(saveIsle(p, p.sea, 0, land, 0, persistNow));
  g = { profile: p, mode: 'hub', player: { stop: vi.fn() }, refreshHudCounts: vi.fn(), place: { thank: vi.fn() }, atlas: { openGarden: vi.fn() } };
});
afterEach(() => { closeScreen(); localStorage.clear(); });

test('Tuk pays once, a wrong answer costs nothing, and a seed can be planted at home', () => {
  const visit = { game: g, n: 0, change: vi.fn(), leave: vi.fn(then => then()) }, before = p.bananas, deal = quote(readSea(p).isles[0], 0);
  assert.ok(deal.ready, JSON.stringify(view(readSea(p).isles[0]).info.people));
  orders(visit, 0);
  const wrong = [...document.querySelectorAll('[id^=answer-]')].find(b => b.id !== 'answer-' + deal.profit);
  wrong.click();
  assert.equal(p.bananas, before);
  click('answer-' + deal.profit);
  assert.equal(p.bananas, before + deal.profit);
  assert.ok(served(p, 0, 0));
  assert.deepEqual(g.place.thank.mock.calls, [[0]]);
  assert.equal(document.querySelector('[id^=answer-]'), null);
  click('order-plant');
  assert.equal(visit.leave.mock.calls.length, 1);
  assert.equal(g.gardenAfterHub.profile, p);
  assert.ok(g.gardenAfterHub.seed > 1);
  orders(visit, 0);
  assert.equal(document.querySelector('[id^=answer-]'), null);
  orders(visit, 2);
  click('improve');
  assert.equal(visit.change.mock.calls.length, 1);
});

test('the market picks, sails and sells, and stops when the explorer has changed', () => {
  const back = vi.fn(), make = vi.fn();
  openMarket(g, back, make);
  for (let round = 0; round < 4; round++) for (const i of [0, 1]) click('fr-load-' + i);
  assert.ok(p.freight.stock[0] >= 4 && p.freight.stock[1] >= 3);
  const before = p.bananas;
  click('fr-friend-0');
  const net = p.freight && Number([...document.querySelectorAll('[id^=answer-]')].map(b => b.id.slice(7)).find(n => Number(n) === marketNet()));
  click('answer-' + net);
  assert.equal(p.bananas, before + net);
  assert.ok(document.querySelector('#hx-plant'));
  click('hx-plant');
  g.atlas.openGarden.mock.calls[0][2]();
  assert.equal(p.bananas, before + net);
  for (const lesson of ['picnic', 'quay', 'fares']) {
    click('fr-' + lesson);
    click('hx-back');
    assert.ok(document.querySelector('#fr-' + lesson));
  }
  click('hx-back');
  assert.equal(back.mock.calls.length, 1);
  g.profile = createProfile('Bo', { lang: 'en' });
  click('fr-load-0');
  assert.ok(document.querySelector('#sea-reload'));
  function marketNet() { const n = 2 + (Number(p.freight.day.slice(-2)) + 0) % 2; return n * 2 - 1; }
});

test('a child without a road or a river is sent to the building table', () => {
  assert.ok(saveIsle(p, p.sea, 0, put(Array(cells).fill(null), 3, { id: 'home' }), 0, persistNow));
  const make = vi.fn();
  openMarket(g, vi.fn(), make);
  click('fr-load-0');
  click('fr-load-1');
  assert.deepEqual(make.mock.calls, [['road'], ['stream']]);
});

test('the wishes follow the draft, and the party comes when they are saved', () => {
  build(g, 0, 0, vi.fn());
  assert.match(text('#sb-wishes'), /[012]\/3/);
  click('sb-wishes');
  assert.equal(document.querySelectorAll('.sb-wishes li').length, 3);
  click('sb-close');
  const water = p.groveLand?.water || 0;
  click('sb-tab-4');
  for (const i of [20, 21, 22, 23, 15, 16, 17]) { click('sb-pick-wood'); click('sb-cell-' + i); }
  assert.match(text('#sb-wishes'), /3\/3/);
  assert.equal(p.groveLand?.water || 0, water);
  click('sb-save');
  assert.match(text('.sb-page h2'), /party/);
  assert.equal(p.groveLand.water, water + 1);
  click('sb-close');
  assert.match(text('#sb-wishes'), /✓/);
});

const full = run => {
  const store = localStorage;
  vi.stubGlobal('localStorage', { getItem: key => store.getItem(key), setItem() { throw Error('full'); } });
  try { run(); } finally { vi.unstubAllGlobals(); }
};
const finger = (id, type) => document.getElementById(id).dispatchEvent(new PointerEvent(type, { bubbles: true, detail: 1, pointerType: 'touch' }));

test('a lesson at the market stays with its explorer, and a brother or sister gets none of it', () => {
  const lessons = {
    quay: ['fr-quay', 'q-fee', 'q-credit', 'answer-12', 'answer-0'],
    picnicLock: ['fr-picnic', ...['buy-1', 'buy-0', 'buy-1', 'buy-0', 'lock', 'buy-0', 'buy-1', 'unlock', 'buy-1', 'buy-0', 'buy-1', 'buy-0', 'blocked'].map(id => 'pk-' + id)],
    fares: ['fr-fares', ...['equal-alone', 'dock-bear', 'entry-open', 'rider-mimi', 'deal-pact', 'choice-free'].map(id => 'fare-' + id)],
  };
  for (const [flag, steps] of Object.entries(lessons)) {
    selectProfile(p.id);
    const back = vi.fn(), cash = p.bananas;
    openMarket(g, back, vi.fn());
    steps.slice(0, -1).forEach(click);
    const other = createProfile('Bo', { lang: 'en' }), purse = other.bananas;
    click(steps.at(-1));
    assert.ok(document.querySelector('#sea-reload'), flag);
    assert.equal(back.mock.calls.length, 0);
    assert.equal(other.flags[flag], undefined);
    // The boat trips remember how far the child came. The two others have nothing to remember yet.
    if (flag !== 'fares') assert.equal(p.flags[flag], undefined);
    assert.deepEqual([p.bananas, other.bananas], [cash, purse]);
    selectProfile(p.id);
    openMarket(g, back, vi.fn());
    steps.forEach(id => document.getElementById(id)?.click());
    assert.ok(p.flags[flag], flag);
    assert.equal(p.bananas, cash + 2, flag);
  }
});

test('the touch that opened the market presses nothing, and a full device keeps the load', () => {
  openMarket(g, vi.fn(), vi.fn());
  finger('fr-load-0', 'click');
  assert.equal(p.freight, undefined);
  finger('fr-load-0', 'pointerdown');
  finger('fr-load-0', 'click');
  const before = p.freight;
  assert.deepEqual(before.yards[0].crates, [4, 0]);
  full(() => click('fr-load-0'));
  assert.match(text('.fr-note'), /Save failed/);
  assert.equal(p.freight, before);
  const newer = localStorage.getItem('monkeygrove.save') + ' ';
  localStorage.setItem('monkeygrove.save', newer);
  click('fr-load-0');
  assert.equal(p.freight, before);
  assert.equal(localStorage.getItem('monkeygrove.save'), newer);
  assert.ok(document.querySelector('#sea-reload'));
});

test('calm movement shows no trip, a young child counts bananas and an older one works with a ratio', () => {
  settings().reduceMotion = true;
  p.curriculum.groep = 2;
  openMarket(g, vi.fn(), vi.fn());
  for (const id of ['fr-load-0', 'fr-load-0']) click(id);
  assert.equal(document.querySelector('.fr-trip'), null);
  click('fr-friend-0');
  assert.ok(document.querySelector('.fr-count del'));
  click('fr-back');
  p.curriculum.groep = 7;
  click('fr-friend-0');
  assert.match(text('.fr-bill'), /5 berry baskets cost 10/);
  assert.equal(document.querySelectorAll('.screen').length, 1);
  settings().reduceMotion = false;
});

test('an order cannot be paid to a brother or sister, and a full device lets the child try again', () => {
  const visit = { game: g, n: 0, change: vi.fn(), leave: vi.fn() }, { profit } = quote(readSea(p).isles[0], 0), cash = p.bananas;
  p.curriculum.groep = 1;
  orders(visit, 0);
  assert.ok(document.querySelector('.at-split del'));
  p.curriculum.groep = 8;
  orders(visit, 0);
  assert.equal(document.querySelector('.at-split'), null);
  const other = createProfile('Bo', { lang: 'en' }), purse = other.bananas;
  click('answer-' + profit);
  assert.deepEqual([p.bananas, other.bananas, served(p, 0, 0), served(other, 0, 0)], [cash, purse, false, false]);
  assert.ok(document.querySelector('#sea-reload') && !document.querySelector('.at-orders'));
  selectProfile(p.id);
  orders(visit, 0);
  full(() => click('answer-' + profit));
  assert.deepEqual([p.bananas, served(p, 0, 0), g.place.thank.mock.calls.length], [cash, false, 0]);
  click('answer-' + profit);
  assert.deepEqual([p.bananas, served(p, 0, 0), g.place.thank.mock.calls.length], [cash + profit, true, 1]);
});
