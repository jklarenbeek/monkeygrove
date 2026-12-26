import { afterEach, test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mouths, smoke } from '../src/smoke.js';
import { settings } from '../src/state.js';

afterEach(() => { settings().reduceMotion = false; });

function village() {
  const group = new THREE.Group(), house = new THREE.Group(), walls = new THREE.Mesh(), camp = new THREE.Mesh();
  group.position.set(100, 0, 0);
  house.position.set(3, 0, 2);
  house.scale.setScalar(.5);
  walls.puffs = [[0, 2, 0]];
  camp.embers = [[1, .6, 3]];
  house.add(walls);
  group.add(house, camp);
  return { group };
}

test('smoke starts at the mouth of each chimney, wherever its house stands', () => {
  const found = mouths(village().group);
  assert.deepEqual(found.map(({ at, fire }) => [...at.toArray().map(n => +n.toFixed(4)), fire]), [[3, 1, 2, 0], [1, .6, 3, 1]]);
});

test('all plumes are one shape, and calm motion shows none', () => {
  const place = village(), before = place.group.children.length, plumes = smoke(place);
  assert.equal(place.group.children.length, before + 1);
  assert.equal(plumes.mesh.geometry.instanceCount, 15);
  plumes.update(1, 0);
  assert.equal(plumes.mesh.visible, true);
  settings().reduceMotion = true;
  plumes.update(2, 1);
  assert.equal(plumes.mesh.visible, false);
  assert.equal(smoke({ group: new THREE.Group() }), null);
});
