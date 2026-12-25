// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { Farm } from '../src/farm/farm.js';
import { newJob, readFarm, stallRound } from '../src/farm/fields.js';
import { createProfile, settings, persistNow } from '../src/state.js';
import { closeScreen } from '../src/screens/core.js';

const get = id => document.getElementById(id);
beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '<div id="hud"></div><div id="screens"></div>';
});
afterEach(() => { closeScreen(); localStorage.clear(); });

function open() {
  const profile = createProfile('Explorer', { lang: 'en' });
  settings().lang = 'en';
  profile.groveLand = { seedTypes: 255, starSeeds: 2, water: 3 };
  profile.farm = readFarm({ done: 4, turn: 4 });
  persistNow();
  const g = { profile, startHub: vi.fn(), place: { show: vi.fn() }, refreshHudCounts: vi.fn(), rng: { int: vi.fn(() => 3) } };
  g.scene = new Farm(g);
  return g;
}

test('the fifth farm job plants a Starflower once, also when the farm was entered from the shops', () => {
  const g = open(), p = g.profile, bananas = p.bananas;
  g.scene = new Farm(g, 'shops');
  g.scene.stall();
  const { best } = stallRound(p.farm, g.scene.level());
  document.querySelector('[data-price="' + best + '"]').click();
  const done = get('farm-done');
  done.click();
  done.click();
  assert.equal(p.farm.done, 5);
  assert.equal(p.bananas, bananas + 3);
  assert.equal(p.groveLand.starSeeds, 3);
  assert.equal(p.groveLand.water, 4);
  const plant = get('farm-plant');
  plant.click();
  plant.click();
  assert.equal(g.startHub.mock.calls.length, 1);
  assert.equal(g.gardenAfterHub.profile, p);
  assert.equal(g.gardenAfterHub.seed, 9);
  assert.equal(g.rng.int.mock.calls.length, 1);
});

test('one harvested field can only supply the bakery once and cannot open a sibling’s garden', () => {
  const g = open(), p = g.profile;
  const job = newJob(p.farm, 'bakery', 'flour', 1);
  const rows = [2,3,4,5].find(n => job.total % n === 0 && job.total / n <= 10);
  p.farm.beds.bakery = { ...job, rows, inRow: job.total / rows, step: 3 };
  g.scene.deliver('bakery');
  assert(get('farm-shop') && get('farm-on') && get('farm-plant'));
  const paid = JSON.stringify(p);
  g.scene.deliver('bakery');
  assert.equal(JSON.stringify(p), paid);
  g.profile = createProfile('Second', { lang: 'en' });
  get('farm-plant').click();
  assert.equal(g.gardenAfterHub, undefined);
  assert.equal(g.startHub.mock.calls.length, 0);
});
