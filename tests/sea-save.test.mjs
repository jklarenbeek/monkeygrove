import { test } from 'vitest';
import assert from 'node:assert/strict';
import { cost, readSea, saveIsle, swap } from '../src/sea/save.js';
import { own } from '../src/sea/carry.js';
import { cells, put } from '../src/sea/isle.js';
import { kits, lot, starter } from '../src/town/plan.js';

const yes = () => true;
const again = p => JSON.parse(JSON.stringify(p));
const street = n => { const tiles = starter(n); tiles[12] = lot('fountain', n % 6, n % 3); return tiles; };
const builder = (count = 7) => ({ bananas: 20, townOrders: [7], town: { v: 1, plans: ['pool'], current: 0, badges: 1, districts: Array.from({ length: count }, (_, i) => street(i)) } });
const looks = sea => [...sea.isles, ...sea.shelf].filter(Boolean).map(i => JSON.stringify(i)).sort();

test('a new child has five islands of mist, and the first one built on is saved', () => {
  const p = { bananas: 0 }, land = put(Array(cells).fill(null), 12, { id: 'land' });
  assert.deepEqual(readSea(p), { isles: Array(own).fill(null), shelf: [] });
  assert.ok(saveIsle(p, undefined, 3, land, 0, yes));
  const { isles } = readSea(again(p));
  assert.deepEqual(isles[3].land, land);
  assert.equal(isles.filter(Boolean).length, 1);
  assert.equal(p.town, undefined);
});

test('old builds are still all there after a first save, a change and a swap', () => {
  const p = builder(), old = JSON.stringify([p.town, p.townOrders]), first = readSea(p);
  assert.equal(first.isles.filter(Boolean).length, own);
  assert.equal(first.shelf.length, 2);
  assert.ok(saveIsle(p, undefined, 0, first.isles[0].land, 0, yes));
  assert.deepEqual(looks(readSea(again(p))), looks(first));
  assert.deepEqual(p.sea.shelf, [[0, 5], [0, 6]]);
  const land = put(first.isles[1].land, 24, { id: 'wood' });
  assert.ok(saveIsle(p, p.sea, 1, land, 0, yes));
  assert.ok(swap(p, p.sea, 1, 0, yes));
  const now = readSea(again(p));
  assert.deepEqual(now.isles[1], first.shelf[0]);
  assert.deepEqual(now.shelf[0].land, land);
  assert.ok(swap(p, p.sea, 1, 0, yes));
  assert.deepEqual(readSea(again(p)).isles[1].land, land);
  assert.equal(JSON.stringify([p.town, p.townOrders]), old);
});

test('a plan is paid once, and never when the price has changed or the purse is empty', () => {
  const p = { bananas: 9 }, wheel = kits.find(k => k.id === 'wheel').price, land = put(Array(cells).fill(null), 7, { id: 'wheel' });
  assert.deepEqual(cost(p, land), { plans: ['wheel'], total: wheel });
  assert.equal(saveIsle(p, p.sea, 0, land, 0, yes), false);
  assert.ok(saveIsle(p, p.sea, 0, land, wheel, yes));
  assert.equal(p.bananas, 9 - wheel);
  assert.equal(cost(p, land).total, 0);
  assert.ok(saveIsle(p, p.sea, 1, land, 0, yes));
  assert.equal(readSea(again(p)).isles.filter(Boolean).length, 2);
  const flat = put(land, 8, { id: 'flat' });
  assert.equal(saveIsle(p, p.sea, 0, flat, cost(p, flat).total, yes), false);
  assert.equal(p.bananas, 9 - wheel);
});

test('a save that fails, or that belongs to an older screen, changes nothing', () => {
  for (const fail of [() => false, () => { throw new Error('full'); }]) {
    const p = builder(), before = again(p), land = put(readSea(p).isles[0].land, 24, { id: 'wheel' });
    assert.equal(saveIsle(p, p.sea, 0, land, cost(p, land).total, fail), false);
    assert.equal(swap(p, p.sea, 0, 0, fail), false);
    assert.deepEqual(p, before);
    assert.ok(!Object.hasOwn(p, 'sea'));
  }
  const p = builder(), old = p.sea, land = readSea(p).isles[0].land;
  assert.ok(saveIsle(p, old, 0, land, 0, yes));
  assert.equal(saveIsle(p, old, 0, land, 0, yes), false);
  assert.equal(swap(p, old, 0, 0, yes), false);
  assert.equal(swap(p, p.sea, 0, 9, yes), false);
  assert.equal(saveIsle(p, p.sea, own, land, 0, yes), false);
});

test('an emptied island keeps its number, so nothing on it can be earned twice', () => {
  const p = builder(1), empty = Array(cells).fill(null);
  assert.ok(saveIsle(p, p.sea, 0, empty, 0, yes));
  assert.deepEqual(readSea(again(p)).isles[0].from, [0, 0]);
  assert.ok(saveIsle(p, p.sea, 1, put(empty, 3, { id: 'land' }), 0, yes));
  assert.ok(saveIsle(p, p.sea, 1, empty, 0, yes));
  assert.deepEqual(readSea(again(p)).isles[1], { land: empty, from: null, no: 1 });
  assert.ok(saveIsle(p, p.sea, 2, empty, 0, yes));
  assert.equal(readSea(again(p)).isles[2], null);
});
