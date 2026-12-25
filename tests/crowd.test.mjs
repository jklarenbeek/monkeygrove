import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Crowd, reach } from '../src/crowd.js';
import { RESTING } from '../src/settle.js';

const block = (x, z, size = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(size, size, size)); m.position.set(x, 0, z); return m; };
function island(...things) {
  const scene = new THREE.Scene(), root = new THREE.Group(), camera = new THREE.OrthographicCamera(-4, 4, 8, -8, .1, 200);
  scene.add(root);
  root.add(...things);
  const crowd = new Crowd(root);
  const at = (x, z) => { camera.position.set(x + 30, 34, z + 30); camera.lookAt(x, 0, z); };
  at(0, 0);
  const seen = () => { let list; crowd.draw(camera, () => { scene.updateMatrixWorld(); list = [...root.children]; }); return list; };
  return { scene, root, camera, crowd, at, seen };
}

test('only whoever can be seen is in the list, and only while drawing', () => {
  const near = block(1, 1), far = block(40, -40), edge = block(5, -5), rest = block(2, 1);
  rest.layers.set(RESTING);
  const { root, seen } = island(near, far, edge, rest), whole = [near, far, edge, rest];
  assert.deepEqual(seen(), [near, edge]);
  assert.deepEqual(root.children, whole);
  assert(root.children.every(o => o.parent === root));
});

test('a thing that is set free from its joined shape is drawn at once', () => {
  const stone = block(40, -40), { at, seen } = island(stone, ...Array.from({ length: 60 }, () => block(0, 0)));
  assert(!seen().includes(stone));
  stone.layers.set(RESTING);
  at(39, -41);
  seen();
  stone.layers.set(0);
  assert(seen().includes(stone));
});

test('the list is whole again when drawing fails', () => {
  const { root, crowd, camera } = island(block(0, 0), block(50, 0));
  assert.throws(() => crowd.draw(camera, () => { throw new Error('lost'); }), /lost/);
  assert.equal(root.children.length, 2);
});

test('a camera that jumps sees the new place in the very first picture', () => {
  const here = block(0, 0), there = block(40, 40), { at, seen, camera } = island(here, there);
  assert.deepEqual(seen(), [here]);
  at(40, 40);
  assert.deepEqual(seen(), [there]);
  camera.zoom = .1;
  camera.updateProjectionMatrix();
  assert.deepEqual(seen(), [here, there]);
});

test('somebody who walks towards the view is there before the edge of it', () => {
  const walker = block(30, -30), others = Array.from({ length: 200 }, (_, i) => block(-60 - i, 0)), { seen, camera } = island(walker, ...others);
  assert(!seen().includes(walker));
  const p = new THREE.Vector3();
  for (let i = 0; i < 600; i++) {
    walker.position.x -= .05;
    walker.position.z += .05;
    const list = seen(), at = p.copy(walker.position).project(camera);
    if (Math.abs(at.x) < 1.2) assert(list.includes(walker), `picture ${i}`);
    if (list.includes(walker)) assert.equal(walker.matrixWorld.elements[12], walker.position.x);
  }
  assert(seen().includes(walker));
});

test('size counts: a tower, what it carries, and what still has to grow', () => {
  const tower = block(20, -20, 60), carrier = new THREE.Group(), seed = block(40, 0), sun = new THREE.PointLight();
  carrier.position.set(30, 0, -30);
  const { root, seen } = island(tower, carrier, seed, sun);
  sun.position.set(90, 0, 0);
  seed.scale.setScalar(.001);
  assert(seen().includes(tower));
  assert(!seen().includes(carrier));
  carrier.add(block(-30, 30));
  for (let i = 0; i < 12; i++) seen();
  assert(seen().includes(carrier), 'it got something that stands in view');
  assert(seen().includes(sun), 'light reaches everywhere');
  assert(seen().includes(seed));
  seed.scale.setScalar(1);
  for (let i = 0; i < 12; i++) seen();
  assert(!seen().includes(seed));
  root.remove(tower);
  assert(!seen().includes(tower));
  assert(Math.abs(reach(block(5, 5, 2)) - Math.sqrt(3)) < 1e-6);
});

test('a joined shape has its place in its corners', () => {
  const shape = (x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry().translate(x, 0, z)); m.matrixAutoUpdate = false; return m; };
  const here = shape(1, 0), there = shape(50, -50), { seen } = island(here, there);
  assert.deepEqual(seen(), [here]);
});
