// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { createProfile, loadSave, persistNow, settings } from '../src/state.js';
import { closeScreen } from '../src/screens/core.js';
import { build } from '../src/sea/build.js';
import { readSea } from '../src/sea/save.js';
import { seats } from '../src/sea/rings.js';
import { kits, lot, starter } from '../src/town/plan.js';

const get = id => document.getElementById('sb-' + id);
const tap = (...ids) => ids.forEach(id => get(id).click());
function open(more = {}, n = 0) {
  const profile = createProfile('Explorer', { lang: 'en' });
  settings().lang = 'en';
  Object.assign(profile, more);
  persistNow();
  const g = { profile, refreshHudCounts: vi.fn() }, back = vi.fn(closeScreen);
  build(g, n, seats[0], back);
  return { g, p: profile, back };
}
const saved = () => readSea(loadSave().profiles.at(-1));

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '<div id="hud"></div><div id="screens"></div>';
});
afterEach(() => { closeScreen(); localStorage.clear(); });

test('a child taps land out of the mist, lays a road with a house and saves it for free', () => {
  const { p } = open();
  assert.equal(document.querySelectorAll('.sb-cell').length, 25);
  assert.ok(get('save').disabled);
  tap('cell-12', 'pick-road', 'cell-13', 'cell-14', 'tab-1', 'cell-9', 'save');
  const land = saved().isles[0].land;
  assert.deepEqual(land.map((c, i) => c && [i, c.id]).filter(Boolean), [[9, 'home'], [12, 'land'], [13, 'road'], [14, 'road']]);
  assert.equal(land[13].sides[0], 'r');
  assert.equal(p.bananas, 0);
  assert.ok(get('save').disabled);
});

test('undo, paint, move and remove change only the draft until it is saved', () => {
  const { p, back } = open();
  tap('tab-1', 'cell-6', 'cell-6', 'tint-3', 'style', 'move', 'cell-18');
  assert.equal(get('cell-18').getAttribute('aria-label'), 'D4 · House');
  tap('undo');
  assert.match(get('cell-6').getAttribute('aria-label'), /House/);
  tap('cell-6', 'erase');
  assert.match(get('cell-6').getAttribute('aria-label'), /Mist/);
  tap('undo', 'back');
  assert.equal(p.sea, undefined);
  assert.ok(get('discard'));
  tap('close');
  assert.match(get('cell-6').getAttribute('aria-label'), /House/);
  tap('back', 'discard');
  assert.equal(back.mock.calls.length, 1);
  assert.equal(p.sea, undefined);
});

test('a plan can be tried for free, is paid once, and waits while there are too few bananas', () => {
  const { price } = kits.find(k => k.id === 'wheel'), { p, g } = open({ bananas: price - 1 });
  tap('tab-4', 'pick-wheel', 'cell-7');
  assert.ok(get('save').disabled);
  p.bananas = price + 2;
  tap('cell-8', 'save');
  assert.equal(p.bananas, 2);
  assert.ok(g.refreshHudCounts.mock.calls.length);
  tap('cell-9', 'save');
  assert.equal(p.bananas, 2);
  assert.equal(saved().isles[0].land.filter(c => c?.id === 'wheel').length, 3);
});

test('old streets lie ready on the islands and the sixth one comes from the shelf', () => {
  const districts = Array.from({ length: 6 }, (_, n) => starter(n).with(12, lot('fountain', n % 6)));
  const { p } = open({ town: { v: 1, plans: [], districts, current: 0 } });
  const first = JSON.stringify(readSea(p).isles[0]);
  tap('shelf', 'take-0');
  assert.deepEqual(saved().isles[0].from, [0, 5]);
  tap('shelf', 'take-0');
  assert.equal(JSON.stringify(saved().isles[0]), first);
});

test('after a newer save from another tab the table writes nothing and offers to open the game again', () => {
  const { p } = open();
  tap('cell-12');
  const newer = localStorage.getItem('monkeygrove.save') + ' ';
  localStorage.setItem('monkeygrove.save', newer);
  tap('save');
  assert.ok(document.querySelector('[role=alert]') && document.querySelector('#sea-reload'));
  assert.equal(localStorage.getItem('monkeygrove.save'), newer);
  assert.equal(p.sea, undefined);
});

test('another explorer never gets the draft', () => {
  const { g, p } = open();
  tap('cell-12');
  g.profile = createProfile('Other', { lang: 'en' });
  tap('save');
  assert.ok(document.querySelector('#sea-reload'));
  assert.deepEqual([p.sea, g.profile.sea], [undefined, undefined]);
});
