import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
vi.mock('../src/audio.js', () => ({ audio: { sfx() {}, note() {}, variation() {} } }));
const { archipelago } = await import('../src/atlas/grove.js');
const { strand } = await import('../src/atlas/strand.js');
const { TEMPLATES, parseLayout } = await import('../src/chamber/index.js');
const { grow } = await import('../src/chamber/land.js');
const { plantWoods } = await import('../src/chamber/woods.js');
const { applyIslandRows } = await import('../src/island.js');
const { peekaboo } = await import('../src/peekaboo.js');
const { STEP_H } = await import('../src/config.js');
const { settings } = await import('../src/state.js');

const day = { phase: 'day', weather: 'clear', night: 0 };
const stage = () => {
  const { w, d, cells } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], [])), false)));
  const place = { size: { w, d }, cells, season: 'summer', routine: day, landmarks: new Map(), group: new THREE.Group(), addEntity() {}, world: {}, cellAt: (x, z) => cells[z]?.[x],
    worldPos: (x, z, lift = 0) => new THREE.Vector3(x - w / 2 + .5, (cells[z]?.[x]?.h || 0) * STEP_H + lift, z - d / 2 + .5) };
  place.woods = plantWoods(place);
  const game = peekaboo(place), near = place.worldPos(13, 18); // on an island with a wood
  const run = (secs, look = () => {}, at = near) => { for (let t = 0; t < secs; t += .02) { game.update(.02, at); look(); } };
  return { place, game, near, run };
};
afterEach(() => { settings().reduceMotion = false; });

test('a friend looks round a tree near the explorer, and hides again', () => {
  const { game, near, run } = stage();
  assert.ok(game.trees.length > 20, `${game.trees.length}`);
  let seen = 0, hidden = 0;
  run(20, () => { game.pal.mesh?.visible ? seen++ : hidden++; });
  assert.ok(seen > 300 && hidden > 200, `${seen} ${hidden}`);
  assert.ok(Math.hypot(game.tree.free.x - near.x, game.tree.free.z - near.z) < 10);
});

test('found by a finger, it goes over land to another tree near the explorer', () => {
  const { place, game, run, near } = stage(), been = new Set();
  const corner = place.worldPos(0, 0);
  const world = { screenPos: p => ({ x: p.x * 100, y: -p.y * 100 }) }, tap = () => { const p = game.pal.mesh.position; return game.touch({ world }, p.x * 100, -(p.y + .3) * 100); };
  for (let i = 0; i < 8; i++) {
    const before = game.tree;
    let hit = false;
    run(12, () => { if (!hit && game.mode === 'out') hit = tap(); });
    assert.ok(hit);
    assert.equal(game.touch({ world }, 1e5, 0), false, 'a finger elsewhere');
    run(12, () => {
      const { x, z } = game.pal.mesh.position, land = (a, b) => { const c = place.cellAt(Math.round(x + a - corner.x), Math.round(z + b - corner.z)); return c && (c.walk || c.wild?.tree); };
      assert.ok([[0, 0], [.3, 0], [-.3, 0], [0, .3], [0, -.3]].some(([a, b]) => land(a, b)), 'at most a toe over the edge, never on the water');
    });
    if (game.tree !== before) been.add(game.tree);
    assert.ok(Math.hypot(game.tree.free.x - near.x, game.tree.free.z - near.z) < 13);
  }
  assert.ok(been.size > 1, `${been.size}`);
});

test('at night, in the rain and on board nobody is there to touch', () => {
  const { place, game, run } = stage();
  run(6);
  for (const other of [{ routine: { ...day, phase: 'night', night: 1 } }, { routine: { ...day, weather: 'rain' } }, { ride: {} }]) {
    Object.assign(place, { routine: day, ride: null }, other);
    run(4);
    assert.equal(game.pal.mesh.parent, null, JSON.stringify(other));
  }
  Object.assign(place, { routine: day, ride: null });
  run(4);
  assert.ok(game.pal.mesh.parent);
});

test('with calm motion it stands beside its tree', () => {
  settings().reduceMotion = true;
  const { game, run } = stage();
  run(5);
  assert.equal(game.mode, 'out');
  assert.ok(game.pal.mesh.visible && game.pal.mesh.position.distanceTo(game.tree.out) < .01);
});
