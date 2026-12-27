import { afterEach, test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { umbrellas } from '../src/umbrella.js';
import { settings } from '../src/state.js';

const body = (high, scale = 1) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(.5, high, .5).translate(0, high / 2, 0))); g.scale.setScalar(scale); return g; };
const stage = () => {
  const player = { mesh: body(1), headH: 1 }, pet = { mesh: body(.45) }, place = { routine: { weather: 'clear' }, heroes: () => [player, pet] }, leaves = umbrellas(place);
  return { player, pet, place, leaves, run: (secs) => { for (let t = 0; t < secs; t += .02) leaves.update(.02); }, held: () => [player, pet].map(w => w.mesh.children.length - 1) };
};
afterEach(() => { settings().reduceMotion = false; });

test('with the first drops both get a leaf overhead, and when it is dry it is gone', () => {
  const { player, pet, place, run, held, leaves } = stage();
  run(1);
  assert.deepEqual(held(), [0, 0]);
  place.routine = { weather: 'rain' };
  run(.1);
  const small = player.mesh.children[1].scale.x;
  run(1);
  assert.deepEqual(held(), [1, 1]);
  assert.ok(player.mesh.children[1].scale.x > small * 1.5);
  for (const who of [player, pet]) {
    const leaf = new THREE.Box3().setFromObject(who.mesh.children[1]), head = who === player ? 1 : .45;
    assert.ok(leaf.max.y > head + .1 && leaf.max.y < head + .45, `above the head: ${leaf.max.y}`);
  }
  place.routine = { weather: 'clear' };
  run(1);
  assert.deepEqual(held(), [0, 0]);
  assert.deepEqual(leaves.held, [null, null]);
});

test('not on board and not while carrying; a high hat fits below it, and another dress gets a new one', () => {
  const { player, pet, place, run, held } = stage();
  place.routine = { weather: 'storm' };
  player.carrying = {};
  run(1);
  assert.deepEqual(held(), [0, 1]);
  player.carrying = null;
  place.ride = {};
  run(1);
  assert.deepEqual(held(), [0, 0]);
  place.ride = null;
  player.mesh = body(1.4);
  run(1);
  assert.deepEqual(held(), [1, 1]);
  assert.ok(new THREE.Box3().setFromObject(player.mesh.children[1]).max.y > 1.5);
  player.mesh = body(1);
  run(1);
  assert.deepEqual(held(), [1, 1]);
  pet.mesh.removeFromParent();
  place.heroes = () => [player, null];
  run(1);
  assert.equal(held()[0], 1);
});

test('with calm motion it is simply there, and does not sway', () => {
  settings().reduceMotion = true;
  const { player, place, run } = stage();
  place.routine = { weather: 'rain' };
  run(.02);
  const leaf = player.mesh.children[1], { x } = leaf.scale;
  run(3);
  assert.deepEqual([leaf.scale.x, leaf.rotation.z], [x, 0]);
});
