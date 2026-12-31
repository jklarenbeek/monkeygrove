import { test } from 'vitest';
import assert from 'node:assert/strict';
import { limit, area, kits, encode, lot, readTown, starter, survey, west, east, neighbours } from '../src/town/plan.js';

const blank = () => Array(area).fill(null);

test('the flags of the old streets meet, and a road may bend on its way', () => {
  assert.equal(limit * area, 800);
  for (let i = 0; i < limit; i++) {
    assert(!survey(starter(i), i).route);
    if (i) assert.equal(west(i), east(i - 1) - 4);
  }
  assert(!neighbours(9).includes(10));
  const along = blank();
  for (const j of [10, 5, 6, 8, 9, 14]) along[j] = lot('road');
  assert.equal(survey(along, 0).route, undefined);
  along[7] = lot('road');
  assert.deepEqual(survey(along, 0).route, [10, 5, 6, 7, 8, 9, 14]);
});

test('the bus network feeds the shop, power and ice trade, including shortages', () => {
  const tiles = starter(0);
  const start = survey(tiles, 0);
  assert.equal(start.people, 6);
  assert.equal(start.power, 4);
  assert.equal(start.shops, 1);
  assert.equal(start.visitors, 0);
  tiles[13] = tiles[14] = lot('road');
  tiles[8] = lot('factory');
  tiles[9] = lot('shop');
  const sold = survey(tiles, 0);
  assert.equal(sold.visitors, 4);
  assert.deepEqual([...sold.sales.values()], [2, 2]);
  tiles[16] = null;
  assert.deepEqual([...survey(tiles, 0).sales.values()], [2, 1]);
  tiles[16] = lot('home');
  assert.equal(sold.ice, 4);
  assert.equal(sold.used, 2);
  tiles[17] = tiles[18] = tiles[19] = lot('spa');
  assert.equal(survey(tiles, 0).visitors, 0);
  assert.equal(survey(tiles, 0).sales.size, 0);
  tiles[11] = null;
  assert.equal(survey(tiles, 0).power, 0);
  assert.equal(survey(tiles, 0).people, 3);
  assert.equal(survey(tiles, 0).shops, 0);
});

test('an old street is read without names, unknown plans or anything that was never bought', () => {
  const tiles = blank();
  for (let i = 0; i < area; i++) tiles[i] = { ...lot(kits[i % kits.length].id), name: 'Private' };
  assert(!encode(tiles).includes('Private'));
  assert.equal(encode([]), null);
  assert.equal(encode([{ id: 'home' }, ...tiles.slice(1)]), null);
  const town = readTown({ plans: ['factory', 'foo', 'factory'], districts: [tiles], current: 99 });
  assert.deepEqual(town.plans, ['factory']);
  assert.equal(town.current, 0);
  assert.equal(town.districts[0][3].id, 'factory');
  assert.equal(town.districts[0][5], null);
});
