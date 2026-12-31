// @vitest-environment happy-dom
import assert from 'node:assert/strict';
import { beforeEach, expect, test, vi } from 'vitest';
import { footprint, middle, stones } from '../src/sea/scene.js';
import { put, write } from '../src/sea/isle.js';

vi.mock('../src/scenes/mount.js', () => ({
  mountPlace: vi.fn((g, make, { spawn }) => { g.place = { boat: { x: 4, z: 9 }, spawn: { x: 1, z: 1 } }; g.mode = 'isle'; return spawn(g.place); }),
}));
vi.mock('../src/audio.js', () => ({ audio: { sfx: vi.fn(), ambience: vi.fn(), music: vi.fn() } }));
vi.mock('../src/hud.js', () => ({ toast: vi.fn() }));
const { Visit } = await import('../src/sea/visit.js');
const { mountPlace } = await import('../src/scenes/mount.js');
const state = await import('../src/state.js');

const nothing = () => Array(25).fill(null);
const some = [[6, 'home'], [7, 'road'], [12, 'land'], [18, 'wood']].reduce((l, [i, id]) => put(l, i, { id, paint: 0 }), nothing());
const game = profile => ({
  profile, mode: 'hub', player: { stop: vi.fn() }, world: { defaultZoom: 1, baseVSpan: 60, resetCamera: vi.fn() },
  input: { sceneZoom: () => 1 }, startHub: vi.fn(), switchTo: vi.fn(),
  transitionTo: vi.fn(async fn => { await fn(); return true; }),
});
const crowd = (...names) => names.map(name => state.createProfile(name, { lang: 'en' }));
beforeEach(() => { localStorage.clear(); mountPlace.mockClear(); });

test('every piece of land is ground to walk on, and all of it hangs together', () => {
  const full = nothing().map(() => ({ id: 'land', paint: 0, style: 0, sides: 'gggggg' }));
  // Any of the 25 pieces can be missing: a few hundred islands in pieces, always the same ones.
  let seed = 7;
  const dice = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  const loose = Array.from({ length: 400 }, (_, n) => full.map(cell => (dice() < .1 + n / 800 ? cell : null))).filter(land => land.some(Boolean));
  for (const land of [some, full, ...loose]) {
    const grid = footprint(land), key = (x, z) => x + ',' + z, open = new Set();
    grid.forEach((line, z) => [...line].forEach((ch, x) => ch === 'X' && open.add(key(x, z))));
    const mids = land.map((cell, i) => cell && middle(i)).filter(Boolean);
    // A house stands on the middle of a piece, so nobody may need that step to get past.
    for (const c of mids) open.delete(key(c.x, c.z));
    const seen = new Set([key(mids[0].x, mids[0].z + 2)]);
    for (const at of seen) {
      const [x, z] = at.split(',').map(Number);
      for (const next of [key(x + 1, z), key(x - 1, z), key(x, z + 1), key(x, z - 1)]) if (open.has(next)) seen.add(next);
    }
    for (const c of mids) assert.ok(seen.has(key(c.x, c.z + 2)), `${c.x},${c.z}`);
    assert.equal(seen.size, open.size);
    assert.ok(grid[0].match(/^#+$/) && grid.at(-1).match(/^#+$/) && grid.every(line => line.length === grid[0].length && line[0] === '#' && line.at(-1) === '#'));
  }
  assert.deepEqual(stones(full), []);
  assert.ok(stones(some).length > 0);
  assert.deepEqual(stones(nothing()), []);
});

test('mist cannot be walked on', () => {
  const [p] = crowd('Ada'), g = game(p);
  assert.equal(new Visit(g, 0).enter(), false);
  assert.equal(new Visit(g, 0, 'nobody').enter(), false);
  p.sea = { v: 1, isles: [write({ land: nothing() }), null, null, null, null], shelf: [] };
  assert.equal(new Visit(g, 0).enter(), false);
  expect(mountPlace).not.toHaveBeenCalled();
});

test('a child builds on an island of their own, and only looks at the island of another', () => {
  const [p, other] = crowd('Bo', 'Cas');
  for (const one of [p, other]) one.sea = { v: 1, isles: [write({ land: some }), null, null, null, null], shelf: [] };
  const g = game(p), own = new Visit(g, 0), guest = new Visit(g, 0, other.id);
  assert.equal(own.enter(), true);
  assert.ok(own.controlPrompt());
  assert.ok(g.world.defaultZoom > 1);
  assert.equal(guest.enter(), true);
  assert.equal(guest.controlPrompt(), null);
  guest.change = vi.fn();
  guest.onAction();
  expect(guest.change).not.toHaveBeenCalled();
});

test('the boat and the home button sail home, and nothing else does', () => {
  const [p] = crowd('Dee');
  p.sea = { v: 1, isles: [write({ land: some }), null, null, null, null], shelf: [] };
  const g = game(p), visit = new Visit(g, 0);
  visit.enter();
  assert.equal(visit.onTap(3, 9), false);
  assert.equal(g.startHub.mock.calls.length, 0);
  assert.equal(visit.onTap(4, 9), true);
  assert.equal(visit.onHome(), true);
  assert.equal(g.startHub.mock.calls.length, 2);
});
