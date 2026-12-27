import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MOST, sparklers } from '../src/sparklers.js';

const body = (x = 0, z = 0, wide = .6) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(wide, 1, .4).translate(0, .5, 0))); g.position.set(x, 0, z); return g; };
const stage = (friends = []) => {
  const player = { mesh: body() }, pet = { mesh: body(-1, 0) }, npcs = friends.map(([x, z]) => ({ mesh: body(x, z) }));
  const place = { group: new THREE.Group(), heroes: () => [player, pet], npcs }, fire = sparklers(place);
  const run = (secs, on = true) => { for (let t = 0; t < secs; t += .02) fire.update(.02, player.mesh.position, on); };
  const tips = () => fire.meshes[1].material.uniforms.uTip.value.filter(t => t.w > 0);
  return { player, pet, npcs, place, fire, run, tips };
};

test('there is nothing at all on a normal evening, and nothing is left when the night is over', () => {
  const { place, fire, run } = stage([[2, 2]]);
  run(2, false);
  assert.equal(place.group.children.length, 0);
  run(2);
  assert.equal(place.group.children.length, 2, 'one draw for the sticks and one for the sparks');
  run(2, false);
  assert.equal(place.group.children.length, 0);
  assert.equal(fire.held.length, 0);
});

test('the explorer and the pet come first, then the nearest friends who are awake', () => {
  const { player, pet, npcs, fire, run } = stage([[6, 0], [2, 0], [3, 0], [30, 0], [4, 0], [1, 1]]);
  npcs[5].mesh.rotation.x = .34; // asleep
  run(2);
  assert.deepEqual(fire.held.map(one => one.body), [player.mesh, pet.mesh, npcs[1].mesh, npcs[2].mesh, npcs[4].mesh]);
  assert.equal(fire.held.length, MOST);
});

test('the burning end goes along in the right hand, in front of whoever turns round', () => {
  const { player, run, tips } = stage();
  run(2);
  let [tip] = tips();
  assert(tip.x > .3 && tip.z > .2 && tip.y > .6 && tip.y < 1.1, JSON.stringify(tip));
  player.mesh.position.set(5, 1, 5);
  player.mesh.rotation.y = Math.PI;
  run(.1);
  [tip] = tips();
  assert(tip.x < 4.7 && tip.z < 4.8 && tip.y > 1.6, JSON.stringify(tip));
});

test('full hands let go: carrying, riding or on board', () => {
  const { player, pet, place, fire, run } = stage();
  run(2);
  player.carrying = {};
  run(2);
  assert.deepEqual(fire.held.map(one => one.body), [pet.mesh]);
  place.ride = {};
  run(2);
  assert.equal(fire.held.length, 0);
});
