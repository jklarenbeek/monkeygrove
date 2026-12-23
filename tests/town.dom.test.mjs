// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { area, limit, west, east, lot, survey, saveDistrict } from '../src/town/plan.js';
import { wishes } from '../src/town/panels.js';
import { orders } from '../src/town/orders.js';
import { district } from '../src/town/life.js';
import { invitation } from '../src/town/outings.js';
import { build } from '../src/town/town.js';
import { closeScreen } from '../src/screens/core.js';
import { createProfile, selectProfile, settings, persistNow } from '../src/state.js';

const el = id => document.getElementById('bt-' + id);
const tap = (...steps) => steps.forEach(id => el(id).click());
function game(cash = 8) {
  const profile = createProfile('Explorer', { lang: 'en' });
  profile.bananas = cash;
  settings().reduceMotion = true;
  persistNow();
  return { profile, refreshHudCounts: vi.fn() };
}

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '<div id="hud"></div><div id="screens"></div>';
});
afterEach(() => {
  closeScreen();
  localStorage.clear();
});

test('one screen, free at zero bananas, keyboard navigation, accessible labels and optional party', () => {
  const g = game(0);
  build(g, closeScreen);
  tap('lot-5', 'wishes');
  assert.equal(document.querySelectorAll('#bt-close').length, 1);
  assert.equal(document.activeElement, document.querySelector('.bt-page #bt-close'));
  tap('close', 'close');
  assert.match(el('lot-13').getAttribute('aria-label'), /D3/);
  el('lot-13').focus();
  el('lot-13').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  assert.equal(document.activeElement, el('lot-14'));
  tap('wishes');
  assert(!el('party'));
  tap('close', 'lot-13', 'lot-14', 'tab-3', 'pick-garden', 'lot-24', 'wishes', 'party', 'save');
  assert.equal(document.querySelectorAll('.screen').length, 1);
  assert.equal(g.profile.town.districts.length, 2);
  assert.equal(g.profile.bananas, 0);
  assert(!document.querySelector('animateMotion'));
  assert.match(el('prize').textContent, /🌱.*💧/);
  assert.equal(document.activeElement, el('close'));
  tap('close', 'back');
  assert(!document.querySelector('.bt-screen'));
  assert(!document.getElementById('hud').inert);
});

test('draft ownership and payment are isolated when a sibling selects their own explorer', () => {
  const other = game(), g = game();
  build(g, closeScreen);
  tap('lot-13', 'lot-14', 'tab-3', 'pick-garden', 'lot-18', 'tab-0', 'pick-factory', 'lot-8');
  assert.equal(g.profile.bananas, 8);
  selectProfile(other.profile.id);
  tap('save');
  assert(el('reload'));
  for (const p of [g.profile, other.profile]) {
    assert.equal(p.bananas, 8);
    assert.equal(p.town, undefined);
    assert(!p.groveLand?.water);
  }
  assert.equal(g.refreshHudCounts.mock.calls.length, 0);
});

test('preview and discard never buy a design, a stale tab can only reopen the saved game', () => {
  const g = game(5);
  build(g, closeScreen);
  tap('pick-factory', 'lot-8');
  assert(el('save').disabled);
  tap('undo', 'tab-1', 'pick-porch', 'lot-8', 'map', 'discard');
  assert(el('visit-0'));
  assert(!g.profile.town);
  tap('visit-0', 'tab-1', 'pick-porch', 'lot-8');
  const wrongTab = localStorage.getItem('monkeygrove.save');
  localStorage.setItem('monkeygrove.save', wrongTab + ' ');
  tap('save');
  assert(!g.profile.town);
  assert.equal(g.profile.bananas, 5);
  assert.equal(g.refreshHudCounts.mock.calls.length, 0);
  assert(el('reload'));
  assert.equal(localStorage.getItem('monkeygrove.save'), wrongTab + ' ');
});

test('a failed storage write leaves a visible warning and a recoverable draft', () => {
  const g = game(5);
  build(g, closeScreen);
  tap('tab-1', 'pick-porch', 'lot-8');
  const store = localStorage;
  const setItem = vi.fn(() => { throw Error('full'); });
  vi.stubGlobal('localStorage', { getItem: key => store.getItem(key), setItem });
  try { tap('save'); } finally { vi.unstubAllGlobals(); }
  assert.equal(setItem.mock.calls.length, 1);
  assert.equal(g.profile.bananas, 5);
  assert(!g.profile.town);
  assert.match(el('wishes').textContent, /Could not save/);
  tap('undo', 'back');
  assert(!document.querySelector('.bt-screen'));
});

test('every neighbourhood party is attainable on the original eight bananas, without earning more', () => {
  const { profile: p } = game(8);
  for (let index = 0; index < limit; index++) {
    // A continuous high street, turning up or down at each edge as needed.
    const tiles = Array.from({ length: area }, () => lot('garden'));
    for (const [from, to] of [[west(index), 10], [east(index), 14]]) {
      for (let i = Math.min(from, to); i <= Math.max(from, to); i += 5) tiles[i] = lot('road');
    }
    for (let i = 10; i <= 14; i++) tiles[i] = lot('road');
    const order = index % 8;
    tiles[6] = tiles[7] = lot('home');
    if (order === 2) tiles[1] = lot('porch');
    if ([1, 3, 4, 6, 7].includes(order)) tiles[8] = lot('wind');
    if ([4, 6, 7].includes(order)) tiles[16] = tiles[17] = lot('home');
    if ([3, 6].includes(order)) {
      tiles[18] = lot('factory');
      tiles[tiles[5].id === 'road' ? 15 : 5] = lot('shop');
      tiles[tiles[9].id === 'road' ? 19 : 9] = lot('shop');
    }
    const info = survey(tiles, index);
    for (const [yes, question] of wishes({ tiles, index, info })) assert(yes, index + ' ' + question);
    const cost = index === 2 ? 2 : index === 3 ? 6 : 0;
    assert(saveDistrict(p, p.town, index, tiles, cost, () => true));
    assert.equal(p.groveLand.water, index + 1);
    assert(saveDistrict(p, p.town, index, tiles, 0, () => true));
    assert.equal(p.groveLand.water, index + 1);
  }
  assert.equal(p.town.badges, 2 ** 32 - 1);
  assert.equal(p.groveLand.starSeeds, 25);
  assert.equal(p.bananas, 0);
});

function street() {
  const g = game(0);
  build(g, closeScreen);
  tap('lot-13', 'lot-14', 'tab-3', 'pick-garden', 'lot-18', 'save');
  document.body.insertAdjacentHTML('beforeend', '<div id="bubble"></div><button id="bubble-next"></button>');
  g.mode = 'hub';
  g.player = { stop: vi.fn() };
  g.place = { district: district(g.profile), residents: [], deliver: vi.fn(), routine: { phase: 'day' } };
  return g;
}

test('the opening canvas touch cannot pick a newly rendered sale or credit the wrong explorer', () => {
  const g = street();
  const byId = id => document.getElementById(id);
  orders(g);
  const finger = type => new PointerEvent(type, { bubbles: true, detail: 1, pointerType: 'touch' });
  byId('order-0').dispatchEvent(finger('click'));
  assert(byId('order-0'));
  byId('order-0').dispatchEvent(finger('pointerdown'));
  byId('order-0').dispatchEvent(finger('click'));
  assert(byId('answer-3'));
  const other = createProfile('Second');
  other.bananas = 8;
  byId('answer-3').click();
  assert.equal(g.profile.bananas, 0);
  assert.equal(other.bananas, 8);
  assert.equal(g.profile.townOrders, undefined);
  assert.equal(g.place.deliver.mock.calls.length, 0);
  selectProfile(g.profile.id);
  orders(g, { who: 0 });
  byId('answer-3').click();
  assert.equal(g.profile.bananas, 3);
  assert.equal(g.place.deliver.mock.calls.length, 1);
  orders(g, { who: 0 });
  assert(!byId('answer-3'));
  assert.equal(document.querySelectorAll('.screen').length, 1);
});

test('outings follow the local clock, weather and the actual facilities on each saved street', () => {
  const g = street(), d = g.place.district;
  assert.equal(invitation(d, 18, { phase: 'day' }).who, 1);
  assert.equal(invitation(d, 18, { phase: 'night' }).who, 2);
  assert.equal(invitation(d, 18, { phase: 'night', shelter: true }), null);
  assert.equal(invitation(d, 0, { phase: 'day' }), null);
  assert.equal(invitation(d, 7, { phase: 'day' }), null);
  g.profile.curriculum.groep = 1;
  orders(g, { who: 1 });
  assert(document.querySelector('.at-split del'));
  assert.match(document.querySelector('.at-card').textContent, /6 bananas/);
  g.profile.curriculum.groep = 8;
  orders(g, { who: 1 });
  assert(!document.querySelector('.at-split'));
  assert.match(document.querySelector('.at-card').textContent, /3 bunches/);
});

test('the district menu always sends the whole district, even with one square selected', () => {
  const g = game(0);
  const links = [];
  g.atlas = { openCoast(_g, _root, _back, _trade, ref) { links.push(ref); } };
  build(g, closeScreen);
  tap('lot-5','link','map','link');
  assert.deepEqual(links, [5, 'district']);
  assert.equal(g.profile.town, undefined);
  assert.equal(g.profile.bananas, 0);
});

test('the forest shows the contribution and the path back to building', () => {
  const g = street();
  orders(g, { i: 4 });
  assert.equal(document.querySelector('.at-orders h2').textContent, 'Forest');
  assert.match(document.querySelector('.at-card p').textContent, /Green 5\/25.*blue flag/);
  document.getElementById('walk-back').click();
  assert.equal(document.querySelector('.at-orders'), null);
});

test('outdated street prompts offer recovery and never spend or sell against another save', () => {
  const g = street();
  const old = structuredClone(g.profile);
  const other = createProfile('Other');
  for (const mark of [{ i: 4 }, { who: 0 }, {}]) {
    orders(g, mark);
    assert(document.getElementById('town-reload'));
    assert(document.querySelector('[role=alert]'));
    assert(!document.getElementById('order-0'));
    assert(!document.getElementById('answer-3'));
    assert(!document.getElementById('improve'));
    document.getElementById('atlas-close').click();
  }
  assert.deepEqual(g.profile, old);
  assert.equal(other.bananas, 0);
  selectProfile(g.profile.id);
  orders(g, { who: 0 });
  g.profile.town = structuredClone(g.profile.town);
  document.getElementById('answer-3').click();
  assert(document.getElementById('town-reload'));
  assert.deepEqual(g.profile, old);
  assert.equal(g.place.deliver.mock.calls.length, 0);
});
