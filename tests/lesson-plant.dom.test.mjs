// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { createProfile, settings, persistNow } from '../src/state.js';
import { closeScreen } from '../src/screens/core.js';
import { kiteShop } from '../src/atlas/kites.js';

const get = id => document.getElementById(id);
const finish = () => ['tools-scissors','make-4','give-3','keep-scissors'].forEach(id => get('kt-' + id).click());

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '<div id="hud"></div><div id="screens"></div>';
});
afterEach(() => { closeScreen(); localStorage.clear(); });

function open() {
  const profile = createProfile('Explorer', { lang: 'en' });
  settings().lang = 'en';
  profile.groveLand = { seedTypes: 255, starSeeds: 2, water: 3 };
  persistNow();
  const g = { profile, mode: 'hub', refreshHudCounts: vi.fn(), atlas: { openGarden: vi.fn(() => closeScreen()) } };
  kiteShop(g, closeScreen);
  assert.equal(get('lesson-plant'), null);
  finish();
  return g;
}

test('returning to a saved Starflower receipt and replaying cannot pay twice', () => {
  const g = open();
  const paid = JSON.stringify(g.profile);
  assert.equal(g.profile.groveLand.starSeeds, 3);
  const old = get('lesson-plant');
  old.click();
  const [game, seed, back] = g.atlas.openGarden.mock.calls[0];
  assert.equal(game, g);
  assert.equal(seed, 9);
  back();
  old.click();
  assert.equal(g.atlas.openGarden.mock.calls.length, 1);
  assert.equal(document.activeElement, get('lesson-plant'));
  get('kt-again').click();
  finish();
  assert.equal(get('lesson-plant'), null);
  assert.equal(JSON.stringify(g.profile), paid);
});

test('returning after switching explorers does not reopen the previous receipt', () => {
  const g = open();
  get('lesson-plant').click();
  g.profile = createProfile('Second', { lang: 'en' });
  g.atlas.openGarden.mock.calls[0][2]();
  assert.equal(get('kt-exit'), null);
  assert.equal(get('lesson-plant'), null);
});
