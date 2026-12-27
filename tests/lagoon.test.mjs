import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { sculptor } from '../src/grove/sculptor.js';
import { route, shallow } from '../src/villages/lagoon.js';

const isles = (...spots) => spots.map(([x, y]) => new THREE.Vector3(x, y, 0));

test('the dotted line follows the islands, and the bottle stays on it', () => {
  const scene = new THREE.Scene(), way = route(sculptor(), scene), dots = scene.children.find(c => c.isInstancedMesh), post = scene.children.find(c => c.isGroup);
  way.lay(isles([-5, 11], [5, 0], [-5, -11]), false);
  assert(dots.visible && dots.count > 12 && dots.count <= 52);
  for (let t = 0; t < 60; t += .5) {
    way.move(t, false);
    assert(Math.abs(post.position.x) < 5.5 && post.position.y < 9 && post.position.y > -8, `${t}`);
  }
  way.move(0, true);
  const still = post.position.clone();
  way.move(9, true);
  assert.deepEqual(post.position, still, 'calm motion');
  way.dispose();
});

test('side by side, or without room between them, there is no line and no bottle', () => {
  const scene = new THREE.Scene(), way = route(sculptor(), scene), [dots, post] = [scene.children.find(c => c.isInstancedMesh), scene.children.find(c => c.isGroup)];
  for (const [spots, wide] of [[isles([-10, 0], [0, 0], [10, 0]), true], [isles([-5, 6], [5, 0], [-5, -6]), false]]) {
    way.lay(spots, wide);
    way.move(3, false);
    assert.equal(dots.visible || post.visible, false);
  }
});

test('the shallow water is wider than its island', () => {
  const art = sculptor(), group = new THREE.Group(), mesh = shallow(art, group, 9.4, 4.4);
  mesh.geometry.computeBoundingBox();
  const { min, max } = mesh.geometry.boundingBox;
  assert(max.x - min.x > 10 && max.x - min.x < 14 && max.z > 3 && max.y < -.8);
});
