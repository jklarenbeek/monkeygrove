// Tapping your own monkey: a trick, and afterwards everything stands where it stood.
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Player, PetFollower } from '../src/player.js';
import { touchFriend } from '../src/tricks.js';
import { settings } from '../src/state.js';
import { cancelAllTweens, updateTweens } from '../src/anim.js';

const world = { screenPos: p => ({ x: p.x * 100, y: -p.y * 100 }), camera: new THREE.PerspectiveCamera() }; // looks to the north
function island() {
  const group = new THREE.Group(), cells = [0, 1, 2, 3].map(x => ({ x, walk: true, h: 0 }));
  const place = { group, size: { w: 4, d: 1 }, cellAt: (x, z) => z ? null : cells[x], canWalk: () => true, worldPos: x => new THREE.Vector3(x, 0, 0) };
  const player = new Player(new THREE.Group()), pet = new PetFollower(new THREE.Group());
  player.sfx = false;
  player.setPlace(place, 1, 0);
  pet.setPlace(place, 3, 0);
  let sparks = 0;
  return { world, player, pet, place, particles: { emit() { sparks++; } }, get sparks() { return sparks; } };
}
beforeEach(() => { settings().reduceMotion = false; });
afterEach(cancelAllTweens);

test('three tricks in turn end where they began', () => {
  const game = island(), m = game.player.mesh;
  for (let i = 1; i <= 4; i++) {
    let moved = 0;
    assert.equal(touchFriend(game, 100, -50), true);
    for (let k = 0; k < 24; k++) { updateTweens(50); moved = Math.max(moved, m.position.y); }
    assert.ok(moved > .1, `trick ${i} is seen`);
    assert.deepEqual(m.position.toArray(), [1, 0, 0]);
    assert.deepEqual([m.rotation.x, m.rotation.y, m.rotation.z, m.rotation.order, m.scale.x], [0, 0, 0, 'XYZ', 1]);
    assert.equal(game.player.hopping, false);
    assert.equal(game.sparks, i);
  }
});

test('a scene that changes during a trick finds the monkey upright', () => {
  const game = island(), m = game.player.mesh;
  touchFriend(game, 100, -50);
  updateTweens(200);
  cancelAllTweens();
  game.player.setPlace(game.place, 2, 0);
  assert.deepEqual(m.position.toArray(), [2, 0, 0]);
  assert.deepEqual([m.rotation.x, m.rotation.z, m.userData.rest, game.player.hopping], [0, 0, null, false]);
});

test('a walk that is asked for during a trick follows after it', () => {
  const game = island();
  touchFriend(game, 100, -50);
  game.player.pathTo(3, 0);
  assert.equal(touchFriend(game, 100, -50), false, 'on the way a tap is for the ground');
  for (let k = 0; k < 60; k++) updateTweens(50);
  assert.equal(game.player.x, 3);
});

test('calm motion keeps the feet on the ground, and only the body answers', () => {
  settings().reduceMotion = true;
  const game = island(), m = game.player.mesh;
  assert.equal(touchFriend(game, 200, -50), false, 'beside the body');
  assert.equal(touchFriend(game, 100, -50), true);
  for (let k = 0; k < 12; k++) { updateTweens(40); assert.equal(m.position.y, 0); assert.equal(m.rotation.x, 0); }
  assert.equal(touchFriend(game, 300, -30), true, 'the pet answers too');
  assert.equal(game.pet.celebrating, true);
});
