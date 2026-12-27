import { afterEach, test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { boats } from '../src/boats.js';
import { seaway } from '../src/seaway.js';
import { archipelago } from '../src/atlas/grove.js';
import { strand } from '../src/atlas/strand.js';
import { TEMPLATES, parseLayout } from '../src/chamber/index.js';
import { grow } from '../src/chamber/land.js';
import { applyIslandRows, BUILDS } from '../src/island.js';
import { settings } from '../src/state.js';

afterEach(() => { settings().reduceMotion = false; });

function island(struck = true) {
  const { cells } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], BUILDS.map(b => b.id)), struck))));
  const size = { w: cells[0].length, d: cells.length };
  return { group: new THREE.Group(), size, cellAt: (x, z) => cells[z]?.[x] || null };
}
const dry = (place, { x, z }, room) => {
  for (let i = 0; i < 16; i++) {
    const a = i / 8 * Math.PI;
    if (place.cellAt(Math.floor(x + Math.cos(a) * room + place.size.w / 2), Math.floor(z + Math.sin(a) * room + place.size.d / 2))) return true;
  }
  return false;
};

test('the way of the boats stays on open sea, all round', () => {
  for (const struck of [false, true]) {
    const place = island(struck), way = seaway(place);
    way.forEach((at, i) => {
      const middle = at.clone().lerp(way[(i + 1) % way.length], .5);
      assert.ok(!dry(place, at, 1.8) && !dry(place, middle, 1.8), `${at.x.toFixed(1)},${at.z.toFixed(1)}`);
      assert.ok(at.distanceTo(way[(i + 1) % way.length]) < 6, 'no jumps');
    });
  }
});

test('a boat sails with its bow in front, answers a tap once, and rests with calm motion', () => {
  const place = island(), rings = [], fleet = boats(place, { add: (...at) => rings.push(at) }, -.2);
  const [boat] = fleet.fleet, before = boat.mesh.position.clone();
  for (let i = 0; i < 60; i++) fleet.update(.05, null, i * .05);
  const gone = boat.mesh.position.clone().sub(before).setY(0);
  assert.ok(gone.length() > 1 && gone.length() < 3);
  const bow = new THREE.Vector3(1, 0, 0).applyEuler(new THREE.Euler(0, boat.mesh.rotation.y, 0));
  assert.ok(bow.dot(gone.normalize()) > .95);
  const { x, z } = boat.mesh.position;
  assert.equal(fleet.greet(x + 5, z + 5), false);
  assert.equal(fleet.greet(x, z), true);
  assert.equal(fleet.greet(x, z), true);
  assert.equal(rings.length, 1, 'one bell at a time');
  settings().reduceMotion = true;
  const still = island(), anchored = boats(still, { add() {} }, -.2), at = anchored.fleet[0].mesh.position.clone();
  anchored.update(1, null, 1);
  assert.ok(anchored.fleet[0].mesh.position.distanceTo(at) < 1e-9);
});
