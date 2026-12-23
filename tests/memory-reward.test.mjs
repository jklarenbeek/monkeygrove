// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { memoryTicket } from '../src/memory/completion.js';
import { createProfile, persistNow } from '../src/state.js';
import { readGrove } from '../src/atlas/grove.js';

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});
const route = { id: 'skip-7', total: 4, correct: 4, streak: 3, now: 22 };
const check = { items: Array.from({ length: 8 }, (_, i) =>
  ({ correct: i === 1, anchored: i < 2, ms: i * 10 })), total: 8, now: 27 };

for (const [label, result] of [['walk',route],['check',check]]) {
  test(label + ' record and prize survive a retry together without paying twice', () => {
    const profile = createProfile('Explorer');
    const game = { profile, flowToken: 1 };
    profile.memory.enabled = true;
    profile.memory.walks['skip-7'] = { built: true, bestStreak: 4, lastAt: 12 };
    profile.bananas = 14;
    profile.egg.points = 4;
    assert(persistNow());
    const before = structuredClone(profile);
    const raw = localStorage.getItem('monkeygrove.save');
    const collect = memoryTicket(game);
    vi.stubGlobal('localStorage', { getItem: () => raw, setItem: () => { throw Error('full'); } });
    assert(!collect(result));
    assert(!collect(result));
    assert.deepEqual(profile,before);
    vi.unstubAllGlobals();
    assert.equal(localStorage.getItem('monkeygrove.save'),raw);
    const paid = collect(result);
    assert.equal(paid.prize.seed,1);
    assert.equal(profile.groveLand.water,1);
    assert.equal(profile.bananas,14);
    assert.equal(profile.egg.points,4);
    const saved = localStorage.getItem('monkeygrove.save');
    assert.equal(collect(result),paid);
    assert.equal(localStorage.getItem('monkeygrove.save'),saved);
    const p = JSON.parse(saved).profiles[0];
    assert.deepEqual(p.memory,profile.memory);
    assert.equal(p.groveLand.seedTypes,3);
    if (result === route) {
      assert.deepEqual(p.memory.walks[route.id], { built: true, bestStreak: 4, lastAt: 22 });
      assert.equal(p.memory.probes.length,0);
    } else {
      assert.deepEqual(p.memory.probes,[{ phase:'pre', on:27, n:8, ok:1, anchoredN:2, anchoredOk:1, msTotal:280 }]);
    }
    game.flowToken++;
    assert(!collect(result));
    const again = memoryTicket(game)(result);
    assert.equal(again.prize.seed,2);
    assert.equal(profile.groveLand.water,2);
    if (result === check) assert.equal(again.record.phase,'post');
  });

  test(label + ' adds one Starflower to a full garden without changing old plantings or siblings', () => {
    const sibling = createProfile('Sibling');
    const profile = createProfile('Explorer');
    profile.groveLand = readGrove({ seedTypes:255, water:4, starSeeds:2, plots:{ home:{ flowers:[2,1], crop:2, watered:true } } });
    const old = structuredClone(profile.groveLand.plots.home);
    assert(persistNow());
    const game = { profile, flowToken: 1 };
    const stale = memoryTicket(game);
    game.flowToken++;
    assert(!stale(result));
    const collect = memoryTicket(game);
    assert.equal(collect(result).prize.seed,8);
    assert.equal(collect(result).prize.seed,8);
    assert.equal(profile.groveLand.starSeeds,3);
    assert.equal(profile.groveLand.water,5);
    assert.deepEqual(profile.groveLand.plots.home,old);
    assert(!sibling.groveLand);
    const oldTab = memoryTicket(game);
    createProfile('Another');
    assert(!oldTab(result));
    assert.equal(profile.groveLand.water,5);
  });
}

test('unfinished answers and visits earn nothing, short legacy codes retain stop pay only', () => {
  const profile = createProfile('Explorer');
  const collect = memoryTicket({ profile, flowToken: 1 });
  assert(!collect({ ...route, correct:3 }));
  assert(!collect({ ...check, items:check.items.slice(1) }));
  assert(!collect({ ...check, items:[], total:0 }));
  assert.deepEqual(profile.memory.probes,[]);
  assert.deepEqual(profile.memory.walks,{});
  assert.equal(collect({ ...route, total:2, correct:2, streak:2 }).prize,null);
  assert(!profile.groveLand);
});
