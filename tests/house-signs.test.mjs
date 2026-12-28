// The two signs in a beach house lead where they say.
import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
vi.mock('../src/entities.js', async real => ({ ...await real(), makeTextSprite: text => Object.assign(new THREE.Sprite(), { text }) }));
const { Room } = await import('../src/houses/rooms.js');
const { Place } = await import('../src/chamber/place.js');

test('a finger on a sign means the game table or the door, also after another language is chosen', () => {
  const room = { mid: { x: 5, z: 4 }, door: { x: 5, z: 8 }, group: new THREE.Group(), world: { pickables: [] },
    worldPos: (x, z, y = 0) => new THREE.Vector3(x, y, z), registerPickable: Place.prototype.registerPickable, unregisterPickable: Place.prototype.unregisterPickable };
  Room.prototype.signs.call(room);
  room.refreshLanguage();
  assert.equal(room.world.pickables.length, 2, 'the old signs are gone');
  assert.deepEqual(room.labels.map(s => s.userData.pickCell), [{ x: 5, z: 2 }, { x: 5, z: 8 }]);
  // Whoever stands on the mat, or behind it, is not hidden: the sign hangs nearer to the viewer.
  const out = room.labels[1].position;
  assert.ok(out.x + out.z > room.door.x + room.door.z + 1);
  // Out of sight, it takes no taps either.
  const camera = new THREE.OrthographicCamera(-9, 9, 9, -9, .1, 99), ray = new THREE.Raycaster(), sign = room.labels[0], hits = () => { const all = []; sign.raycast(ray, all); return all.length; };
  camera.position.copy(sign.position).add(new THREE.Vector3(0, 0, 9));
  camera.updateMatrixWorld();
  room.group.updateMatrixWorld(true);
  ray.setFromCamera(new THREE.Vector2(0, 0), camera);
  assert.equal(hits(), 1);
  sign.visible = false;
  assert.equal(hits(), 0);
});
