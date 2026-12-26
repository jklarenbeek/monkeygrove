import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { SIGHTS } from '../src/chamber/land.js';
import { plantSight } from '../src/chamber/sights.js';

const ground = theme => {
  const place = { theme, group: new THREE.Group(), reactors: [], worldPos: (x, z) => new THREE.Vector3(x, .4, z), addReactor(r) { this.reactors.push(r); return r; } };
  place.cells = Array.from({ length: 5 }, (_, z) => Array.from({ length: 5 }, (_, x) => (x && z && x < 4 && z < 4 ? { wild: { h: 1, sight: true } } : null)));
  return place;
};

test('every lesson world has a sight of its own that fits on its nine tiles', () => {
  const shapes = new Set();
  for (const theme of SIGHTS) {
    const place = ground(theme), mesh = plantSight(place), box = new THREE.Box3().setFromObject(mesh), size = box.getSize(new THREE.Vector3());
    assert.deepEqual([mesh.position.x, mesh.position.z], [2, 2], 'in the middle of its ground');
    assert.ok(size.x < 3.7 && size.z < 3.7, `${theme} ${size.x} ${size.z}`);
    assert.ok(size.y > 2 && size.y < 3.8);
    assert.ok(mesh.geometry.index.count / 3 < 4500, 'light enough for a slow device');
    shapes.add(mesh.geometry);
  }
  assert.equal(shapes.size, SIGHTS.length);
  assert.equal(plantSight({ ...ground('tide'), cells: [[null]] }), null, 'a film without the land has none');
});

test('the sight is glad with a right answer and stands still again', () => {
  const place = ground('tide'), mesh = plantSight(place), [joy] = place.reactors;
  const before = [mesh.scale.y, mesh.rotation.x];
  joy.react('wrong-answer');
  joy.update(50);
  assert.equal(place.group.children.length, 1, 'nothing happens after a wrong answer');
  joy.react('correct-answer');
  joy.update(50);
  const flight = place.group.children[1];
  assert.ok(flight.visible);
  assert.notEqual(mesh.scale.y, before[0]);
  for (let i = 0; i < 80; i++) joy.update(50);
  assert.deepEqual([mesh.scale.y, mesh.rotation.x], before);
  assert.equal(flight.visible, false);
  joy.react('build-complete');
  joy.update(50);
  assert.equal(place.group.children.length, 2, 'the same gifts fly again');
});
