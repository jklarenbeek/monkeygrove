import { test } from 'vitest';
import assert from 'node:assert/strict';
import { lot, starter } from '../src/town/plan.js';
import { around, chartFor, coast, fits, hexes, infill, landmark, patterns, shores, turn } from '../src/town/hex.js';

// The rules by which an old shore is read. Nobody lays these pieces any more, but the saves are full of them.
const route = [[10, 0, 0], [5, 1, 0], [13, 2, 5], [11, 0, 0]];
const read = (moves = route, more) => coast({ v: 1, moves, ...more });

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
  const next = read(route.slice(0, 1)).board;
  assert.deepEqual(shores(next, 5).filter(Boolean), ['g', 'w']);
  assert(!fits(next, 5, turn(patterns[5], 1)));
  assert(fits(next, 5, patterns[1]));
});

test('reading stops at the first piece that cannot lie there', () => {
  for (const m of [null, [], [9,0,0], [10,6,0], [11,0,0], [10,0,6], [10,0,-1],
    [10,1,0], [10,0,1.5], ['10',0,0], [10,7,0], [-1,0,0], [99,0,0], [10,0,0,2], [13,2,5,25], [{ toString: null }, 1, 1]]) {
    assert.deepEqual(read([m, ...route]).moves, []);
  }
  assert.deepEqual(read([...route, route[0]]).moves, route);
  assert.deepEqual(coast({ v: 2, moves: route }), coast());
  assert.equal(infill(coast().board, 10), undefined);
  assert.deepEqual(read(route, { lit: 1 }).lit, false);
});

test('each seam counts once, and only a river from the home spring is found', () => {
  assert.deepEqual(read().stock, { r: 2, w: 1, v: 1, g: 2 });
  assert(read().ready);
  assert.deepEqual(read().river, [9, 5]);
  assert.deepEqual(read([...route, [6, 1, 3]]).river, [9, 5, 6]);
});

test('even a tight gap can always be filled', () => {
  let stitched = 0;
  for (let seed = 0; seed < 12; seed++) {
    const moves = [];
    for (let step = 0; step < 16; step++) {
      const { board } = read(moves);
      const positions = hexes.map((_, i) => i).filter(i => !board[i] && shores(board, i).some(Boolean));
      const i = positions[(seed * 7 + step * 3) % positions.length];
      const choices = patterns.flatMap((piece, id) => around[i].flatMap((_, n) =>
        fits(board, i, turn(piece, n)) ? [[i, id, n]] : []));
      const patch = infill(board, i);
      assert.equal(!!patch, !choices.length);
      if (patch) stitched++;
      moves.push(patch ? [i, patterns.length, 0] : choices[(seed + step) % choices.length]);
    }
    const full = read(moves);
    assert.equal(full.moves.length, 16);
    assert(full.board.every(Boolean) && full.ready && full.swim);
  }
  assert(stitched > 0);
});

test('a village shows the house it was linked to, and falls back when that house is gone', () => {
  const tiles = starter(0), { board, moves } = read([...route.slice(0, 2), [13,2,5,7]]);
  assert.deepEqual(landmark(tiles, board, 13, moves), lot('shop'));
  tiles[7] = lot('shop', 2, 1);
  assert.deepEqual(landmark(tiles, board, 13, moves), lot('shop', 2, 1));
  tiles[7] = null;
  assert.deepEqual(landmark(tiles, board, 13, moves), lot('home'));
});

test('forged, doubled and empty addresses of linked buildings are left out', () => {
  const links = refs => read(route, { links: refs }).links;
  assert.deepEqual(links([[10,5],[5,5],[10,6]]), [[10,5]]);
  assert.deepEqual(links([[5,5,1],[9,0],null,[10,'home'],[10,25],[10,-1],[10,.5]]), []);
  const p = { town: { v: 1, plans: [], current: 0, districts: [starter(0)] }, coasts: [{ v: 1, moves: route, links: [[10,19],[5,5],[11,'garden']] }] };
  assert.deepEqual(chartFor(p, 0).links, [[5,5],[11,'garden']]);
});
