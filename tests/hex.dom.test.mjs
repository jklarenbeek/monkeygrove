// @vitest-environment happy-dom
import { crossing } from '../src/town/hex.js';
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
  const g = { profile, mode: 'hub', place: {}, player: { stop: vi.fn(), x: crossing.x + 7, z: crossing.z },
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

test('switching explorers before crane funding keeps both budgets and prizes untouched', () => {
  const p = open().profile, cash = p.bananas;
  tap('trade');
  for (const id of ['fr-quay','q-fee','q-credit','answer-12']) document.getElementById(id).click();
  const sibling = createProfile('Second'), otherCash = sibling.bananas;
  document.getElementById('answer-0').click();
  assert(get('reload'));
  assert.equal(p.flags.quay, undefined);
  assert.equal(sibling.flags.quay, undefined);
  assert.equal(p.bananas, cash);
  assert.equal(sibling.bananas, otherCash);
});

test('a picnic stays with its explorer and a sibling cannot claim the final reward', () => {
  const g = open(), p = g.profile, cash = p.bananas;
  const play = (...ids) => ids.forEach(id => document.getElementById('pk-' + id).click());
  const serve = () => play('buy-1', 'buy-0', 'buy-1', 'buy-0');
  tap('trade');
  document.getElementById('fr-picnic').click();
  serve();
  play('lock', 'buy-0', 'buy-1', 'unlock');
  serve();
  const sibling = createProfile('Second'), otherCash = sibling.bananas;
  play('blocked');
  assert(get('reload'));
  assert.equal(p.flags.picnicLock, undefined);
  assert.equal(sibling.flags.picnicLock, undefined);
  assert.equal(p.bananas, cash);
  assert.equal(sibling.bananas, otherCash);
});

test('a completed fare opens its own Starflower and a later profile cannot resume that receipt', () => {
  const g = open(), p = g.profile, cash = p.bananas;
  p.groveLand = { seedTypes: 255, starSeeds: 2, water: 3 };
  g.refreshHudCounts = vi.fn();
  g.atlas = { openGarden: vi.fn(() => closeScreen()) };
  tap('trade');
  document.getElementById('fr-fares').click();
  for (const id of ['equal-alone', 'dock-bear', 'entry-open', 'rider-mimi', 'deal-pact', 'choice-free']) {
    assert.equal(get('plant'), null);
    document.getElementById('fare-' + id).click();
  }
  assert.equal(p.bananas, cash + 2);
  assert.equal(p.groveLand.starSeeds, 3);
  assert.equal(p.groveLand.water, 4);
  const old = get('plant');
  old.click();
  const [game, seed, resume] = g.atlas.openGarden.mock.calls[0];
  assert.equal(game, g);
  assert.equal(seed, 9);
  resume();
  assert.equal(document.activeElement, get('plant'));
  old.click();
  assert.equal(g.atlas.openGarden.mock.calls.length, 1);
  tap('plant');
  g.profile = createProfile('Second');
  g.atlas.openGarden.mock.calls[1][2]();
  assert.equal(get('plant'), null);
  assert.equal(g.profile.flags.fares, undefined);
  assert.equal(p.groveLand.starSeeds, 3);
  assert.equal(p.bananas, cash + 2);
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
  assert.deepEqual(g.lastHubEntry, { x: crossing.x - 1, z: crossing.z, type: 'landing' });
  assert.equal(g.hub.buildHub.mock.calls.length, 1);
});

test('a river that connects nowhere in this position says so, and a turn that connects it shows where', () => {
  const p = open().profile, hint = () => document.querySelector('.hx-hint').textContent, green = () => document.querySelectorAll('.hx-sea circle[r="16"]').length;
  const texts = [];
  tap('piece-1');
  for (let n = 0; n < 6; n++) { texts.push([/Turn it again/.test(hint()), green()]); tap('turn'); }
  assert(texts.some(([loose]) => loose) && texts.some(([loose]) => !loose));
  for (const [loose, joined] of texts) assert.equal(joined === 0, loose);
  tap('piece-3');
  assert.doesNotMatch(hint(), /Turn it again/, 'a meadow has nothing to connect');
  assert.equal(p.coasts, undefined);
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

test('a trade cannot land in a sibling profile or carry over a touch', () => {
  const g = open(), p = g.profile;
  tap('cell-10', 'trade');
  const button = document.getElementById('fr-load-0');
  button.dispatchEvent(new PointerEvent('click', { bubbles: true, detail: 1, pointerType: 'touch' }));
  assert(!p.freight);
  button.click();
  const packed = p.freight;
  const other = createProfile('Second child');
  document.getElementById('fr-load-0').click();
  assert(get('reload'));
  assert.equal(p.freight, packed);
  assert(!other.freight);
  assert.deepEqual(packed.stock, [0,0]);
});

test('a full store or stale save cannot clear the market load', () => {
  const g = open(), p = g.profile;
  tap('cell-10', 'trade');
  document.getElementById('fr-load-0').click();
  const before = p.freight;
  const store = localStorage;
  vi.stubGlobal('localStorage', { getItem: key => store.getItem(key), setItem() { throw Error('full'); } });
  try { document.getElementById('fr-load-0').click(); } finally { vi.unstubAllGlobals(); }
  assert.match(document.querySelector('.fr-note').textContent, /Save failed/);
  assert.equal(p.freight, before);
  localStorage.setItem('monkeygrove.save', '{}');
  document.getElementById('fr-load-0').click();
  assert(get('reload'));
  assert.equal(p.freight, before);
  assert.deepEqual(before.yards[0].crates, [2,0]);
});

test('calm mode skips travel animation and keeps a countable early trade and an older ratio story', () => {
  const g = open(), p = g.profile;
  settings().reduceMotion = true;
  p.curriculum.groep = 2;
  tap('cell-10', 'cell-11', 'trade');
  const click = id => document.getElementById('fr-' + id).click();
  click('load-0');
  click('load-0');
  assert(!document.querySelector('.fr-trip'));
  click('friend-0');
  assert(document.querySelector('.fr-count del'));
  click('back');
  p.curriculum.groep = 7;
  click('friend-0');
  assert.match(document.querySelector('.fr-bill').textContent, /5 berry baskets cost 10/);
  assert.equal(document.querySelectorAll('.screen').length, 1);
});

test('opening the market after choosing another street never leaves the player over water', () => {
  const g = open(), p = g.profile;
  tap('cell-10', 'back');
  g.place.district = district(p);
  const updated = structuredClone(p.town);
  updated.current = 1;
  updated.districts.push(updated.districts[0].slice());
  p.town = updated;
  persistNow();
  shore(g, closeScreen);
  tap('trade', 'back', 'back');
  assert.deepEqual(g.lastHubEntry, { x: crossing.x - 1, z: crossing.z, type: 'landing' });
});

test('a live tile follows move and paint, undo and removal on a reused square', async () => {
  const g = open(), p = g.profile, cash = p.bananas;
  g.refreshHudCounts = vi.fn();
  const town = (...keys) => keys.forEach(id => document.getElementById('bt-' + id).click());
  tap('designs', 'pick-5', 'cell-10', 'designs', 'pick-district', 'cell-4', 'back');
  const before = document.querySelector('.hx-sea svg').innerHTML;
  tap('cell-10', 'edit');
  await vi.waitFor(() => assert(document.getElementById('bt-link')));
  town('move', 'lot-18', 'tint-4', 'cycle');
  assert(!document.getElementById('bt-link'));
  town('undo', 'lot-18', 'save', 'link');
  assert.deepEqual(p.town.districts[0][18], lot('home', 4));
  assert.deepEqual(p.coasts[0].links, [[10,18],[4,'district']]);
  assert.match(get('cell-10').getAttribute('aria-label'), /House · D4/);
  tap('back');
  assert.notEqual(document.querySelector('.hx-sea svg').innerHTML, before);
  tap('cell-10', 'edit');
  await vi.waitFor(() => assert(document.getElementById('bt-erase')));
  town('erase','lot-18','save');
  assert.deepEqual(p.coasts[0].links, [[4,'district']]);
  assert.equal(p.coasts[0].moves.length, 2);
  assert.equal(p.town.districts[0][18].id, 'road');
  assert.equal(p.bananas, cash);
});

test('one choice screen at a time, no charges for previews and no writes to another explorer', () => {
  const g = open();
  tap('designs','pick-0');
  assert.equal(document.querySelectorAll('.screen').length, 1);
  assert(!get('cell-9') && !get('cell-11'));
  get('cell-10').dispatchEvent(new PointerEvent('click', { bubbles: true, detail: 1, pointerType: 'touch' }));
  assert(!g.profile.coasts);
  get('cell-10').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }));
  assert(get('designs') && !get('cancel') && !g.profile.town);
  tap('designs','pick-garden');
  const other = createProfile('Sibling');
  tap('cell-4');
  assert(get('reload') && !other.coasts && !g.profile.coasts);
});

test('a garden pin and a paid planting both fail cleanly if the device fills up', () => {
  const g = open(), p = g.profile;
  p.bananas = 8;
  persistNow();
  const store = localStorage;
  const full = () => vi.stubGlobal('localStorage', {
    getItem: key => store.getItem(key), setItem() { throw Error('full'); },
  });
  tap('designs','pick-garden');
  full();
  try { tap('cell-4'); } finally { vi.unstubAllGlobals(); }
  assert(!p.coasts && !p.town && get('cancel'));
  assert.match(document.querySelector('.hx-hint').textContent, /Save failed/);
  tap('cell-4','edit');
  const { groveLand, bananas } = p;
  full();
  try { document.getElementById('plant-1').click(); } finally { vi.unstubAllGlobals(); }
  assert.equal(p.groveLand, groveLand);
  assert.equal(p.bananas, bananas);
  assert.match(document.querySelector('.at-note').textContent, /Save failed/);
  assert.deepEqual(p.coasts[0].links, [[4,'garden']]);
});
