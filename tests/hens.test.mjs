import { beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';

const heard = [];
let calm = false;
vi.mock('../src/audio.js', () => ({ audio: { note: n => heard.push(n), sfx: n => heard.push(n) } }));
vi.mock('../src/a11y.js', () => ({ reducedMotion: () => calm }));
const { Hens, BROOD } = await import('../src/farm/hens.js');

// One step of the world is a hundred points on the screen.
const world = { camera: {}, screenPos: v => ({ x: (v.x - v.z) * 100, y: (v.x + v.z) * 50 - v.y * 100 }) };
const art = { batch: group => ({ box() {}, finish() { group.add(new THREE.Mesh(new THREE.BufferGeometry())); } }) };
let place, hens, seed;
beforeEach(() => {
  heard.length = 0;
  calm = false;
  seed = 4711;
  place = { group: new THREE.Group(), worldPos: (x, z) => new THREE.Vector3(x, 0, z) };
  hens = new Hens(place, art, [[4, 4, 1], [9, 4, 2]], { random: () => (seed = seed * 16807 % 2147483647) / 2147483647, free: (x, z) => x > 0 && x < 13 && z > 2 && z < 6 });
});
const run = seconds => { for (let i = 0; i < seconds * 20; i++) hens.update(50); };
const tap = (mesh, up = 31) => { const { x, y } = world.screenPos(mesh.position); return hens.touch({ world }, x, y - up); };

test('a hen lays three eggs, a tapped egg gives a chick, and the chicks walk behind her', () => {
  const [one] = hens.flock;
  for (let i = 1; i <= BROOD; i++) {
    assert.equal(tap(one.mesh), true);
    assert.equal(one.eggs.length, i);
    run(1.5);
  }
  tap(one.mesh);
  assert.equal(one.eggs.length, BROOD, 'no more than that');
  run(1.5);
  while (one.eggs.length) {
    const left = one.eggs.length;
    assert.equal(tap(one.eggs[0].mesh, 12), true);
    hens.update(1000);
    assert.equal(one.eggs.length, left - 1);
  }
  assert.equal(one.chicks.length, BROOD);
  assert.equal(hens.flock[1].eggs.length + hens.flock[1].chicks.length, 0);
  run(12);
  const last = one.chicks.at(-1).mesh.position;
  assert(last.distanceTo(one.mesh.position) < 2.2, 'they keep up');
  assert(heard.filter(n => typeof n === 'number').length >= BROOD);
});

test('they stay on their own ground, near home, and never two on a tile', () => {
  for (let i = 0; i < 400; i++) {
    run(.5);
    const [a, b] = hens.flock;
    for (const { cell, home } of [a, b]) {
      assert(cell.z > 2 && cell.z < 6);
      assert(Math.abs(cell.x - home.x) <= 3);
    }
    assert(a.cell.x !== b.cell.x || a.cell.z !== b.cell.z);
  }
});

test('with calm motion and after dark nobody strolls, and a touch still gives an egg', () => {
  const [one] = hens.flock, before = one.mesh.position.clone();
  calm = true;
  run(20);
  assert.deepEqual(one.mesh.position, before);
  calm = false;
  place.lamp = 1;
  run(20);
  assert.equal(one.mesh.position.x, before.x);
  assert(one.mesh.position.y < before.y, 'she sits');
  for (let i = 1; i <= BROOD; i++) {
    assert.equal(tap(one.mesh), true);
    assert.equal(one.eggs.length, i);
    run(1);
  }
  const spots = [one.mesh, ...one.eggs.map(e => e.mesh)].map(m => m.position);
  for (const a of spots) for (const b of spots) assert(a === b || Math.hypot(a.x - b.x, a.z - b.z) > .28, 'every egg lies in view');
});

test('a finger beside them is for somebody else', () => {
  assert.equal(hens.touch({ world }, 2000, 2000), false);
  assert.equal(heard.length, 0);
});
