import { test } from 'vitest';
import assert from 'node:assert/strict';
import {
  limit, area, kits, encode, decode, lot, readTown, price, saveDistrict, starter,
  survey, roadHint, west, east, neighbours,
} from '../src/town/plan.js';

const free = () => true;
const blank = () => Array(area).fill(null);
const player = bananas => ({ bananas, island: { built: ['stage'] }, groveLand: { water: 4 } });

test('all 32 islands are reachable with an empty wallet and connect gate to gate', () => {
  const p = player(0);
  assert.equal(limit * area, 800);
  for (let i = 0; i < limit; i++) {
    const town = readTown(p.town), tiles = town.districts[i];
    assert.equal(town.districts.length, i + 1);
    assert(!survey(tiles, i).route);
    if (i) assert.equal(west(i), east(i - 1) - 4);
    const missing = roadHint(tiles, i);
    assert(missing?.length);
    if (!i) assert.deepEqual(missing, [13, 14]);
    for (const j of missing) {
      assert.equal(tiles[j], null);
      tiles[j] = lot('road');
    }
    const route = survey(tiles, i).route;
    assert.equal(route.at(0), west(i));
    assert.equal(route.at(-1), east(i));
    assert.equal(new Set(route).size, route.length);
    assert(saveDistrict(p, p.town, i, tiles, 0, free));
    assert.equal(p.bananas, 0);
  }
  assert.equal(p.town.districts.length, limit);
  assert(saveDistrict(p, p.town, 0, blank(), 0, free));
  assert.equal(readTown(JSON.parse(JSON.stringify(p.town))).districts.length, limit);
  assert.deepEqual(p.island, { built: ['stage'] });
  assert.deepEqual(p.groveLand, { water: 4 });
  assert(!saveDistrict(p, p.town, limit, blank(), 0, free));
});

test('road guidance allows bends, blocks walls, respects edges and existing links', () => {
  const tiles = starter(0);
  assert(!neighbours(9).includes(10));
  tiles[13] = lot('home');
  assert.equal(roadHint(tiles, 0).length, 4);
  tiles[9] = tiles[19] = lot('wood');
  assert.equal(roadHint(tiles, 0), null);
  const along = blank();
  for (const j of [10, 5, 6, 8, 9, 14]) along[j] = lot('road');
  assert.deepEqual(roadHint(along, 0), [7]);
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

test('buy reusable plans only at checkout and only once, including copies and paint changes', () => {
  const p = player(5), before = JSON.stringify(p);
  const tiles = starter(0);
  tiles[1] = lot('spa');
  tiles[3] = lot('spa', 3, 1);
  tiles[9] = lot('porch');
  assert.equal(price(readTown(), tiles).total, 6);
  assert(!saveDistrict(p, undefined, 0, tiles, 6, free));
  assert.equal(JSON.stringify(p), before);
  p.bananas = 6;
  assert(!saveDistrict(p, undefined, 0, tiles, 4, free));
  assert(!saveDistrict(p, undefined, 1, tiles, 6, free));
  assert(!saveDistrict(p, undefined, 0, tiles, 6, () => false));
  assert(!saveDistrict(p, undefined, 0, tiles, 6, () => { throw Error('quota'); }));
  assert(!Object.hasOwn(p, 'town'));
  assert.equal(p.bananas, 6);
  assert(saveDistrict(p, undefined, 0, tiles, 6, free));
  assert.equal(p.bananas, 0);
  const paid = p.town;
  tiles[3] = null;
  assert.equal(paid.districts[0][3].id, 'spa');
  assert(!saveDistrict(p, undefined, 0, tiles, 0, free));
  assert(saveDistrict(p, paid, 0, tiles, 0, free));
  assert(!saveDistrict(p, paid, 0, tiles, 0, free));
  assert.deepEqual(p.town.plans.sort(), ['porch', 'spa']);
  assert.equal(price(readTown(p.town), tiles).total, 0);
});

test('portable layouts contain only valid lots, no explorer or wallet and never transfer purchases', () => {
  const tiles = blank();
  for (let i = 0; i < area; i++) tiles[i] = { ...lot(kits[i % kits.length].id), name: 'Private' };
  const encoded = encode(tiles);
  assert(!encoded.includes('Private'));
  assert.equal(encode(decode(encoded)), encoded);
  assert.equal(decode('bad'), null);
  const pieces = [[0, 'home', 1, 0]];
  for (const extra of [{ plans: [] }, { pieces: [...pieces, ...pieces] }, { pieces: [[25, 'road', 1, 0]] },
    { kind: 'look' }, { pieces: [[3, 'unknown', 0, 0]] }, { pieces: [[3, 'road', 6, 0]] },
    { pieces: [[3, 'road', 0, 3]] }]) {
    assert.equal(decode(JSON.stringify({ v: 1, kind: 'district', pieces, ...extra })), null);
  }
  const town = readTown({ plans: ['factory', 'foo', 'factory'], districts: [tiles], current: 99 });
  assert.deepEqual(town.plans, ['factory']);
  assert.equal(town.current, 0);
  assert.equal(town.districts[0][3].id, 'factory');
  assert.equal(town.districts[0][5], null);
  assert(!saveDistrict(player(500), undefined, 0, [], 0, free));
  assert(!saveDistrict(player(500), undefined, 0, [{ id: 'home' }, ...tiles.slice(1)], 0, free));
});
