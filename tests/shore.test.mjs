import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createWaterSurface, shoreField } from '../src/water.js';

const land = (w, d, there) => ({ size: { w, d }, cellAt: (x, z) => (x >= 0 && z >= 0 && x < w && z < d && there(x, z) ? {} : null) });
const round = (x, z) => Math.hypot(x - 20, z - 15) < 9;

test('the same coast is measured once, another coast anew', () => {
  const one = shoreField(land(60, 40, round));
  assert.equal(shoreField(land(60, 40, round)), one);
  const other = shoreField(land(60, 40, (x, z) => round(x, z) && !(x === 20 && z === 15)));
  assert.notEqual(other, one);
  assert.notDeepEqual(other.data, one.data);
  assert.notEqual(shoreField(land(40, 60, round)), one, 'as many tiles in another shape');
  assert.notEqual(shoreField(land(60, 40, round), 4, 256).n, one.n);
});

test('lessons do not push the island out', () => {
  const island = shoreField(land(60, 40, round)), lesson = i => shoreField(land(14, 12, (x, z) => x > i && z > 2));
  for (let i = 0; i < 6; i++) assert.notEqual(lesson(i), lesson(i));
  assert.equal(shoreField(land(60, 40, round)), island);
});

test('an older coast that comes back looks exactly the same', () => {
  const first = shoreField(land(60, 40, round));
  for (let i = 0; i < 4; i++) shoreField(land(60, 40, (x, z) => round(x + i + 1, z)));
  const again = shoreField(land(60, 40, round));
  assert.notEqual(again, first);
  assert.deepEqual(again, first);
});

test('two painted seas share their colours but not their picture on the graphics chip', () => {
  const make = theme => createWaterSurface(land(60, 40, round), { size: { w: 60, d: 40 }, quality: 'flat', theme }).surface.material.map;
  const a = make('hub'), b = make('hub'), c = make('vines');
  assert.notEqual(a, b);
  assert.equal(a.image.data, b.image.data);
  assert.notDeepEqual(c.image.data, a.image.data);
});
