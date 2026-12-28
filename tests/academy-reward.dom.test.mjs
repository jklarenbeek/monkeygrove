// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { academy } from '../src/atlas/academy.js';
import { readGrove } from '../src/atlas/grove.js';
import { activeProfile, createProfile, persistNow } from '../src/state.js';
import { closeScreen } from '../src/screens/core.js';

const get = id => document.getElementById(id);
const tap = (...ids) => ids.forEach(id => get(id).click());
const saved = () => JSON.parse(localStorage.getItem('monkeygrove.save')).profiles[0];
let game, profile, back;

beforeEach(() => {
  document.body.innerHTML = '<div id="screens"></div>';
  localStorage.clear();
  profile = createProfile('Explorer', { lang: 'en' });
  game = { profile, refreshHudCounts: vi.fn(), atlas: { openGarden: vi.fn() } };
  back = vi.fn(closeScreen);
});

afterEach(() => {
  vi.unstubAllGlobals();
  closeScreen();
});

function refuseWrites() {
  const store = localStorage;
  vi.stubGlobal('localStorage', {
    getItem: key => store.getItem(key),
    setItem() { throw new DOMException('Full', 'QuotaExceededError'); },
  });
}

for (const full of [false, true]) {
  test(`one star, six bananas and a plantable seed after retry, full = ${full}`, () => {
    profile.groveLand = readGrove({ seedTypes: full ? 255 : 1, starSeeds: full ? 2 : 0, water: 3, sales: 30, costs: 9 });
    profile.groveLand.plots.home.goal = 1;
    assert(persistNow());
    academy(game, back);
    if (full) tap('clue');
    tap('digit5');
    const before = saved();
    const check = get('check');
    refuseWrites();
    for (let i = 0; i < 2; i++) {
      check.click();
      assert.equal(document.activeElement, check);
      assert.equal(get('academy-plant'), null);
      assert.equal(get('again'), null);
      assert.equal(document.querySelector('output').textContent, '5');
      assert.deepEqual(profile.groveLand, before.groveLand);
      assert.equal(profile.bananas, before.bananas);
      assert.deepEqual(saved(), before);
      assert.equal(game.refreshHudCounts.mock.calls.length, 0);
    }
    vi.unstubAllGlobals();
    check.click();
    check.click();
    const p = saved();
    assert.equal(p.bananas, 6);
    assert.equal(p.groveLand.stars, 1);
    assert.equal(p.groveLand.solo, full ? 0 : 1);
    assert.equal(p.groveLand.help, false);
    assert.equal(p.groveLand.seedTypes, full ? 255 : 3);
    assert.equal(p.groveLand.starSeeds, full ? 3 : 0);
    assert.equal(p.groveLand.water, 4);
    assert.equal(p.groveLand.sales, 30);
    assert.equal(p.groveLand.costs, 9);
    assert.equal(p.groveLand.plots.home.goal, 1);
    assert.equal(game.refreshHudCounts.mock.calls.length, 1);
    assert.match(document.querySelector('.at-paper h2').textContent, /⭐ \+1.*🍌 \+6/);
    assert.match(document.querySelector('.at-receipt').textContent, /🌱.*💧\s\+1/);
    tap('academy-plant');
    const [owner, seed, resume] = game.atlas.openGarden.mock.calls[0];
    assert.equal(owner, game);
    assert.equal(seed, full ? 9 : 2);
    resume();
    tap('digit-', 'digit1', 'digit5', 'check');
    assert.equal(saved().bananas, 12);
    assert.equal(saved().groveLand.solo, full ? 1 : 2);
    assert.equal(saved().groveLand.stars, 2);
  });
}

test('a wrong answer pays nothing and a correction keeps the support marker across visits', () => {
  academy(game, back);
  tap('digit4', 'check', 'atlas-close');
  assert.equal(saved().bananas, 0);
  assert.equal(saved().groveLand.help, true);
  academy(game, back);
  tap('digit5', 'check', 'again');
  assert.equal(saved().bananas, 6);
  assert.equal(saved().groveLand.solo, 0);
  assert.equal(saved().groveLand.stars, 1);
  assert.equal(game.atlas.openGarden.mock.calls.length, 0);
});

test('abandoning a denied answer leaves no payout for the next save', () => {
  academy(game, back);
  tap('digit5');
  refuseWrites();
  tap('check', 'atlas-close');
  vi.unstubAllGlobals();
  assert(persistNow());
  assert.equal(saved().bananas, 0);
  assert.equal(saved().groveLand.stars, 0);
  assert.equal(saved().groveLand.seedTypes, 1);
  assert.equal(saved().groveLand.water, 0);
});

test('a stale answer cannot pay either explorer', () => {
  academy(game, back);
  tap('digit5');
  const sibling = createProfile('Sibling');
  tap('check');
  assert.match(document.querySelector('.at-note').textContent, /changed elsewhere/);
  assert.equal(activeProfile(), sibling);
  assert.equal(sibling.bananas, 0);
  assert.equal(saved().bananas, 0);
  assert.equal(get('academy-plant'), null);
});
