import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Nearby } from '../src/nearby.js';

function meadow(n) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), n * n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n * n; i++) mesh.setMatrixAt(i, m.makeTranslation(i % n - n / 2, 0, Math.floor(i / n) - n / 2));
  return mesh;
}
const world = () => {
  const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, .1, 200), target = new THREE.Vector3();
  const look = (x, z) => { target.set(x, 0, z); camera.position.set(x + 20, 20, z + 20); camera.lookAt(target); };
  look(0, 0);
  return { camera, target, look };
};
const spots = ({ mesh }) => Array.from({ length: mesh.count }, (_, i) => {
  const a = mesh.instanceMatrix.array;
  return a[i * 16 + 12] + ',' + a[i * 16 + 14];
});
const seen = ({ camera }, n) => {
  camera.updateMatrixWorld();
  const list = [], p = new THREE.Vector3();
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
    p.set(x - n / 2, 0, z - n / 2).project(camera);
    if (Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1) list.push((x - n / 2) + ',' + (z - n / 2));
  }
  return list;
};

test('everything in the picture is drawn, wherever the camera travels, and most of the rest is not', () => {
  const w = world(), near = new Nearby(w), mesh = meadow(60);
  near.add(mesh);
  assert.equal(mesh.count, 3600, 'complete until a camera looks');
  for (let step = 0; step <= 80; step++) {
    w.look(step * .25, -step * .1);
    near.update();
    const drawn = new Set(spots({ mesh }));
    assert.ok(seen(w, 60).every(s => drawn.has(s)), `step ${step}`);
    assert.ok(mesh.count < 700, `${mesh.count} drawn`);
  }
});

test('a closer or a wider view gathers again, and standing still costs nothing', () => {
  const w = world(), near = new Nearby(w), mesh = meadow(60);
  near.add(mesh);
  near.update();
  const { count } = mesh;
  mesh.instanceMatrix.version = 0;
  near.update();
  assert.equal(mesh.instanceMatrix.version, 0, 'nothing is sent again');
  Object.assign(w.camera, { left: -12, right: 12, top: 12, bottom: -12 });
  w.camera.updateProjectionMatrix();
  near.update();
  assert.ok(mesh.count > count * 3);
  const drawn = new Set(spots({ mesh }));
  assert.ok(seen(w, 60).every(s => drawn.has(s)));
});

test('plants that grew are kept at their new size', () => {
  const w = world(), near = new Nearby(w), mesh = meadow(20);
  near.add(mesh);
  near.update();
  mesh.count = 400;
  const m = new THREE.Matrix4();
  for (let i = 0; i < 400; i++) mesh.setMatrixAt(i, m.makeScale(3, 3, 3).setPosition(i % 20 - 10, 0, Math.floor(i / 20) - 10));
  near.add(mesh);
  near.update();
  assert.equal(near.fields.length, 1);
  assert.equal(mesh.instanceMatrix.array[0], 3);
});

test('a mown lawn stays bare, also after the plants were laid out again', () => {
  const w = world(), near = new Nearby(w), mesh = meadow(20), first = mesh.instanceMatrix.array.slice(), bare = () => spots({ mesh }).every(s => Math.hypot(...s.split(',').map(Number)) >= 1.5);
  near.add(mesh);
  near.update();
  const before = mesh.count;
  near.mow({ x: 0, z: 0 }, 1.5);
  near.update();
  assert.equal(before - mesh.count, 9);
  assert.ok(bare());
  mesh.instanceMatrix.array.set(first);
  near.add(mesh);
  near.update();
  assert.equal(before - mesh.count, 9);
  assert.ok(bare());
});
