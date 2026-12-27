import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as T from 'three';
import { AmbientLife } from '../src/ambient.js';
import { Rng } from '../src/rng.js';
import { routine } from '../src/seasons.js';

const stage = (petCount = 3) => {
  const cells = Array.from({ length: 30 }, (_, z) => Array.from({ length: 30 }, (_, x) => ({ walk: true, h: z > 20 ? 1 : 0, ch: z > 20 ? '1' : '.' })));
  const reactors = [], place = { size: { w: 30, d: 30 }, group: new T.Group(), markers: {}, worldPos: (x, z, lift = 0) => new T.Vector3(x, (cells[z]?.[x]?.h || 0) * .5 + lift, z), cellAt: (x, z) => cells[z]?.[x],
    addReactor(r) { reactors.push(r); return r; } };
  const life = new AmbientLife(place, new Rng('parade'), { petCount, pets: ['kitten', 'bunny', 'turtle'] }), [parade] = reactors;
  const run = (ms, look = () => {}) => { for (let t = 0; t < ms; t += 20) { life.update(20); parade.update(20); look(); } };
  const walk = (cells, ms = 260) => { for (const [x, z] of cells) { parade.react('player-hop', { x, z }); run(ms); } };
  const put = (pet, x, z) => { pet.cell = { x, z }; pet.hop = null; pet.mesh.position.copy(place.worldPos(x, z, .02)); };
  return { place, life, parade, run, walk, put, pets: life.wanderers };
};
const east = (x, z, n) => Array.from({ length: n }, (_, i) => [x + i, z]);

test('whoever is touched hops along in a row, each on a tile of its own', () => {
  const { parade, pets, walk, run, put } = stage();
  walk(east(2, 5, 8));
  pets.forEach((pet, i) => { put(pet, 4 + i, 7); assert.equal(pet.follows, false); assert.equal(pet.cheer(), true); assert.equal(pet.follows, true); });
  run(1500);
  walk(east(10, 5, 8));
  walk(Array.from({ length: 6 }, (_, i) => [17, 6 + i]));
  run(1500);
  assert.deepEqual(pets.map(p => p.cell), parade.trail.slice(3, 6));
  assert.deepEqual(pets.map(p => p.cell), [{ x: 17, z: 8 }, { x: 17, z: 7 }, { x: 17, z: 6 }]);
  pets.forEach(p => assert.deepEqual(p.mesh.position.toArray(), [p.cell.x, .02, p.cell.z]));
  // The explorer turns round and walks through them: nobody shares a tile afterwards.
  walk([[17, 10], [17, 9], [17, 8], [17, 7], [16, 7]]);
  run(1500);
  assert.equal(new Set([...pets.map(p => p.cell), parade.trail[0]].map(c => c.x + ',' + c.z)).size, 4);
});

test('they go their own way when the explorer stands still, but not on a hill', () => {
  const { parade, pets: [cat], walk, run, put } = stage(1);
  walk(east(2, 5, 8));
  put(cat, 5, 7);
  cat.cheer();
  walk(Array.from({ length: 18 }, (_, i) => [9, 6 + i])); // up the hill
  assert.equal(cat.cell.z, 20);
  walk([[9, 24], [9, 25]]);
  run(16000);
  assert.equal(cat.follows, true, 'it waits on the hill');
  assert.ok(Math.abs(cat.mesh.position.y - .52) < 1e-9);
  walk(Array.from({ length: 12 }, (_, i) => [10, 25 - i]));
  run(16000);
  assert.equal(cat.follows, false);
  const { x, z } = cat.cell;
  run(20000);
  assert.ok(cat.cell.x !== x || cat.cell.z !== z || !parade.line.length);
});

test('a leap down the slide, but not across the sea, not in its sleep and not with calm motion', () => {
  const { place, pets: [cat], walk, run, put } = stage(1);
  walk(east(2, 5, 8));
  put(cat, 5, 7);
  cat.cheer();
  walk(east(10, 5, 2));
  walk([[15, 7]]); // the slide
  run(2000);
  assert.ok(cat.follows);
  walk([[15, 22]]); // a boat
  assert.equal(cat.follows, false);
  walk(east(15, 5, 8));
  put(cat, 16, 6);
  place.calm = true;
  cat.cheer();
  assert.equal(cat.follows, false);
  place.calm = false;
  cat.cheer();
  assert.equal(cat.follows, true);
  place.routine = routine(new Date(), { season: 'summer', phase: 'night' });
  run(1000);
  assert.equal(cat.follows, false);
  assert.equal(cat.cheer(), false);
  assert.equal(cat.follows, false);
});
