import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
vi.mock('../src/audio.js', () => ({ audio: { sfx() {}, note() {} } }));
const { archipelago } = await import('../src/atlas/grove.js');
const { strand } = await import('../src/atlas/strand.js');
const { TEMPLATES, parseLayout } = await import('../src/chamber/index.js');
const { grow } = await import('../src/chamber/land.js');
const { applyIslandRows } = await import('../src/island.js');
const { floes, floeSpots } = await import('../src/floes.js');

const island = season => {
  const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], [])), false)));
  return { season, size: { w, d }, cells, markers, group: new THREE.Group(), cellAt: (x, z) => cells[z]?.[x] };
};

test('floes lie in open water, apart from each other, near land and out of the way', () => {
  const place = island('winter'), spots = floeSpots(place), { w, d } = place.size;
  assert.ok(spots.length >= 4, String(spots.length));
  assert.deepEqual(floeSpots(island('winter')), spots, 'every winter the same');
  for (const s of spots) {
    for (let a = 0; a < 7; a += .3) for (const r of [0, 1, 1.5]) assert.equal(place.cellAt(Math.floor(s.x + w / 2 + Math.cos(a) * r), Math.floor(s.z + d / 2 + Math.sin(a) * r)) || null, null);
    for (const o of spots) if (o !== s) assert.ok(Math.hypot(o.x - s.x, o.z - s.z) >= 13);
  }
  const [first] = spots;
  assert.ok(floeSpots(place, (x, z) => x === first.x && z === first.z).every(s => s.x !== first.x || s.z !== first.z));
});

test('a penguin dives after a tap and stands on the ice again', () => {
  const place = island('winter'), rings = [], ice = floes(place, { add: (...a) => rings.push(a) }, -.2);
  ice.update(.02, null, 0);
  const [floe] = ice.all, run = (from, seconds) => { for (let t = 0; t < seconds; t += .02) ice.update(.02, floe, from + t); };
  assert.equal(ice.greet(floe.x + 5, floe.z), false);
  assert.equal(ice.greet(floe.x, floe.z), true);
  run(0, 1);
  const wet = floe.birds.filter(b => !b.mesh.visible);
  assert.equal(wet.length, 1, 'one is under water');
  run(1, 2);
  assert.ok(floe.birds.every(b => b.mesh.visible && b.t < 0));
  assert.ok(wet[0].mesh.position.distanceTo(wet[0].home) < .1);
  assert.equal(rings.length, 2, 'a ring when it goes in, a ring when it comes out');
  place.season = 'spring';
  run(3, .1);
  assert.ok(ice.all.every(f => !f.group.visible));
  assert.equal(ice.greet(floe.x, floe.z), false, 'the ice has gone');
});

test('there is no ice before the first winter day', () => {
  const place = island('summer'), ice = floes(place, { add() {} }, -.2);
  ice.update(.02, null, 0);
  assert.equal(ice.all, null);
});
