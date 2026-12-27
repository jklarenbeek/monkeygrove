import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { RESTING, Settle, join } from '../src/settle.js';
import { makeContactShadow } from '../src/blobshadow.js';

const paint = new THREE.MeshLambertMaterial({ vertexColors: true });
function block(x, z, { hex = 0xff8800, geometry } = {}) {
  const geo = geometry || new THREE.BoxGeometry();
  const c = new THREE.Color(hex), n = geo.attributes.position.count;
  if (!geo.attributes.color) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat()), 3));
  const mesh = new THREE.Mesh(geo, paint);
  mesh.position.set(x, .5, z);
  return mesh;
}
function garden(n = 6) {
  const scene = new THREE.Scene(), root = new THREE.Group(), camera = new THREE.OrthographicCamera(-30, 30, 30, -30, .1, 200);
  scene.add(root);
  camera.position.set(30, 30, 30);
  camera.lookAt(0, 0, 0);
  const things = Array.from({ length: n }, (_, i) => block(i * 1.5 + 1, 2));
  root.add(...things);
  const settle = new Settle(root);
  const run = (ms, each) => { for (let t = 0; t < ms; t += 50) { each?.(t); settle.update(50); scene.updateMatrixWorld(); } };
  // What a camera would draw, thing by thing.
  const drawn = () => {
    const list = [];
    scene.traverseVisible(o => { if (o.isMesh && o.layers.test(camera.layers)) list.push(o); });
    return list;
  };
  // Every corner of every triangle on the screen, in no order: the picture.
  const picture = () => drawn().flatMap(({ geometry: { attributes: { position, normal, color }, index }, matrixWorld }) => {
    const v = new THREE.Vector3(), turn = new THREE.Matrix3().getNormalMatrix(matrixWorld), f = w => w.toArray().map(a => (a + 0).toFixed(3).replace('-0.000', '0.000')).join();
    return Array.from({ length: index.count }, (_, i) => index.getX(i)).map(i => [f(v.fromBufferAttribute(position, i).applyMatrix4(matrixWorld)),
      f(v.fromBufferAttribute(normal, i).applyMatrix3(turn).normalize()), f(v.fromBufferAttribute(color, i))].join('|'));
  }).sort();
  return { scene, root, camera, things, settle, run, drawn, picture };
}

test('things at rest become one shape and the picture stays the same', () => {
  const g = garden();
  g.things[2].rotation.set(.3, .7, .1);
  g.things[3].scale.set(1, 3, .5);
  const hut = new THREE.Group();
  hut.position.set(3, 0, 4);
  hut.rotation.y = 1;
  hut.add(block(1, 1), block(2, 1));
  g.root.add(hut);
  g.scene.updateMatrixWorld();
  const before = g.picture();
  assert.equal(g.drawn().length, 8);
  g.run(4000);
  assert.equal(g.drawn().length, 1);
  assert.deepEqual(g.picture(), before);
});

test('whoever moves, hides, leaves or changes is drawn apart again, and the rest joins without it', () => {
  const change = {
    moves: o => { o.position.y = 3; }, turns: o => { o.rotation.y = 1; }, grows: o => { o.scale.y = 2; }, hides: o => { o.visible = false; }, leaves: o => { o.removeFromParent(); },
    blooms: o => { o.geometry = block(0, 0, { hex: 0x00ff00 }).geometry; }, dyed: o => { o.geometry.attributes.color.setX(0, .1); o.geometry.attributes.color.needsUpdate = true; },
    glows: o => { o.layers.enable(11); },
  };
  for (const [name, act] of Object.entries(change)) {
    const g = garden();
    g.run(4000);
    act(g.things[1]);
    g.scene.updateMatrixWorld();
    g.run(150);
    const shown = g.drawn(), rest = g.things.filter((_, i) => i !== 1);
    assert.ok(rest.every(o => shown.includes(o)), name);
    assert.equal(shown.includes(g.things[1]), !['hides', 'leaves'].includes(name), name);
    const now = g.picture();
    g.run(5000);
    assert.ok(g.drawn().length <= 2, name);
    assert.deepEqual(g.picture(), now, name);
  }
});

test('a thing moves along when what carries it moves', () => {
  const g = garden(4), cart = new THREE.Group(), load = [block(1, 1), block(2, 1)];
  cart.add(...load);
  g.root.add(cart);
  g.run(4000);
  assert.ok(load.every(o => o.layers.mask === 1 << RESTING));
  cart.position.x = 5;
  g.scene.updateMatrixWorld();
  g.run(150);
  assert.ok(load.every(o => o.layers.mask === 1));
  assert.equal(load[0].matrixWorld.elements[12], 6);
});

test('a hidden house takes its walls along, and shows them again', () => {
  const g = garden(4), house = new THREE.Group();
  house.add(block(3, 3), block(4, 3));
  g.root.add(house);
  g.run(4000);
  house.visible = false;
  g.run(100);
  assert.equal(g.drawn().filter(o => o.parent === house).length, 0);
  g.run(4000);
  assert.equal(g.picture().length, 4 * 36);
  house.visible = true;
  g.run(4000);
  assert.equal(g.picture().length, 6 * 36);
});

test('somebody who breathes, glass and labels are never joined', () => {
  const g = garden(3), friend = new THREE.Group(), glass = block(1, 5);
  friend.userData.alive = true;
  friend.add(block(4, 4));
  glass.material = paint.clone();
  glass.material.transparent = true;
  const swaying = block(2, 6);
  g.root.add(friend, glass, swaying);
  g.run(9000, t => { swaying.rotation.z = Math.sin(t / 300); });
  const shown = g.drawn();
  for (const o of [friend.children[0], glass, swaying]) assert.ok(shown.includes(o));
  assert.equal(shown.length, 4);
});

test('a joined thing can still be tapped, and an island that is left gives everything back', () => {
  const g = garden();
  g.run(4000);
  const finger = new THREE.Raycaster(new THREE.Vector3(g.things[2].position.x, 9, 2), new THREE.Vector3(0, -1, 0));
  finger.layers.enable(RESTING);
  assert.equal(finger.intersectObjects(g.things, true)[0].object, g.things[2]);
  g.settle.dispose();
  assert.ok(g.things.every(o => o.layers.mask === 1));
  assert.equal(g.root.children.length, g.things.length);
});

test('neighbourhoods stay apart, so what is out of view is skipped', () => {
  const g = garden(2), far = [block(40, 40), block(41, 40)];
  g.root.add(...far);
  g.run(5000);
  assert.equal(g.drawn().length, 2);
  assert.ok(g.drawn().every(o => o.geometry.boundingSphere.radius < 5));
  assert.equal(join(g.things).attributes.position.count, 48);
});

test('the soft shadows on the ground become one shape per strength, and one that moves comes loose', () => {
  const root = new THREE.Group(), settle = new Settle(root), at = [[0, 0], [3, 40], [-50, 2], [8, 8]];
  const spots = at.map(([x, z], i) => { const m = makeContactShadow({ radius: .3 + i * .1, opacity: i === 3 ? .18 : .28 }); m.position.set(x, .02, z); root.add(m); return m; });
  const other = makeContactShadow({ radius: .5, opacity: .18 }), walker = makeContactShadow({ moves: true });
  root.add(other, walker);
  const run = (ms) => { for (let t = 0; t < ms; t += 20) { root.updateMatrixWorld(true); settle.update(20); } };
  run(4000);
  assert.deepEqual(settle.joined.map(j => j.things.length).sort(), [2, 3]);
  assert.equal(walker.layers.mask, 1);
  const { mesh } = settle.joined.find(j => j.things.length === 3), { position, uv } = mesh.geometry.attributes;
  assert.deepEqual([position.count, uv.count, mesh.geometry.index.count, mesh.renderOrder, mesh.material], [12, 12, 18, -1, spots[0].material]);
  // Flat on the ground, each at its own size.
  for (let i = 0; i < 12; i++) assert.ok(Math.abs(position.getY(i) - .02) < 1e-6);
  const wide = [0, 1, 2].map(n => Math.max(...[0, 1, 2, 3].map(i => position.getX(n * 4 + i))) - Math.min(...[0, 1, 2, 3].map(i => position.getX(n * 4 + i))));
  assert.deepEqual(wide.map(w => +w.toFixed(3)).sort(), [.6, .8, 1]);
  spots[1].position.x += 1;
  run(500);
  assert.equal(spots[1].layers.mask, 1);
  run(4000);
  assert.deepEqual(settle.joined.map(j => j.things.length).sort(), [2, 2]);
  settle.dispose();
  for (const m of [...spots, other]) assert.equal(m.layers.mask, 1);
});
