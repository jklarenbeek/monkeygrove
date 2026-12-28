import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Hops, does, find, near } from '../src/villages/touch.js';

const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, .1, 100);
camera.position.z = 50;
camera.updateMatrixWorld();
const block = (parent, x, y, z) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
};
const scene = new THREE.Scene(), house = does(new THREE.Group(), 'letter'), pal = new THREE.Group(), whale = new THREE.Group();
pal.userData.alive = true;
whale.userData.plays = 'splash';
scene.add(house, pal, whale);
block(house, -3, 0, 0);
block(house, 0, 0, 0);
block(pal, 0, 0, 3);
block(whale, 3, 0, 0);
block(scene, -3, 3, -20);
scene.updateMatrixWorld(true);
const at = (x, y) => find({ scene, camera }, 500 + x * 100, 500 - y * 100, 1000, 1000);

test('a house gives its button, a friend in front of it comes first, the sky gives nothing', () => {
  assert.deepEqual(at(-3, 0), { does: 'letter' });
  assert.deepEqual(at(0, 0), { pal });
  assert.deepEqual(at(3, 0), { plays: 'splash' });
  assert.equal(at(-3, 3), null);
  assert.equal(at(4, 4), null);
});

test('a finger just beside a friend counts, just beside a house it does not', () => {
  const by = (x, y) => near({ scene, camera }, 500 + x * 100, 500 - y * 100, 1000, 1000);
  assert.deepEqual(by(0, .58), { pal });
  assert.equal(by(0, .7), null);
  assert.equal(by(-3, .58), null);
  assert.deepEqual(by(-3, .4), { does: 'letter' });
});

test('the shops are one drawing, so the place of the finger tells which', () => {
  const root = new THREE.Group(), one = new THREE.Scene();
  one.add(root);
  block(root, 2, 1, 0);
  one.updateMatrixWorld(true);
  const street = { root, door: p => ({ does: p.x > 1 ? 'pizzeria' : 'bakery' }) };
  assert.deepEqual(find({ scene: one, camera, street }, 700, 400, 1000, 1000), { does: 'pizzeria' });
});

test('a hop leaves no trace, whether the scene moves the friend or not', () => {
  for (const calm of [false, true]) for (const moves of [false, true]) {
    const friend = new THREE.Group(), hops = new Hops();
    friend.position.y = .3;
    friend.rotation.y = .2;
    friend.scale.setScalar(.8);
    friend.userData.headH = 2;
    assert(hops.add(friend));
    assert.equal(hops.add(friend), false, 'one hop at a time');
    let high = 0;
    for (let i = 0; i < 60; i++) {
      hops.rest();
      if (moves) { friend.position.y = .3; friend.rotation.y = .2; friend.scale.y = .8; }
      hops.update(.02, calm);
      high = Math.max(high, friend.position.y);
    }
    assert.equal(high > .9, !calm);
    assert(Math.abs(friend.position.y - .3) < 1e-9 && Math.abs(friend.rotation.y - .2) < 1e-9);
    assert(friend.scale.toArray().every(s => Math.abs(s - .8) < 1e-9));
    assert.equal(hops.all.size, 0);
  }
});
