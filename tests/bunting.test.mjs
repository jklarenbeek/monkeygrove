import assert from 'node:assert/strict';
import { test } from 'vitest';
import { Group, Object3D } from 'three';
import { bunting, corners } from '../src/bunting.js';

// 'a' is level with the palm, 'b' one step up, 'x' is in the way.
const square = (...rows) => {
  const cells = rows.map(row => [...row].map(ch => ch === ' ' ? null : { h: ch === 'b' ? 1 : 0, walk: ch !== 'x' && ch !== 'T' }));
  const z = rows.findIndex(row => row.includes('T')), tree = { x: rows[z].indexOf('T'), z };
  return { cellAt: (x, y) => cells[y]?.[x], markers: { T: [tree] }, tree: Object.assign(new Object3D(), {}), group: new Group(), season: 'summer' };
};

test('the poles stand on the corners of the largest level square around the palm', () => {
  const wide = square('bbbbbbb', 'baaaaab', 'baaTaab', 'baaaaab', 'bbbbbbb'), at = corners(wide, wide.markers.T[0]);
  assert.deepEqual(at.map(p => [p.x, p.z]), [[-2.42, -1.42], [2.42, -1.42], [2.42, 1.42], [-2.42, 1.42]]);
  const full = square('aaaaa', 'aaaaa', 'aaTaa', 'aaaaa', 'aaaaa');
  assert.equal(corners(full, full.markers.T[0])[0].z, -2.42);
});

test('without room for four poles there are no flags', () => {
  assert.equal(bunting(square('bbbbb', 'xaaaa', 'aaTaa', 'aaaaa', 'bbbbb')), null);
});

test('the flags change with the season, the rest keeps its colours', () => {
  const place = square('aaaaa', 'aaaaa', 'aaTaa', 'aaaaa', 'aaaaa'), flags = bunting(place), cloth = flags.group.children[0];
  const ink = cloth.geometry.attributes.color.array;
  flags.update(0, 0);
  const summer = ink.slice();
  place.season = 'winter';
  flags.update(1, 1);
  const changed = [...ink.keys()].filter(i => ink[i] !== summer[i]);
  assert(changed.length > 100 && changed.length < ink.length / 3);
  assert.equal(cloth.lights.length, 4);
  for (const a of Object.values(cloth.geometry.attributes)) assert(a.array.every(Number.isFinite));
  // High enough for every head, also with a hat.
  const { array } = cloth.geometry.attributes.position, pole = flags.poles[0];
  for (let i = 0; i < array.length; i += 3) {
    if (!flags.poles.some(p => Math.hypot(p.x - array[i], p.z - array[i + 2]) < .2)) assert(array[i + 1] > .85, `${array[i + 1]} next to ${pole.x}`);
  }
});
