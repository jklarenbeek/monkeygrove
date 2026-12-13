import { test } from 'vitest';
import assert from 'node:assert/strict';
import { Rng } from '../src/rng.js';
import { finishRound, readTrail } from '../src/math/trail.js';
import { signals, mission, ready, nudge, journey, adjust, canMove, lit, timeText } from '../src/villages/moon.js';

function solve(board) {
  for (let i = 0; i < 25; i++) {
    const next = nudge(board);
    if (next === 'send') break;
    assert(canMove(board, next));
    assert(adjust(board, next));
  }
  assert(ready(board));
  assert.equal(nudge(board), 'send');
  if (board.id === 'tide') assert.equal(board.now, (board.start + board.wait) % 720);
  if (board.id === 'beam') assert.equal(lit(board) * board.d, board.size * board.n);
  if (board.id === 'pilot') assert.deepEqual([board.x, board.y], [board.dx, board.dy]);
}

for (const id of signals) test(id + ' has a real solution from the initial position and after a detour at every level', () => {
  const rng = new Rng(id);
  for (const level of [0, 1, 2]) for (let i = 0; i < 180; i++) {
    const old = { trail: { [id]: { level, round: i, recent: [] } } };
    const { value: b } = mission(old, id, level);
    const before = structuredClone(b);
    assert(!ready(b));
    assert(!adjust(b, -1) && !adjust(b, 10) && !adjust(b, .5));
    nudge(b);
    assert.deepEqual(b, before);
    solve(before);
    for (let k = 0; k < 15; k++) adjust(b, rng.int(0, b.lamps ? b.size - 1 : 3));
    solve(b);
  }
});

test('the tide clock wraps through midday and midnight with matching minutes', () => {
  assert.deepEqual([0, 75, 710, 720].map(timeText), ['12:00', '1:15', '11:50', '12:00']);
  const b = { id: 'tide', now: 0, step: 5 };
  for (const i of [1, 3]) adjust(b, i);
  assert.equal(b.now, 655);
  for (const i of [0, 2]) adjust(b, i);
  assert.equal(b.now, 0);
});

test('the reunion needs all three games, in any order. Assisted play earns the story too', () => {
  const p = {};
  assert.equal(journey().next, 'tide');
  for (let trip = 0; trip < 4; trip++) {
    for (const id of ['pilot', 'beam', 'tide']) {
      const { attempt, value } = mission(p, id, 1);
      solve(value);
      assert.equal(journey(p.trail).trips, trip);
      finishRound(p, { ...attempt, helped: id === 'pilot' });
      p.trail = readTrail(JSON.parse(JSON.stringify(p.trail)));
    }
    assert.equal(journey(p.trail).trips, trip + 1);
    assert.equal(p.trail.pilot.solo, 0);
    assert.deepEqual(journey(p.trail).found, [false, false, false]);
  }
  assert.equal(p.trail.pilot.level, 0);
  assert.equal(p.trail.tide.level, 2);
});
