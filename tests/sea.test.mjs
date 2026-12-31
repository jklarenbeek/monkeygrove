import { test } from 'vitest';
import assert from 'node:assert/strict';
import { character, mainOf, mains, ownOf, seating, seats } from '../src/sea/rings.js';
import { berth, beside, cells, facing, joined, kinds, meadow, move, network, put, read, write } from '../src/sea/isle.js';
import { builds, carry, own, shore, street } from '../src/sea/carry.js';
import { sea, spots } from '../src/sea/chart.js';
import { around, chartFor, coast, fits, hexes, infill, patterns, turn } from '../src/town/hex.js';
import { area, east, encode, kits, limit, lot, neighbours, starter, survey, west } from '../src/town/plan.js';

function dice(seed) {
  return n => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
}
const randomStreet = roll => Array.from({ length: area }, () => {
  const k = roll(10);
  return k < 4 ? lot('road') : k < 6 ? null : lot(kits[roll(kits.length)].id, roll(6), roll(3));
});
function randomMoves(roll) {
  const moves = [];
  for (let left = 1 + roll(16); left; left--) {
    const { board } = coast({ v: 1, moves }), legal = [];
    hexes.forEach((_, i) => {
      if (board[i]) return;
      patterns.forEach((p, id) => { for (let n = 0; n < 6; n++) if (fits(board, i, turn(p, n))) legal.push([i, id, n]); });
      if (infill(board, i)) legal.push([i, patterns.length, 0]);
    });
    if (!legal.length) break;
    moves.push(legal[roll(legal.length)]);
  }
  return moves;
}

test('four main islands, twelve seats and forty-eight islands of your own make sixty-four', () => {
  assert.equal(mains.length, 4);
  assert.equal(new Set(seats).size, 12);
  for (const m of mains) assert.equal(seats.filter(s => mainOf(s) === m).length, 3);
  for (const s of seats) assert.equal(ownOf(s).length, 4);
  assert.equal(new Set([...mains, ...seats, ...seats.flatMap(ownOf)]).size, 64);
  // Four children on one device start at four different main islands.
  assert.equal(new Set(seats.slice(0, 4).map(mainOf)).size, 4);
  assert.equal(new Set(Array.from({ length: 64 }, (_, i) => JSON.stringify(character(i)))).size, 64);
});

test('an explorer keeps a seat, and two never share one', () => {
  const a = { sea: { seat: seats[2] } }, b = { sea: { seat: seats[2] } }, c = {}, d = { sea: { seat: mains[0] } };
  const taken = seating([c, a, b, d]);
  assert.equal(taken.get(a), seats[2]);
  assert.equal(new Set(taken.values()).size, 4);
  assert.ok([...taken.values()].every(s => seats.includes(s)));
  const crowd = Array.from({ length: 14 }, () => ({}));
  assert.equal(seating(crowd).size, 12);
});

test('six neighbours look back at each other, and the four of a square plot are among them', () => {
  beside.forEach((list, i) => {
    list.forEach((j, k) => { if (j >= 0) assert.equal(beside[j][facing(k)], i); });
    for (const j of neighbours(i)) assert.ok(list.includes(j));
  });
  assert.equal(new Set(berth).size, hexes.length);
  around.forEach((list, i) => list.forEach((j, k) => { if (j >= 0) assert.equal(beside[berth[i]][k], berth[j]); }));
});

test('every old street reaches the same houses and the same flag', () => {
  const roll = dice(5);
  for (let n = 0; n < 3000; n++) {
    const index = roll(limit), tiles = n < limit ? starter(n) : randomStreet(roll), at = n < limit ? n : index;
    const { land } = street(tiles, at), old = survey(tiles, at);
    const reach = tiles[west(at)]?.id === 'road' ? network(land, west(at), 'r') : new Set();
    // A front door is the end of a way. Only roads lead on.
    for (const i of reach) assert.ok(land[i]);
    const roads = new Set(tiles[west(at)]?.id === 'road' ? [west(at)] : []), doors = new Set();
    for (const i of roads) beside[i].forEach((j, k) => {
      if (joined(land, i, k)) (tiles[j].id === 'road' ? roads : doors).add(j);
    });
    assert.deepEqual([...roads].sort(), [...old.roads.keys()].sort());
    assert.deepEqual([...doors].sort(), [...old.connected].sort());
    assert.equal(roads.has(east(at)), !!old.route);
    land.forEach((c, i) => assert.deepEqual(c && lot(c.id, c.paint, c.style), tiles[i]));
  }
});

test('every old shore keeps its land, its river and its roads', () => {
  const roll = dice(9);
  for (let n = 0; n < 600; n++) {
    const chart = coast({ v: 1, moves: randomMoves(roll) }), { land } = shore(chart, starter(0), 0);
    assert.equal(land.filter(Boolean).length, chart.board.filter(Boolean).length);
    chart.board.forEach((sides, i) => {
      assert.equal(land[berth[i]]?.sides ?? null, sides);
      if (sides) around[i].forEach((j, k) => {
        const was = chart.board[j]?.[facing(k)] === sides[k] && sides[k] !== 'g' ? sides[k] : null;
        assert.equal(joined(land, berth[i], k), was);
      });
    });
  }
});

test('an island survives being written down, and damaged writing is refused', () => {
  const roll = dice(3);
  for (let n = 0; n < 300; n++) {
    const isle = n % 2 ? street(randomStreet(roll), n % limit) : shore(coast({ v: 1, moves: randomMoves(roll) }), starter(0), 0);
    const text = JSON.stringify(write(isle));
    assert.ok(text.length < 1024);
    assert.deepEqual(read(JSON.parse(text)), isle);
  }
  const good = write(street(starter(0), 0)), bad = change => { const c = structuredClone(good); change(c); return read(c); };
  assert.equal(read(null), null);
  assert.equal(bad(c => { c.v = 2; }), null);
  assert.equal(bad(c => { c.from = [0, 32]; }), null);
  assert.equal(bad(c => { c.land.push(c.land[0]); }), null);
  assert.equal(bad(c => { c.land[0][1] = kinds.length; }), null);
  assert.equal(bad(c => { c.land[0][2] = 6; }), null);
  assert.equal(bad(c => { c.land[0][4] = 'gggggx'; }), null);
  assert.equal(bad(c => { c.land[0][0] = cells; }), null);
});

test('the oldest builds fill the islands, the others wait whole, and the old save is untouched', () => {
  assert.deepEqual(builds({}), []);
  const roll = dice(21), districts = Array.from({ length: 5 }, () => randomStreet(roll));
  districts.push(starter(5));
  const p = { bananas: 7, townOrders: [7, 1], town: { v: 1, plans: kits.filter(k => k.price).map(k => k.id), districts, current: 2, badges: 3 },
    coasts: [{ v: 1, moves: randomMoves(roll), lit: true }, undefined, { v: 1, moves: randomMoves(roll), lit: false }] };
  const before = structuredClone(p), { isles, shelf } = carry(p);
  assert.deepEqual(p, before);
  assert.equal(isles.length, own);
  assert.deepEqual([...isles, ...shelf].map(i => i.from), [[0, 0], [1, 0], [0, 1], [0, 2], [1, 2], [0, 3], [0, 4]]);
  for (const { land, from: [kind, index] } of [...isles, ...shelf]) {
    if (kind) assert.equal(land.filter(Boolean).length, chartFor(p, index, districts[index]).board.filter(Boolean).length);
    else assert.equal(encode(land.map(c => c && lot(c.id, c.paint, c.style))), encode(districts[index]));
  }
});

test('a linked building, the garden and the signpost stand on the shore they were given', () => {
  const tiles = starter(0), moves = [], roll = dice(2);
  while (moves.length < 4) moves.splice(0, moves.length, ...randomMoves(roll));
  const refs = [5, 'garden', 'district'], links = refs.map((ref, n) => [moves[n][0], ref]);
  const chart = coast({ v: 1, moves, links }, tiles), { land } = shore(chart, tiles, 0);
  assert.equal(chart.links.length, 3);
  assert.deepEqual(links.map(([cell]) => land[berth[cell]].id), [tiles[5].id, 'patch', 'sign']);
  assert.equal(land[berth[7]].id, 'beacon');
});

test('new land joins by itself and leaves the rest of the island alone', () => {
  let land = Array(cells).fill(null);
  land = put(land, 12, { id: 'road' });
  assert.equal(land[12].sides, meadow);
  land = put(land, 13, { id: 'road' });
  assert.equal(joined(land, 12, 0), 'r');
  land = put(land, 14, { id: 'home', paint: 2 });
  assert.equal(joined(land, 13, 0), 'r');
  land = put(land, 11, { id: 'stream' });
  assert.equal(land[11].sides, meadow);
  land = put(land, 10, { id: 'stream' });
  assert.equal(joined(land, 10, 0), 'w');
  assert.deepEqual([...network(land, 12, 'r')].sort(), [12, 13, 14]);
  // A house built on land with a road through it leaves the road open.
  const crossed = land.with(7, { id: 'land', paint: 0, style: 0, sides: 'rggrgg' });
  assert.match(put(crossed, 7, { id: 'home' })[7].sides, /^r..r/);
  const moved = move(land, 14, 18);
  assert.equal(moved[14], null);
  assert.equal(moved[18].paint, 2);
  assert.equal(joined(moved, 13, 1), 'r');
  assert.equal(move(land, 14, 13), land);
  assert.equal(put(land, 25, { id: 'road' }), land);
  assert.equal(put(land, 1, { id: 'castle' }), land);
});

test('the drawn sea shows every island once, with room between them, and mist where nobody has built', () => {
  assert.equal(spots.size, 64);
  const list = [...spots.values()];
  list.forEach((a, i) => {
    assert.ok(Math.hypot(a.at[0] - 200, a.at[1] - 200) + a.size < 197);
    for (const b of list.slice(i + 1)) assert.ok(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) > a.size + b.size);
  });
  const land = put(Array(cells).fill(null), 12, { id: 'land' }), empty = sea({}), some = sea({ isles: new Map([[seats[0], land]]) });
  const drawn = (svg, what) => svg.split(what).length - 1;
  assert.equal(drawn(empty, 'data-isle'), 64);
  assert.equal(drawn(empty, '<ellipse') - drawn(some, '<ellipse'), 2);
  assert.ok(!/NaN|undefined/.test(empty + some));
});
