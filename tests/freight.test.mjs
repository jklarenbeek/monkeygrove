import { test } from 'vitest';
import assert from 'node:assert/strict';
import { saveCoast, chartFor } from '../src/town/hex.js';
import { lot, saveDistrict, readTown } from '../src/town/plan.js';
import { chooseDistrict } from '../src/town/life.js';
import { market, exchange, traffic, capacity } from '../src/town/freight.js';
import { transact } from '../src/atlas/grove.js';

const day = '2026-12-12';
const ok = () => true;
const street = [[10,0,0],[11,0,0],[5,1,0],[6,1,3]];
function player(moves = street) {
  const p = { bananas: 0 };
  for (const move of moves) assert(saveCoast(p, p.town, p.coasts, move, ok));
  return p;
}
const quote = p => market(p, day);
const act = (p, cmd, i, answer, save = ok) => exchange(p, quote(p), cmd, i, answer, save, day);
const undo = p => saveCoast(p, p.town, p.coasts, null, ok);
function trip(p, i) {
  assert(act(p, 'pick', i));
  assert(act(p, 'ship', i));
}
const paths = p => quote(p).lines.map(l => l.path);
const trips = p => traffic(p, 0, chartFor(p, 0).board);

test('the starter causeway, meadow and disconnected bridge arms produce nothing', () => {
  const p = player([]);
  assert.deepEqual(paths(p), [[9],[9]]);
  assert(!act(p, 'pick', 0));
  assert.deepEqual(p, { bananas: 0 });
  assert(!act(player([[13,2,5]]), 'pick', 0));
  const bridge = player([[5,1,0],[6,5,2]]);
  assert.deepEqual(paths(bridge), [[9],[9,5,6]]);
  assert(!act(bridge, 'pick', 0));
  assert(saveCoast(bridge, bridge.town, bridge.coasts, [10,4,3], ok));
  assert.deepEqual(paths(bridge), [[9,10,6],[9,5,6]]);
  trip(bridge, 0);
  trip(bridge, 1);
  assert.deepEqual(trips(bridge), [{ path: [9,10,6], boat: false }, { path: [9,5,6], boat: true }]);
  assert(undo(bridge));
  assert.deepEqual(trips(bridge), [{ path: [9,5,6], boat: true }]);
});

test('production, transport and sales are separate saved actions, bounded by real route and store', () => {
  let p = player();
  assert(!act(p, 'ship', 1));
  assert(act(p, 'pick', 1));
  assert(!act(p, 'pick', 1));
  p = JSON.parse(JSON.stringify(p));
  assert.deepEqual(p.freight.stock, [0,0]);
  assert.deepEqual(p.freight.yards[0].crates, [0,3]);
  const shown = quote(p);
  assert(undo(p));
  assert(!exchange(p, shown, 'ship', 1, 0, ok, day));
  assert(act(p, 'ship', 1));
  assert.deepEqual(p.freight.stock, [0,2]);
  assert(undo(p));
  assert(!act(p, 'ship', 1));
  assert(saveCoast(p, p.town, p.coasts, [5,1,0], ok));
  assert(act(p, 'ship', 1));
  assert.deepEqual(p.freight.stock, [0,3]);
  assert(!act(p, 'ship', 1));
  for (let i = 0; i < 3; i++) trip(p, 0);
  assert.deepEqual(p.freight.stock, [capacity,3]);
  assert(!act(p, 'pick', 0));
  assert.equal(p.bananas, 0);
});

test('honest shares, correct stock and a real purchase from a zero balance', () => {
  const p = player();
  trip(p, 0);
  const a = quote(p);
  assert(!act(p, 'sell', 2, a.offers[2].net));
  assert(!act(p, 'sell', 0, 4));
  assert(act(p, 'sell', 0, 3));
  assert(!exchange(p, a, 'sell', 0, 3, ok, day));
  assert.equal(p.bananas, 3);
  assert.equal(p.freight.shared, 1);
  assert.deepEqual(p.freight.stock, [1,0]);
  assert(!transact(p, 'home', 'plant', 2));
  assert(transact(p, 'home', 'plant', 1));
  trip(p, 1);
  assert(act(p, 'sell', 1, 5));
  assert.equal(p.groveLand.water, 1);
  assert(transact(p, 'home', 'water', 1));
  assert.equal(p.groveLand.water, 0);
  assert.equal(p.freight.income, 8);
  assert.equal(p.bananas, 5);
  assert(!p.townOrders && !p.curriculum);
});

test('a working powered ice shop changes the recipe price, a stalled one cannot', () => {
  const p = player();
  trip(p, 0);
  trip(p, 1);
  assert.equal(quote(p).offers[2].net, 5);
  const tiles = readTown(p.town).districts[0];
  tiles[17] = lot('factory');
  assert(!saveDistrict(p, p.town, 0, tiles, 6, ok));
  assert(!quote(p).offers[2].frozen);
  p.bananas = 6;
  assert(saveDistrict(p, p.town, 0, tiles, 6, ok));
  assert(quote(p).offers[2].frozen);
  const noPower = readTown(p.town).districts[0];
  noPower[6] = null;
  assert(saveDistrict(p, p.town, 0, noPower, 0, ok));
  assert(!act(p, 'sell', 2, 7));
  assert(saveDistrict(p, p.town, 0, tiles, 0, ok));
  assert(act(p, 'sell', 2, 7));
  assert.deepEqual(p.freight.stock, [1,1]);
  assert.equal(p.bananas, 7);
});

test('one market across districts, local loads, no reward from replay or rolling back the date', () => {
  const p = player();
  const tiles = readTown(p.town).districts[0];
  tiles[13] = tiles[14] = lot('road');
  assert(saveDistrict(p, p.town, 0, tiles, 0, ok));
  trip(p, 0);
  assert(act(p, 'sell', 0, 3));
  trip(p, 0);
  trip(p, 0);
  assert(act(p, 'pick', 1));
  assert(chooseDistrict(p, p.town, 1, ok));
  assert.equal(quote(p).lines[1].load, 0);
  assert(act(p, 'sell', 0, 5));
  assert(chooseDistrict(p, p.town, 0, ok));
  assert.equal(quote(p).lines[1].load, 3);
  assert(!act(p, 'sell', 0, 3));
  const next = '2026-12-13', before = quote(p);
  assert(!exchange(p, before, 'sell', 0, 5, ok, next));
  assert(exchange(p, market(p, next), 'sell', 0, 5, ok, next));
  assert.equal(quote(p).offers[0].sold, 1);
  assert.equal(p.bananas, 13);
});

test('failed storage, stale profile and tampered quote cannot mint or lose cargo or payment', () => {
  const p = player(), other = player();
  assert(!act(p, 'pick', 0, null, () => false));
  assert(!Object.hasOwn(p, 'freight'));
  assert(!exchange(other, quote(p), 'pick', 0, 0, ok, day));
  const fake = quote(p);
  fake.lines[0].ship = 8;
  assert(!exchange(p, fake, 'ship', 0, 0, ok, day));
  assert(act(p, 'pick', 1));
  const source = p.freight;
  assert(!act(p, 'ship', 1, null, () => { throw Error('full'); }));
  assert.equal(p.freight, source);
  assert(act(p, 'ship', 1));
  const loaded = p.freight;
  assert(!act(p, 'sell', 1, 5, () => false));
  assert.equal(p.freight, loaded);
  assert(!Object.hasOwn(p, 'groveLand'));
  assert.equal(p.bananas, 0);
  p.bananas = Number.MAX_SAFE_INTEGER;
  assert(!act(p, 'sell', 1, 5));
  for (const patch of [{v:2},{stock:[-1,2]}, {day:'2026-02-31'}, {deals:[0,0,9]}, {yards:[null]}]) {
    const bad = { ...p, freight: { ...loaded, ...patch } };
    assert.equal(quote(bad), null);
  }
});

test('only gardens and fountains on the built street can increase a harvest', () => {
  const p = player([[10,0,0],[5,1,0]]);
  const tiles = readTown(p.town).districts[0];
  tiles[24] = lot('fountain');
  assert(saveDistrict(p, p.town, 0, tiles, 0, ok));
  assert.deepEqual(quote(p).lines.map(l => l.pick), [2,2]);
  tiles[15] = lot('garden');
  tiles[17] = lot('fountain');
  assert(saveDistrict(p, p.town, 0, tiles, 0, ok));
  assert.deepEqual(quote(p).lines.map(l => l.pick), [3,3]);
  trip(p, 0);
  trip(p, 1);
  assert.deepEqual(p.freight.stock, [3,3]);
});
