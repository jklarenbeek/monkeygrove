import { afterEach, test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { kite } from '../src/kite.js';
import { settings } from '../src/state.js';

const stage = () => {
  const player = { mesh: new THREE.Group() }, place = { group: new THREE.Group(), routine: { weather: 'clear' }, heroes: () => [player, null] }, toy = kite(place);
  return { player, place, toy, run: (secs, see) => { for (let t = 0; t < secs; t += .02) { toy.update(.02); see?.(); } } };
};
const wind = { weather: 'wind' };
afterEach(() => { settings().reduceMotion = false; });

test('the kite rises in the wind, stays on its line and comes down when the wind drops', () => {
  const { player, place, toy, run } = stage();
  run(1);
  assert.equal(place.group.children.length, 0, 'nothing is made without wind');
  place.routine = wind;
  run(.1);
  const low = toy.mesh.position.y;
  run(3);
  assert.equal(place.group.children.length, 2, 'two draws');
  assert.ok(toy.mesh.position.y > low + 1.5);
  // Always above the head, never far away, also in the loop and behind somebody who walks.
  let turned = 0;
  run(30, () => {
    player.mesh.position.x += .02;
    const { x, y, z } = toy.mesh.position, p = player.mesh.position, far = Math.hypot(x - p.x, y - p.y, z - p.z);
    assert.ok(y > .9 && far < 6, `${y} ${far}`);
    turned = Math.max(turned, toy.loop);
  });
  assert.ok(turned > 6.2, 'a whole loop');
  place.routine = { weather: 'clear' };
  run(1);
  assert.equal(place.group.children.length, 0);
  assert.equal(toy.flying, 0);
});

test('no kite on board, on a toy or with something on the head', () => {
  for (const busy of [s => { s.place.ride = {}; }, s => { s.player.riding = true; }, s => { s.player.carrying = {}; }]) {
    const s = stage();
    s.place.routine = wind;
    s.run(2);
    assert.equal(s.toy.flying, 1);
    busy(s);
    s.run(1);
    assert.equal(s.place.group.children.length, 0);
  }
});

test('the kite comes along to another shore, and nobody there means no kite', () => {
  const { player, place, toy, run } = stage();
  place.routine = wind;
  run(2);
  player.mesh.position.set(40, 0, 20);
  toy.update(.02);
  assert.ok(toy.mesh.position.distanceTo(player.mesh.position) < 6);
  place.heroes = () => [null, null];
  run(1);
  assert.equal(place.group.children.length, 0);
});

test('it hangs still for who wants less motion', () => {
  settings().reduceMotion = true;
  const { place, toy, run } = stage();
  place.routine = wind;
  run(.1);
  const was = toy.mesh.position.clone(), lean = toy.mesh.rotation.z;
  run(15, () => { assert.ok(was.distanceTo(toy.mesh.position) < 1e-9); assert.equal(toy.mesh.rotation.z, lean); });
});
