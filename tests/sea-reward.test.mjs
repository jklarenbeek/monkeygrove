// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { ticket } from '../src/voyage/ui.js';
import { change, passages } from '../src/voyage/book.js';
import { createProfile, persistNow } from '../src/state.js';

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

function explorer() {
  const p = createProfile('Explorer');
  const game = { profile: p, flowToken: 1, mode: 'hub', refreshHudCounts: vi.fn() };
  return { p, game, token: 1 };
}

test('the bookmark, learning record and seed survive a failed write and a single retry together', () => {
  const ctx = explorer(), { p, game } = ctx;
  const before = structuredClone(p);
  const voyage = change(p.voyage, passages(p.voyage, 0).islands[0], 0);
  const changes = { voyage, math: { ...p.math, streak: 3 } };
  const collect = ticket(ctx, changes, true);
  const raw = localStorage.getItem('monkeygrove.save');
  vi.stubGlobal('localStorage', { getItem: () => raw, setItem: () => { throw Error('full'); } });
  assert(!collect());
  assert(!collect());
  assert.deepEqual(p, before);
  assert.equal(game.refreshHudCounts.mock.calls.length, 0);
  vi.unstubAllGlobals();
  assert.equal(localStorage.getItem('monkeygrove.save'), raw);
  const paid = collect();
  assert.equal(collect(), paid);
  assert.equal(game.refreshHudCounts.mock.calls.length, 1);
  const saved = JSON.parse(localStorage.getItem('monkeygrove.save')).profiles[0];
  assert.equal(saved.bananas, before.bananas + 1);
  assert.equal(saved.groveLand.water, 1);
  assert.equal(saved.groveLand.seedTypes, 3);
  assert.equal(saved.math.streak, 3);
  assert.deepEqual(saved.voyage, voyage);
});

test('exiting the hub, changing explorers and stale saves cannot credit an answer', () => {
  const { p, game, token } = explorer();
  const pay = ticket({ p, game, token }, {}, true);
  game.mode = 'title';
  assert(!pay());
  game.mode = 'hub';
  game.flowToken++;
  assert(!pay());
  const retry = ticket({ p, game, token: game.flowToken }, {}, true);
  const sibling = createProfile('Sibling');
  assert(!retry());
  assert(!sibling.groveLand);
  assert(!p.groveLand);
  assert(persistNow());
  const stale = ticket({ p: sibling, game: { ...game, profile: sibling }, token: game.flowToken }, {}, true);
  localStorage.setItem('monkeygrove.save', '{}');
  assert(!stale());
  assert(!sibling.groveLand);
});

test('every story pays four answers and one garden completion for each full play, even after collecting all seeds', () => {
  const ctx = explorer(), { p } = ctx;
  const start = p.bananas;
  const initial = passages(p.voyage, 0).islands;
  assert.equal(change(p.voyage, initial[7], 7), null);
  assert.equal(change(p.voyage, initial[0], 0, 1), null);
  let total = 0;
  for (const ending of [1, 2, 3]) {
    for (let i = 0; i < 8; i++) {
      for (let step = 0; step < 5; step++) {
        const island = passages(p.voyage, 255).islands[i];
        assert.equal(island.step, step);
        const done = step === 4;
        const voyage = change(p.voyage, island, i, done ? ending : 0);
        assert(voyage);
        const collect = ticket(ctx, { voyage }, done, done ? 0 : 1);
        const reward = collect();
        assert.equal(collect(), reward);
        assert.equal(reward.seed, done ? Math.min(total + 1, 8) : null);
        assert.equal(change(p.voyage, island, i, done ? ending : 0), null);
      }
      total++;
      assert.equal(p.bananas, start + 4 * total);
      assert.equal(p.groveLand.water, total);
      assert.equal(p.groveLand.starSeeds, Math.max(0, total - 7));
    }
  }
  assert(p.voyage.chapters.every(c => c.step === 0 && c.seen === 7));
});
