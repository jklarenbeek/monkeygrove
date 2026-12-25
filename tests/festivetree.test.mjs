import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
const played = [];
vi.mock('../src/audio.js', () => ({ audio: { note: n => played.push(n) } }));
vi.mock('../src/glow.js', () => ({ makeGlowSprite: () => new THREE.Sprite() }));
const { archipelago } = await import('../src/atlas/grove.js');
const { strand } = await import('../src/atlas/strand.js');
const { TEMPLATES, parseLayout } = await import('../src/chamber/index.js');
const { grow } = await import('../src/chamber/land.js');
const { applyIslandRows, BUILDS } = await import('../src/island.js');
const { festiveTree, pondNear, treeTime } = await import('../src/festivetree.js');

class Island {
  constructor(built = []) {
    const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], built)), false)));
    Object.assign(this, { season: 'winter', size: { w, d }, cells, markers, group: new THREE.Group() });
  }
  cellAt(x, z) { return this.cells[z]?.[x]; }
  worldPos(x, z) { return new THREE.Vector3(x, 0, z); }
}

test('the tree is there from 6 December until 7 January', () => {
  const on = (m, d, y = 2026) => treeTime(new Date(y, m - 1, d, 12));
  assert.deepEqual([on(12, 5), on(12, 6), on(12, 25), on(12, 31), on(1, 1, 2027), on(1, 7, 2027), on(1, 8, 2027), on(7, 1)],
    [false, true, true, true, true, true, false, false]);
});

test('it floats on the pond beside the arrival, whatever has been built', () => {
  for (const built of [[], BUILDS.map(b => b.id)]) {
    const place = new Island(built), spot = pondNear(place), p = place.markers.P[0];
    for (const x of [Math.floor(spot.x), Math.ceil(spot.x)]) for (const z of [Math.floor(spot.z), Math.ceil(spot.z)]) assert.ok(!place.cellAt(x, z), 'water below it');
    assert.ok(Math.hypot(spot.x - p.x, spot.z - p.z) < 5);
  }
});

test('it chimes once for whoever comes near, and is gone when the snow is', () => {
  const place = new Island(), before = JSON.stringify(place.cells), tree = festiveTree(place, true), { x, z } = tree.spot;
  tree.update(.2, 0, 0);
  assert.equal(tree.group.visible, true);
  tree.step(x + 9, z);
  assert.equal(played.length, 0);
  tree.step(x + 2, z);
  tree.step(x + 1.5, z);
  assert.equal(played.length, 4);
  place.season = 'summer';
  tree.update(.2, 1, 0);
  assert.equal(tree.group.visible, false);
  tree.step(x + 9, z);
  tree.step(x + 2, z);
  assert.equal(played.length, 4);
  assert.equal(JSON.stringify(place.cells), before);
  assert.equal(festiveTree(place, false), null);
});
