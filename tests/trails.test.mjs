// The trail behind a hopping explorer: every kind falls, rises or twinkles, and clears up after itself.
import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TRAILS } from '../src/models.js';
import { Trail } from '../src/trails.js';

const eye = new THREE.Quaternion(), at = new THREE.Vector3(2, .5, 3);
const heights = trail => trail.bits.filter(Boolean).map(b => b.y);

test('every trail of the shop has a picture, three colours and a way to move', () => {
  for (const { id, art, colors, way } of TRAILS) {
    assert.ok(art.every(row => row.length === art[0].length && /^[.#]+$/.test(row)), id);
    assert.equal(new Set(colors).size, 3, id);
    assert.ok(['flutter', 'rise', 'twinkle'].includes(way), id);
  }
});

test('petals come to rest on the ground, bubbles rise, and nothing stays behind', () => {
  for (const { id, way } of TRAILS) {
    const place = { group: new THREE.Group() }, trail = new Trail(place, id);
    for (let i = 0; i < 10; i++) { trail.follow(90, at, .45, false); trail.update(16, eye); }
    assert.equal(trail.bits.filter(Boolean).length, 10, id);
    assert.equal(trail.mesh.visible, true);
    const before = Math.max(...heights(trail));
    for (let i = 0; i < 50; i++) trail.update(20, eye);
    if (way === 'rise') assert.ok(Math.max(...heights(trail)) > before);
    for (let i = 0; i < 45; i++) trail.update(20, eye);
    if (way === 'flutter') {
      assert.equal(heights(trail).length, 10);
      assert.ok(heights(trail).every(y => y > .45 && y < .6), 'on the ground, not in it');
    }
    for (let i = 0; i < 100; i++) trail.update(30, eye);
    assert.equal(trail.mesh.visible, false, id);
    trail.remove();
    assert.equal(place.group.children.length, 0);
  }
});

test('on the board of a lesson a petal is gone before anybody counts it', () => {
  const trail = new Trail({ group: new THREE.Group() }, 'petal');
  trail.follow(90, at, 0, true);
  for (let i = 0; i < 40; i++) trail.update(20, eye);
  assert.equal(trail.bits.filter(Boolean).length, 0);
});

test('a long walk never needs more than its forty pieces', () => {
  vi.spyOn(Math, 'random').mockReturnValue(.5);
  const trail = new Trail({ group: new THREE.Group() }, 'grove');
  for (let i = 0; i < 300; i++) { trail.follow(90, at, 0, false); trail.update(16, eye); }
  assert.ok(trail.bits.length <= 40);
  assert.equal(trail.alive, trail.bits.filter(Boolean).length);
  vi.restoreAllMocks();
});
