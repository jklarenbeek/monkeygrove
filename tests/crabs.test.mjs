import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
const notes = [];
vi.mock('../src/audio.js', () => ({ audio: { sfx() {}, note(n) { notes.push(n); }, variation() {} } }));
vi.mock('../src/blobshadow.js', () => ({ makeContactShadow: () => new THREE.Group() }));
const { archipelago } = await import('../src/atlas/grove.js');
const { strand } = await import('../src/atlas/strand.js');
const { TEMPLATES, parseLayout } = await import('../src/chamber/index.js');
const { grow } = await import('../src/chamber/land.js');
const { applyIslandRows } = await import('../src/island.js');
const { crabWalks, crabs } = await import('../src/crabs.js');
const { Player } = await import('../src/player.js');
const { updateTweens, cancelAllTweens } = await import('../src/anim.js');
const { settings } = await import('../src/state.js');

const island = () => {
  const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], [])), false)));
  return { size: { w, d }, cells, markers, landmarks: new Map(), group: new THREE.Group(), cellAt: (x, z) => cells[z]?.[x],
    canWalk: (a, b) => !!a && !!b && Math.abs((a.h || 0) - (b.h || 0)) <= 1,
    worldPos: (x, z) => new THREE.Vector3(x - w / 2 + .5, (cells[z]?.[x]?.h || 0) * .4, z - d / 2 + .5) };
};
const stage = () => {
  const place = island(), herd = crabs(place), player = new Player(new THREE.Group()), game = { mode: 'hub', place, player };
  let free = true;
  place.heroes = () => [player];
  place.mayBoard = () => free;
  player.setPlace(place, place.markers.P[0].x, place.markers.P[0].z);
  notes.length = 0;
  const run = (ms, look = () => {}) => { for (let t = 0; t < ms; t += 20) { updateTweens(20); herd.update(.02, place.worldPos(player.x, player.z)); look(); } };
  const pounce = () => { player.mesh.position.copy(herd.crab.position); run(20); player.setPlace(place, player.x, player.z); };
  return { place, herd, player, game, run, pounce, lock: (v) => { free = !v; } };
};
afterEach(() => { cancelAllTweens(); settings().reduceMotion = false; });

test('the walks lie on level shore that the explorer can reach, near the start and away from doors', () => {
  const place = island(), walks = crabWalks(place), P = place.markers.P[0];
  assert(walks.length >= 2);
  assert(walks[0].off < 12, 'the first one is seen from the start');
  for (const { row } of walks) {
    assert.equal(row.length, 5);
    row.forEach((s, i) => {
      const c = place.cellAt(s.x, s.z);
      assert(c.walk && c.h === place.cellAt(row[0].x, row[0].z).h);
      assert(Math.hypot(s.x - P.x, s.z - P.z) >= 3);
      if (i) assert.equal(Math.abs(s.x - row[i - 1].x) + Math.abs(s.z - row[i - 1].z), 1);
      for (const key of ['T', 'O', 'N']) for (const m of place.markers[key] || []) assert(Math.hypot(m.x - s.x, m.z - s.z) >= 1.9);
    });
  }
  const tall = walks[0].row[2], round = crabWalks(place, undefined, [{ x: tall.x + 2, z: tall.z + 2 }]);
  assert(round.every(({ row }) => row.every(s => s.x !== tall.x || s.z !== tall.z)), 'not behind something tall');
  assert.deepEqual(crabWalks(place, () => true), []);
  assert.equal(crabs(place, () => true), null);
});

test('a crab comes out, runs along its shore and stays on it', () => {
  const s = stage();
  assert.equal(s.herd.crab.visible, false);
  s.run(5000);
  assert.equal(s.herd.state, 'run');
  assert(s.herd.crab.visible && s.herd.number);
  const seen = new Set(), line = s.herd.walks[0].line;
  s.run(12000, () => {
    seen.add(s.herd.cell);
    const p = s.herd.crab.position;
    assert(line.some(q => Math.hypot(q.x - p.x, q.z - p.z) <= .72));
  });
  assert.equal(seen.size, 5);
});

test('whoever comes on it has the number back, five times in steps of the same size, on another shore each time', () => {
  const s = stage(), got = [], where = [];
  for (let i = 0; i < 5; i++) {
    s.run(16000, () => {});
    assert.equal(s.herd.state, 'run', 'nobody caught it by standing still');
    got.push(s.herd.next);
    where.push(s.herd.walks.findIndex(w => w.row.includes(s.herd.cell)));
    s.pounce();
    assert.equal(s.herd.state, 'caught');
    s.pounce();
    assert.equal(notes.length, i + 1, 'only once');
    s.run(2000);
    assert.equal(s.herd.state, 'away');
    assert.equal(s.herd.number, null);
    assert.equal(s.herd.crab.visible, false);
  }
  assert(got.every((n, i) => n === got[0] * (i + 1)), String(got));
  assert(notes.every((n, i) => !i || n > notes[i - 1]));
  assert(where.every((n, i) => !i || n !== where[i - 1]), String(where));
  s.run(3000);
  assert.equal(s.herd.state, 'away', 'a rest after the row');
});

test('it runs away, but not for long: an explorer who walks after it has it', () => {
  const s = stage();
  s.run(5000);
  let ms = 0;
  while (s.herd.state === 'run' && ms < 20000) {
    const { x, z } = s.herd.cell;
    s.player.pathTo(x, z);
    s.run(300);
    ms += 300;
  }
  assert.equal(s.herd.state, 'caught', 'within twenty seconds');
});

test('a finger on it startles it and sends the explorer there, a finger beside it does nothing', () => {
  const s = stage(), at = (v) => ({ x: v.x * 40, y: (v.z - v.y) * 40 });
  s.game.world = { screenPos: at };
  s.run(5000);
  const p = at(s.herd.crab.position), cell = s.herd.cell;
  assert.equal(s.herd.touch(s.game, p.x + 90, p.y), false);
  assert.equal(s.player.queue.length, 0);
  assert.equal(s.herd.touch(s.game, p.x, p.y - 8), true);
  assert.deepEqual(s.player.queue.at(-1), { x: cell.x, z: cell.z });
  const { x, z } = s.herd.crab.position.clone();
  s.run(1000);
  assert(Math.hypot(s.herd.crab.position.x - x, s.herd.crab.position.z - z) < .1);
});

test('before the first task, on board and on the title nobody comes out, and nothing is caught', () => {
  const s = stage();
  s.lock(true);
  s.run(9000);
  assert.equal(s.herd.state, 'away');
  s.lock(false);
  s.run(1000);
  assert.equal(s.herd.state, 'run');
  s.lock(true);
  s.pounce();
  assert.equal(s.herd.state, 'run');
  delete s.place.mayBoard;
  s.pounce();
  assert.equal(s.herd.state, 'run');
});

test('with calm motion it stands still and can be caught just the same', () => {
  settings().reduceMotion = true;
  const s = stage();
  s.run(5000);
  const p = s.herd.crab.position.clone();
  s.run(3000);
  assert(s.herd.crab.position.distanceTo(p) < 1e-9);
  s.pounce();
  assert.equal(s.herd.state, 'caught');
  s.run(600, () => assert.equal(s.herd.crab.rotation.z, 0));
});

test('left far behind it hides, and comes out near the explorer', () => {
  const s = stage(), [first, second] = s.herd.walks, mid = second.row[2];
  s.run(5000);
  assert(first.row.includes(s.herd.cell));
  s.player.setPlace(s.place, 2, 2);
  s.run(100);
  assert.equal(s.herd.state, 'away');
  assert.equal(s.herd.number, null);
  s.run(3000);
  assert.equal(s.herd.state, 'away', 'nobody to see it there');
  s.player.setPlace(s.place, mid.x + 3, mid.z - 3);
  s.run(1000);
  assert.equal(s.herd.state, 'run');
  assert(second.row.includes(s.herd.cell));
});
