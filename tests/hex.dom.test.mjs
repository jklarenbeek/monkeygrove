// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { createProfile, settings, persistNow } from '../src/state.js';
import { closeScreen } from '../src/screens/core.js';
import { shore } from '../src/town/shore.js';
import { district } from '../src/town/life.js';
import { lot } from '../src/town/plan.js';

const get = id => document.getElementById('hx-' + id);
const tap = (...steps) => steps.forEach(id => get(id).click());
function open() {
  const profile = createProfile('Explorer', { lang: 'en' });
  settings().lang = 'en';
  persistNow();
  const g = { profile, mode: 'hub', place: {}, player: { stop: vi.fn(), x: 62, z: 24 },
    hub: { buildHub: vi.fn() } };
  shore(g, closeScreen);
  return g;
}

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '<div id="hud"></div><div id="screens"></div>';
});
afterEach(() => { closeScreen(); localStorage.clear(); });

test('touch carryover and changing profile cannot place someone else’s tile', () => {
  const g = open();
  assert.equal(document.querySelectorAll('.screen').length, 1);
  assert.match(get('cell-10').getAttribute('aria-label'), /Place Road/);
  get('cell-10').dispatchEvent(new PointerEvent('click', { bubbles: true, detail: 1, pointerType: 'touch' }));
  assert.equal(g.profile.coasts, undefined);
  const other = createProfile('Sibling');
  tap('cell-10');
  assert.equal(other.coasts, undefined);
  assert.equal(g.profile.coasts, undefined);
  assert(get('reload'));
});

test('hints and turns do not spend, save or rebuild and undo cannot leave the player at sea', () => {
  const g = open(), p = g.profile, before = p.bananas;
  tap('piece-5', 'turn', 'help', 'piece-0', 'cell-10');
  assert.equal(p.coasts[0].moves.length, 1);
  assert.equal(p.bananas, before);
  tap('undo');
  assert(get('walk').disabled);
  assert.equal(g.hub.buildHub.mock.calls.length, 0);
  tap('back');
  assert.deepEqual(g.lastHubEntry, { x: 54, z: 24, type: 'landing' });
  assert.equal(g.hub.buildHub.mock.calls.length, 1);
});

test('a failed storage write does not create a street, coast or gift', () => {
  const g = open();
  const store = localStorage;
  vi.stubGlobal('localStorage', { getItem: key => store.getItem(key), setItem() { throw Error('full'); } });
  try { tap('cell-10'); } finally { vi.unstubAllGlobals(); }
  assert.equal(g.profile.town, undefined);
  assert.equal(g.profile.coasts, undefined);
  assert.match(document.querySelector('.hx-hint').textContent, /Save failed/);
  assert(get('undo').disabled);
});

test('a paint change saved in Build Bay reaches the walk even without placing another hex', () => {
  const g = open(), p = g.profile;
  tap('cell-10', 'back');
  g.place.district = district(p);
  assert.equal(g.place.district.tiles[5].paint, 0);
  const updated = structuredClone(p.town);
  updated.districts[0][5] = lot('home', 3);
  p.town = updated;
  persistNow();
  g.hub.buildHub = () => { g.place.district = district(p); };
  g.player.setPlace = vi.fn();
  g.avatar = { respawnPet: vi.fn() };
  g.world = { resetCamera: vi.fn() };
  shore(g, closeScreen);
  tap('cell-9');
  assert.equal(g.place.district.tiles[5].paint, 3);
  assert.equal(g.player.setPlace.mock.calls.length, 1);
});
