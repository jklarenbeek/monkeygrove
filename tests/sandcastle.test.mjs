import { beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';

const heard = [];
vi.mock('../src/audio.js', () => ({ audio: { note: n => heard.push(n), sfx() {} } }));
const { sandcastle, castleModel, FIRST, LAST } = await import('../src/sandcastle.js');

let place, at, things, castle;
beforeEach(() => {
  heard.length = 0;
  at = { x: 5, z: 5 };
  things = [];
  place = { group: new THREE.Group(), worldPos: (x, z) => new THREE.Vector3(x, 0, z), playerAt: () => at, mayBoard: () => true, addEntity: e => things.push(e) };
  castle = sandcastle(place, 20, 20);
});
const run = seconds => { for (let i = 0; i < seconds * 20; i++) things.forEach(t => t.update(50)); };
// One step of the world is a hundred points on the screen.
const world = { screenPos: v => ({ x: (v.x - v.z) * 100, y: (v.x + v.z) * 50 - v.y * 100 }) };
const finger = [0, 1980];
const count = n => castleModel(n).layers.flat().join('').replaceAll('.', '').length;

test('every addition makes it larger, and what stood there stays', () => {
  for (let n = FIRST + 1; n <= LAST; n++) {
    assert.notDeepEqual(castleModel(n), castleModel(n - 1), String(n));
    assert(count(n) >= count(n - 1), String(n));
  }
});

test('coming to stand beside it adds something, once for every time', () => {
  run(1);
  assert.equal(castle.step, FIRST);
  at = { x: 21, z: 20 };
  run(2);
  assert.equal(castle.step, FIRST + 1);
  at = { x: 23, z: 20 };
  run(.2);
  at = { x: 21, z: 21 };
  run(.2);
  assert.equal(castle.step, FIRST + 2);
});

test('a finger adds to it from close by only, and the explorer looks at it', () => {
  assert.equal(castle.touch({ world }, ...finger), false);
  at = { x: 22, z: 20 };
  const player = { x: 22, z: 20, face(dx, dz) { this.looks = [dx, dz]; } };
  assert.equal(castle.touch({ world, player }, 900, 1980), false);
  for (let n = FIRST + 1; n <= LAST; n++) {
    assert.equal(castle.touch({ world, player }, ...finger), true);
    assert.equal(castle.step, n);
  }
  assert.deepEqual(player.looks, [-1, 0]);
  heard.length = 0;
  assert.equal(castle.touch({ world, player }, ...finger), true);
  assert.equal(castle.step, LAST);
  assert.equal(heard.length, 4, 'a finished castle sings');
});

test('the sea takes it back only after the explorer has gone', () => {
  at = { x: 22, z: 20 };
  castle.add();
  run(20);
  assert.equal(castle.step, FIRST + 1);
  at = { x: 5, z: 5 };
  run(3);
  assert.equal(castle.step, FIRST + 1);
  run(5);
  assert.equal(castle.step, FIRST);
  assert.equal(castle.group.children.length, 2, 'one castle and one bucket');
});
