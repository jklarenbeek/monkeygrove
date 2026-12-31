import { test } from 'vitest';
import assert from 'node:assert/strict';
import { harbour, longest } from '../src/sea/harbour.js';
import { cells, put } from '../src/sea/isle.js';
import { readSea, saveIsle, swap } from '../src/sea/save.js';
import { capacity, daily, exchange, market } from '../src/town/freight.js';
import { around, chartFor, coast, fits, patterns, route, turn } from '../src/town/hex.js';
import { lot, starter } from '../src/town/plan.js';

const day = '2027-02-02', yes = () => true, mist = () => Array(cells).fill(null);
const again = p => JSON.parse(JSON.stringify(p));
let seed = 5;
const dice = n => (seed = seed * 48271 % 2147483647) % n;
function moves(count) {
  const out = [];
  for (let tries = 0; tries < 400 && out.length < count; tries++) {
    const { board } = coast({ v: 1, moves: out }), i = dice(19), id = dice(patterns.length), n = dice(6);
    if (!board[i] && around[i].some(j => board[j]) && fits(board, i, turn(patterns[id], n))) out.push([i, id, n]);
  }
  return out;
}
const child = index => {
  const districts = Array.from({ length: index + 1 }, (_, i) => { const t = starter(i); if (i === index) t[3] = lot('wood', 1); return t; });
  return { bananas: 0, town: { v: 1, plans: [], current: index, districts }, coasts: Array.from({ length: index + 1 }, (_, i) => (i === index ? { v: 1, moves: moves(4 + dice(12)), links: [], lit: false } : { v: 1, moves: [], links: [] })) };
};
const sea = p => market(p, day);

test('nobody loses freight: the harbour of the sea carries at least what the old one did', () => {
  for (let n = 0; n < 400; n++) {
    const index = n % 3, p = child(index), { board, moves: built } = chartFor(p, index), now = sea(p);
    now.lines.forEach((line, i) => {
      // One street at a time, and only what hung on the first road of the village: so the old harbour worked.
      const way = route(board, i ? 'w' : 'r'), was = built.length ? Math.min(4, way.length > 1 ? way.length : 0) : 0;
      assert.ok(line.base >= was, `${n} ${i}: ${line.base} < ${was}`);
      assert.ok(line.base <= 4);
    });
  }
});

test('crates that waited in an old yard are shipped first, and only once', () => {
  const p = child(2);
  p.freight = { v: 1, day, deals: [0, 0, 0], stock: [0, 0], yards: [{ crates: [0, 0], sent: 0 }, { crates: [3, 0], sent: 0 }, { crates: [2, 4], sent: 0 }], income: 7, shared: 1 };
  p.coasts[2].moves = moves(16);
  const seen = [];
  for (let k = 0; k < 9; k++) for (const i of [0, 1]) {
    const m = sea(p);
    if (m.lines[i].ship && m.lines[i].path.length > 1) { seen.push([i, m.lines[i].ship]); assert.ok(exchange(p, m, 'ship', i, null, yes, day)); }
  }
  const left = [0, 1].map(i => p.freight.yards.reduce((sum, y) => sum + y.crates[i], 0));
  assert.deepEqual([0, 1].map(i => p.freight.stock[i] + left[i]), [5, 4], JSON.stringify(seen));
  assert.equal(p.freight.income, 7);
});

test('five islands share one store, one day of orders and one purse', () => {
  const p = { bananas: 0 };
  let land = mist();
  for (const i of [0, 1, 2, 3]) land = put(land, i, { id: 'road' });
  for (const i of [20, 21, 22, 23]) land = put(land, i, { id: 'stream' });
  for (let n = 0; n < 5; n++) assert.ok(saveIsle(p, p.sea, n, land, 0, yes));
  let sold = 0;
  for (let round = 0; round < 80; round++) {
    const m = sea(p), who = round % 3, line = round % 2;
    if (m.lines[line].ship) assert.ok(exchange(p, m, 'ship', line, null, yes, day));
    else if (m.lines[line].pick) assert.ok(exchange(p, m, 'pick', line, null, yes, day));
    const now = sea(p);
    assert.ok(now.book.stock.every(n => n <= capacity));
    if (now.offers[who].ready) { assert.ok(exchange(p, now, 'sell', who, now.offers[who].net, yes, day)); sold++; }
  }
  assert.equal(sold, 3 * daily);
  assert.equal(p.bananas, p.freight.income);
});

test('an old price list is refused after the islands have changed, and a failed save changes nothing', () => {
  const p = child(0);
  p.coasts[0].moves = moves(16);
  const m = sea(p), i = m.lines.findIndex(l => l.pick), before = again(p);
  assert.ok(i >= 0);
  assert.equal(exchange(p, m, 'pick', i, null, () => false, day), false);
  assert.deepEqual(again(p), before);
  assert.ok(saveIsle(p, p.sea, 4, put(mist(), 0, { id: 'land' }), 0, yes));
  assert.equal(exchange(p, m, 'pick', i, null, yes, day), false);
  assert.ok(exchange(p, sea(p), 'pick', i, null, yes, day));
});

test('the longest way is found, also around a loop, and mist has none', () => {
  assert.deepEqual(longest(mist(), 'r'), []);
  let land = mist();
  for (const i of [10, 11, 12, 13, 14]) land = put(land, i, { id: 'road' });
  assert.equal(longest(land, 'r').length, 5);
  assert.deepEqual(longest(land, 'w'), []);
  assert.deepEqual(harbour({ bananas: 0 }).paths, [[0], [0]]);
  assert.equal(readSea({ bananas: 0 }).isles.length, 5);
  assert.equal(swap({}, undefined, 0, 0, yes), false);
});
