import { test } from 'vitest';
import assert from 'node:assert/strict';
import { builds, own, street } from '../src/sea/carry.js';
import { nextNumber, numberOf, partied, quote, served, view, wishes } from '../src/sea/deals.js';
import { beside, cells, put } from '../src/sea/isle.js';
import { cost, readSea, saveIsle, serve, swap } from '../src/sea/save.js';
import { contract, stopsOf } from '../src/town/life.js';
import { earned, east, kits, lot, starter, survey, west, wishChecks } from '../src/town/plan.js';

const yes = () => true, again = p => JSON.parse(JSON.stringify(p));
let seed = 11;
const dice = n => (seed = seed * 48271 % 2147483647) % n;
const ids = kits.map(k => k.id), plans = kits.filter(k => k.price).map(k => k.id);
const random = () => Array.from({ length: cells }, () => { const n = dice(20); return n < 1 ? null : n < 13 ? lot('road') : lot(ids[dice(ids.length)], dice(6), dice(3)); });
const facts = r => ({ ...r, connected: [...r.connected], roads: [...r.roads], sales: [...r.sales] });
const mist = () => Array(cells).fill(null);

test('a street that came along has the same roads, customers and sums as before', () => {
  let routes = 0, ready = 0;
  for (let n = 0; n < 3000; n++) {
    const index = n % 32, tiles = n < 32 ? starter(index) : random(), isle = street(tiles, index), now = view(isle);
    // The rules with four square sides, as the old streets had them.
    const info = survey(tiles, index), old = { index, tiles, info, stops: stopsOf(tiles, info) };
    assert.deepEqual(facts(now.info), facts(info));
    assert.deepEqual(now.stops, old.stops);
    for (const who of [0, 1, 2]) {
      assert.deepEqual(quote(isle, who), contract(old, who));
      ready += quote(isle, who).ready;
    }
    // Only a porch can have gained neighbours: a plot has six sides now, and two more next to it.
    const was = wishChecks(tiles, index), is = wishes(now);
    was.forEach(([met, id], i) => {
      assert.equal(is[i][1], id);
      if (id !== 4) assert.equal(is[i][0], met);
      else assert.ok(is[i][0] || !met);
    });
    routes += !!now.info.route;
  }
  assert.ok(routes > 200 && ready > 200, `${routes} ${ready}`);
});

// A street on which all three neighbours are happy and every party wish is met, built on empty mist.
function busy(no) {
  const start = west(no), end = east(no), road = [0, 1, 2, 3, 4].map(x => start + x);
  for (let i = start + 4; i !== end; i += Math.sign(end - i) * 5) road.push(i + Math.sign(end - i) * 5);
  let land = road.reduce((l, i) => put(l, i, { id: 'road' }), mist());
  const free = () => [...land.keys()].filter(i => !land[i]);
  const place = (id, spots) => { land = put(land, spots[0], { id }); return spots[0]; };
  const roadside = () => free().filter(i => beside[i].some(j => road.includes(j)));
  for (const id of ['flat', 'flat', 'shop', 'shop', 'factory', 'wind', 'garden']) place(id, roadside());
  const home = place('home', free().filter(i => beside[i].some(j => j >= 0 && !land[j])));
  place('porch', free().filter(i => beside[home].includes(i)));
  while (free().length) place('park', free());
  return land;
}

test('an order pays once for each island, also after a swap, a clearing and a rebuild', () => {
  const p = { bananas: 0, town: { v: 1, plans, current: 0, badges: 1, districts: Array.from({ length: 7 }, (_, n) => { const t = starter(n); t[3] = lot('fountain'); return t; }) }, townOrders: [7, 2] };
  const old = JSON.stringify([p.town, p.townOrders]), sea = readSea(p);
  assert.equal(builds(p).length, 7);
  assert.ok(served(p, 0, 0) && served(p, 1, 1) && !served(p, 1, 0) && partied(p, 0) && !partied(p, 1));
  assert.ok(saveIsle(p, p.sea, 1, busy(1), 0, yes));
  assert.equal(numberOf(readSea(p).isles[1]), 1);
  const { profit } = quote(readSea(p).isles[1], 0);
  assert.equal(serve(p, p.sea, 1, 0, profit + 1, yes), false);
  assert.ok(serve(p, p.sea, 1, 0, profit, yes));
  assert.equal(p.bananas, profit);
  assert.equal(serve(p, p.sea, 1, 0, profit, yes), false);
  assert.equal(serve(p, p.sea, 1, 1, quote(readSea(p).isles[1], 1).profit, yes), false);
  assert.ok(swap(p, p.sea, 1, 0, yes));
  assert.ok(swap(p, p.sea, 4, 0, yes));
  assert.equal(numberOf(readSea(p).isles[4]), 1);
  assert.equal(serve(p, p.sea, 4, 0, profit, yes), false);
  assert.ok(saveIsle(p, p.sea, 4, mist(), 0, yes));
  assert.ok(saveIsle(p, p.sea, 4, busy(1), 0, yes));
  assert.equal(serve(again(p), undefined, 4, 0, profit, yes), false);
  assert.equal(serve(p, p.sea, 4, 0, profit, yes), false);
  assert.equal(p.bananas, profit);
  assert.equal(JSON.stringify([p.town, p.townOrders]), old);
  assert.deepEqual([0, 1].map(i => earned(p, i)), [7, 2]);
  assert.equal(sea.isles.length, own);
});

test('new islands count on from the old streets, and clearing one gives no fresh number', () => {
  const p = { bananas: 500, town: { v: 1, plans, current: 0, districts: [starter(0), starter(1), starter(2)] }, townOrders: [1, 0, 0] };
  assert.deepEqual(readSea(p).isles, Array(own).fill(null));
  for (let round = 0; round < 3; round++) for (let n = 0; n < own; n++) {
    assert.ok(saveIsle(p, p.sea, n, busy(3 + n), 0, yes));
    assert.equal(numberOf(readSea(again(p)).isles[n]), 3 + n);
    for (const who of [0, 1, 2]) assert.equal(serve(p, p.sea, n, who, quote(readSea(p).isles[n], who).profit, yes), !round, `${n} ${who}`);
    assert.ok(saveIsle(p, p.sea, n, mist(), 0, yes));
  }
  assert.equal(nextNumber(p, readSea(p)), 8);
});

test('the party gives its present once for every island, and a failed save gives and takes nothing', () => {
  const p = { bananas: 500, town: { v: 1, plans, current: 0, districts: [starter(0)] } };
  let given = 0;
  const persist = prize => { given += prize ? 1 : 0; return true; };
  for (let n = 0; n < own; n++) {
    const land = busy(1 + n), water = p.groveLand?.water || 0;
    assert.ok(saveIsle(p, p.sea, n, land, 0, persist));
    assert.deepEqual(wishes(view(readSea(p).isles[n])).filter(([met]) => !met), []);
    assert.equal(given, n + 1);
    assert.equal(p.groveLand.water, water + 1);
    assert.ok(partied(p, 1 + n));
    assert.ok(saveIsle(p, p.sea, n, mist(), 0, persist));
    assert.ok(saveIsle(p, p.sea, n, land, 0, persist));
    assert.equal(given, n + 1);
  }
  for (const fail of [() => false, () => { throw new Error('full'); }]) {
    const before = again(p), { profit, ready } = quote(readSea(p).isles[0], 0);
    assert.ok(ready);
    assert.equal(serve(p, p.sea, 0, 0, profit, fail), false);
    assert.deepEqual(again(p), before);
  }
  const fresh = { bananas: 500, town: p.town }, empty = again(fresh);
  assert.equal(saveIsle(fresh, undefined, 0, busy(1), 0, () => false), false);
  assert.deepEqual(again(fresh), empty);
});

// The order of the wishes comes back every eight islands. One road, and on the rest only what is asked for.
function party(no) {
  const start = west(no), end = east(no), road = [0, 1, 2, 3, 4].map(x => start + x);
  for (let i = start + 4; i !== end; i += Math.sign(end - i) * 5) road.push(i + Math.sign(end - i) * 5);
  let land = road.reduce((l, i) => put(l, i, { id: 'road' }), mist());
  const free = () => [...land.keys()].filter(i => !land[i]), order = no % 8;
  const place = (id, spots) => { land = put(land, spots[0], { id }); return spots[0]; };
  const roadside = () => free().filter(i => beside[i].some(j => road.includes(j)));
  // A short road gets a side street, so that every door the wishes ask for has a place.
  while (roadside().length < 9) {
    const doors = i => new Set([...roadside(), ...beside[i].filter(j => j >= 0 && !land[j])]).size;
    road.push(place('road', roadside().sort((a, b) => doors(b) - doors(a))));
  }
  const home = place('home', roadside().reverse());
  if (order === 2) place('porch', free().filter(i => beside[home].includes(i)));
  place('home', roadside());
  if ([1, 3, 4, 6, 7].includes(order)) place('wind', roadside());
  if ([4, 6, 7].includes(order)) for (const id of ['home', 'home']) place(id, roadside());
  if ([3, 6].includes(order)) for (const id of ['factory', 'shop', 'shop']) place(id, roadside());
  while (free().length) place('garden', free());
  return land;
}

test('the party of every island can be reached with the first eight bananas', () => {
  for (let no = 0; no < 64; no++) {
    const land = party(no);
    assert.deepEqual(wishes(view({ land, no })).filter(([met]) => !met), [], `island ${no}`);
    assert.equal(cost({}, land).total, { 2: 2, 3: 6, 6: 6 }[no % 8] || 0);
  }
  const p = { bananas: 8, groveLand: { seedTypes: 255, starSeeds: 2, water: 4 } };
  for (let n = 0; n < own; n++) assert.ok(saveIsle(p, p.sea, n, party(n), cost(p, party(n)).total, yes));
  assert.equal(p.bananas, 0);
  assert.deepEqual([p.groveLand.starSeeds, p.groveLand.water], [2 + own, 4 + own]);
});

test('Olli waits for a shop with enough power, and nobody orders where no road goes', () => {
  const land = busy(0), at = id => land.findIndex(c => c?.id === id), without = id => put(land, at(id), { id: 'park' });
  assert.deepEqual([0, 1, 2].map(who => quote({ land, no: 0 }, who).ready), [true, true, true]);
  for (const id of ['wind', 'factory']) assert.equal(quote({ land: without(id), no: 0 }, 2).ready, false, id);
  const cut = land.map((c, i) => (i === west(0) ? null : c));
  assert.deepEqual([0, 1, 2].map(who => quote({ land: cut, no: 0 }, who).ready), [false, false, false]);
});
