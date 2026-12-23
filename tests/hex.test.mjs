import { test } from 'vitest';
import assert from 'node:assert/strict';
import { archipelago } from '../src/atlas/grove.js';
import { TEMPLATES } from '../src/chamber/templates.js';
import { parseLayout } from '../src/chamber/layout.js';
import { district, join, chooseDistrict, pier } from '../src/town/life.js';
import { readTown, starter, lot } from '../src/town/plan.js';
import { around, crossing, hexes, fits, turn, shores, coast, saveCoast, centre, landmark,
  patterns, chartFor, infill } from '../src/town/hex.js';

const route = [[10, 0, 0], [5, 1, 0], [13, 2, 5], [11, 0, 0]];
const save = (p, move, persist = () => true) => saveCoast(p, p.town, p.coasts, move, persist);
const rows = archipelago(TEMPLATES.hub[0]);
const build = (moves = route) => {
  const p = { bananas: 0 };
  for (const move of moves) assert(save(p, move));
  return p;
};

test('six reciprocal neighbours, clockwise turns and matching all occupied sides', () => {
  assert.equal(hexes.length, 19);
  assert.deepEqual(around[9], [10, 14, 13, 8, 4, 5]);
  around.forEach((row, i) => row.forEach((j, k) => {
    if (j >= 0) assert.equal(around[j][(k + 3) % 6], i);
  }));
  assert.equal(turn('abcdef', 1), 'fabcde');
  for (const pattern of patterns) assert.equal(turn(turn(pattern, 5), 1), pattern);
  const { board } = coast();
  assert(!fits(board, 11, patterns[0]));
  assert(!fits(board, 9, patterns[0]));
  assert(!fits(board, 10, patterns[1]));
  assert(fits(board, 10, patterns[0]));
  assert(fits(board, 5, turn(patterns[5], 1)));
  const next = chartFor(build(route.slice(0, 1)), 0);
  assert.deepEqual(shores(next.board, 5).filter(Boolean), ['g', 'w']);
  assert(!fits(next.board, 5, turn(patterns[5], 1)));
  assert(fits(next.board, 5, patterns[1]));
});

test('no free copies, distant or bad turns, stale districts or stale coast writes', () => {
  const p = { bananas: 42 };
  for (const m of [null, [], [9,0,0], [10,6,0], [11,0,0], [10,0,6], [10,0,-1],
    [10,1,0], [10,0,1.5], ['10',0,0], [10,7,0], [-1,0,0], [99,0,0], [10,0,0,2]]) {
    assert(!save(p, m));
    assert.deepEqual(p, { bananas: 42 });
  }
  assert(!save(p, route[0], () => false));
  assert.deepEqual(p, { bananas: 42 });
  assert(save(p, route[0]));
  assert(!save(p, route[0]));
  assert(!saveCoast(p, undefined, p.coasts, route[1], () => true));
  assert(!saveCoast(p, p.town, undefined, route[1], () => true));
  const raw = { v: 1, moves: [route[0], [{ toString: null }, 1, 1], route[1]], lit: 1 };
  assert.deepEqual(coast(raw), chartFor(p, 0));
  assert.deepEqual(coast({ ...raw, v: 2 }), coast());
  assert.equal(infill(coast().board, 10), undefined);
});

test('count each seam once, keep gift across reload and undo, recover a failed delivery', () => {
  const p = build(route.slice(0, -1)), before = structuredClone(p);
  assert(!save(p, route.at(-1), () => { throw Error('full'); }));
  assert.deepEqual(p, before);
  assert(save(p, route.at(-1)));
  const state = chartFor(p, 0);
  assert.deepEqual(state.stock, { r: 2, w: 1, v: 1, g: 2 });
  assert(state.ready && state.lit);
  assert.equal(p.groveLand.water, 1);
  assert.equal(p.groveLand.seedTypes, 3);
  const again = JSON.parse(JSON.stringify(p));
  assert(save(again, null));
  assert(chartFor(again, 0).lit && !chartFor(again, 0).ready);
  assert(save(again, route.at(-1)));
  assert.deepEqual(again, p);
  assert.equal(p.bananas, 0);
  assert.deepEqual(p.town, readTown());
  assert.equal(p.townOrders, undefined);
});

test('district land and live paint follow the saved street without crossing into the next district', () => {
  const p = build();
  const first = district(p);
  assert.equal(landmark(first.tiles, first.coast.board, 9).paint, 0);
  p.town.districts[0][5] = lot('home', 3, 1);
  assert.deepEqual(landmark(district(p).tiles, first.coast.board, 9), lot('home', 3, 1));
  p.town.districts.push(starter(1));
  assert(chooseDistrict(p, p.town, 1, () => true));
  assert.equal(district(p).coast, null);
  assert.equal(join(rows, district(p))[0].length, pier.x + 12);
  assert(save(p, route[0]));
  assert.equal(district(p).coast.moves.length, 1);
  assert(chooseDistrict(p, p.town, 0, () => true));
  assert.deepEqual(district(p).coast, first.coast);
});

function checkPaths(p) {
  const d = district(p);
  const { cells } = parseLayout(join(rows, d));
  d.coast.board.forEach((sides, i) => {
    if (!sides) return;
    const c = centre(i);
    if (i === 7 || landmark(d.tiles, d.coast.board, i)) cells[c.z][c.x].walk = false;
  });
  const queue = [[crossing.x - 1, crossing.z]];
  for (const [x, z] of queue) {
    for (const [dx, dz] of [[1,0],[0,1],[-1,0],[0,-1]]) {
      const c = cells[z + dz]?.[x + dx];
      if (x + dx < crossing.x || !c?.walk) continue;
      c.walk = false;
      queue.push([x + dx, z + dz]);
    }
  }
  assert(!cells.some(r => r.slice(crossing.x).some(c => c?.walk)));
}

test('even a tight gap can always be filled, and each extension is reachable on foot', () => {
  let stitched = 0;
  for (let seed = 0; seed < 12; seed++) {
    const p = build([]);
    for (let step = 0; step < 16; step++) {
      const { board } = chartFor(p, 0);
      const positions = hexes.map((_, i) => i).filter(i => !board[i] && shores(board, i).some(Boolean));
      const i = positions[(seed * 7 + step * 3) % positions.length];
      const choices = patterns.flatMap((piece, id) => around[i].flatMap((_, n) =>
        fits(board, i, turn(piece, n)) ? [[i, id, n]] : []));
      const patch = infill(board, i);
      assert.equal(!!patch, !choices.length);
      if (patch) stitched++;
      assert(save(p, patch ? [i, patterns.length, 0] : choices[(seed + step) % choices.length]));
      checkPaths(p);
    }
    assert(chartFor(p, 0).board.every(Boolean));
    const full = chartFor(p, 0);
    assert.equal(full.moves.length, 16);
    assert(full.ready && full.lit && full.swim);
    assert.equal(p.groveLand.water, 1);
  }
  assert(stitched > 0);
});

test('only a river connected to the home spring brings the ducklings out to swim', () => {
  const p = build();
  assert.deepEqual(chartFor(p, 0).river, [9, 5]);
  assert(save(p, [6, 1, 3]));
  assert.deepEqual(chartFor(p, 0).river, [9, 5, 6]);
  assert(save(p, null));
  assert.deepEqual(chartFor(p, 0).river, [9, 5]);
  assert.equal(p.groveLand.water, 1);
});

test('a village links to a real address, follows a repaint and falls back when a house moves', () => {
  const p = build(route.slice(0, 2));
  assert(!save(p, [13,2,5,10])); // road
  assert(!save(p, [13,2,5,25]));
  assert(save(p, [13,2,5,7]));
  const selected = () => {
    const { tiles, coast: { board, moves } } = district(p);
    return landmark(tiles, board, 13, moves);
  };
  assert.deepEqual(selected(), lot('shop'));
  p.town.districts[0][7] = lot('shop', 2, 1);
  assert.deepEqual(selected(), lot('shop', 2, 1));
  p.town.districts[0][7] = null;
  assert.deepEqual(selected(), lot('home'));
  assert.equal(district(p).coast.moves.length, 3);
});

test('a linked final tile earns a Starflower once, including write failure and undo', () => {
  const p = build(route.slice(0, -1));
  const garden = p.groveLand = { seedTypes: 255, starSeeds: 4, water: 2 };
  const last = route.at(-1), site = { cell: last[0], ref: 'garden' };
  const link = persist => saveCoast(p, p.town, p.coasts, last, persist, site);
  const old = p.coasts;
  assert(!link(() => false));
  assert.equal(p.coasts, old);
  assert.equal(p.groveLand, garden);
  let prize;
  assert(link(gift => { prize = gift; return true; }));
  assert.deepEqual(prize, { seed: 8, water: 1 });
  assert.equal(p.groveLand.starSeeds, 5);
  assert.equal(p.groveLand.water, 3);
  assert.deepEqual(p.coasts[0].links, [[11,'garden']]);
  assert(save(p, null));
  assert(link(gift => { prize = gift; return true; }));
  assert.equal(prize, null);
  assert.equal(p.groveLand.starSeeds, 5);
  assert.equal(p.groveLand.water, 3);
});
