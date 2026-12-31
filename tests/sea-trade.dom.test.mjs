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
  assert.equal(g.atlas.openGarden.mock.calls.length, 1);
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
  assert.equal(back.mock.calls.length, 2);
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
