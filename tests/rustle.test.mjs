// A tap on a tree shakes it, and afterwards the wood stands as it stood.
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { rustle } from '../src/rustle.js';
import { InputController } from '../src/input.js';
import { settings } from '../src/state.js';
import { cancelAllTweens, updateTweens } from '../src/anim.js';

// Two trees of three layers: one at 0, one at 4. The camera looks to the north.
function wood(at = [0, 4]) {
  const geometry = new THREE.BoxGeometry(1, 3, 1).translate(0, 1.5, 0), n = geometry.attributes.position.count;
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(.5), 3));
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), at.length), group = new THREE.Group();
  at.forEach((x, i) => mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, 0)));
  group.add(mesh);
  const world = { screenPos: p => ({ x: 200 + p.x * 30, y: 300 - p.y * 30 }), camera: new THREE.PerspectiveCamera() };
  return { world, mesh, place: { group, woods: { trees: [{ mesh, layers: 3 }] } } };
}
const run = ms => { for (let t = 0; t < ms; t += 50) updateTweens(50); };
beforeEach(() => { settings().reduceMotion = false; });
afterEach(cancelAllTweens);

test('only the tree under the finger shakes, and it ends where it began', () => {
  const game = wood(), before = [...game.mesh.instanceMatrix.array];
  assert.equal(rustle(game, 200, 245), true);
  run(100);
  const during = [...game.mesh.instanceMatrix.array];
  assert.notDeepEqual(during.slice(0, 16), before.slice(0, 16));
  assert.deepEqual(during.slice(16), before.slice(16));
  assert.equal(rustle(game, 200, 245), false, 'one shake at a time');
  run(3000);
  assert.deepEqual([...game.mesh.instanceMatrix.array], before);
  assert.equal(game.place.group.children.length, 1, 'leaves and bird are gone');
  assert.equal(rustle(game, 200, 245), true, 'and again');
});

test('beside a tree, or on a place without a wood, nothing happens', () => {
  const game = wood();
  assert.equal(rustle(game, 260, 245), false);
  assert.equal(rustle({ ...game, place: { group: game.place.group } }, 200, 245), false);
  assert.equal(game.place.group.children.length, 1);
});

test('calm motion: a few leaves, no shaking and no bird', () => {
  settings().reduceMotion = true;
  const game = wood(), before = [...game.mesh.instanceMatrix.array];
  assert.equal(rustle(game, 200, 245), true);
  run(200);
  assert.deepEqual([...game.mesh.instanceMatrix.array], before);
  assert.deepEqual(game.place.group.children.slice(1).map(x => x.count), [5]);
});

test('on Low a finger on the sea draws one ring, and none on land', () => {
  const group = new THREE.Group(), at = { x: 9, z: 9 };
  const place = { group, size: { w: 6, d: 6 }, charm: { update() {} }, cellAt: (x, z) => x < 6 && z < 6 ? {} : null };
  const touch = () => InputController.prototype._touchSea.call({ game: { place, world: { groundPoint: () => at } } }, 10, 10);
  touch();
  assert.equal(group.children.length, 1);
  run(1100);
  assert.equal(group.children.length, 0);
  at.x = at.z = 0;
  touch();
  assert.equal(group.children.length, 0);
});
