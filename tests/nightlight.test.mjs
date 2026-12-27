import { afterEach, test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { nightlight } from '../src/nightlight.js';
import { umbrellas } from '../src/umbrella.js';
import { settings } from '../src/state.js';

const body = (wide) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(wide, 1, .4).translate(0, .5, 0))); return g; };
const stage = () => {
  const player = { mesh: body(.6), headH: 1 }, place = { group: new THREE.Group(), lamp: 0, routine: { weather: 'clear' }, heroes: () => [player, null] }, light = nightlight(place), leaves = umbrellas(place);
  return { player, place, light, run: (secs) => { for (let t = 0; t < secs; t += .02) { light.update(.02); leaves.update(.02); } } };
};
afterEach(() => { settings().reduceMotion = false; });

test('the lantern burns after dark and in the fog, and by day there is nothing at all', () => {
  const { player, place, light, run } = stage();
  run(1);
  assert.equal(place.group.children.length + player.mesh.children.length, 1);
  place.lamp = 1;
  run(2);
  assert.equal(light.level, 1);
  assert.equal(place.group.children.length, 2, 'the pool and the glow');
  assert.equal(light.mesh.parent, player.mesh);
  assert.ok(place.group.children[0].material.opacity > .4);
  place.lamp = 0;
  run(2);
  assert.equal(place.group.children.length + player.mesh.children.length, 1);
  place.routine = { weather: 'fog' };
  run(2);
  assert.ok(light.level > .4 && light.level < .6);
});

test('the light follows the explorer, whatever is worn, and stays home on board', () => {
  const { player, place, light, run } = stage();
  place.lamp = 1;
  place.routine = { weather: 'rain' }; // with the leaf in the other hand
  run(2);
  const narrow = light.mesh.position.x;
  assert.ok(narrow < -.3 && narrow > -.5, String(narrow));
  player.mesh = body(1);
  player.mesh.position.set(5, 0, 3);
  run(.1);
  assert.equal(light.mesh.parent, player.mesh);
  assert.ok(light.mesh.position.x < narrow, 'beside a wide turtle');
  assert.deepEqual([place.group.children[0].position.x, place.group.children[0].position.z], [5, 3]);
  place.ride = {};
  run(1);
  assert.equal(light.mesh, null);
  assert.equal(place.group.children.length, 0);
});

test('the flame is still for who wants less motion', () => {
  settings().reduceMotion = true;
  const { place, run } = stage();
  place.lamp = 1;
  run(2);
  const was = place.group.children[0].material.opacity;
  run(.3);
  assert.equal(place.group.children[0].material.opacity, was);
});
