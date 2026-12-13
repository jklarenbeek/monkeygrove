import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readDesign, seed, turned, keepDesign, layout } from '../src/grove/lanterns.js';
import { boards, solutions, options, admit, festival, nextGoal, Festival } from '../src/grove/festival.js';
import { lanternFrame } from '../src/grove/lantern-frame.js';
import { earlyYears } from '../src/grove/content.js';
import { narrator } from '../src/grove/words.js';
import { festivalCues } from '../src/grove/festival-cues.js';

const design = (rows, paint = 0) => ({ seed, rows, each: 12 / rows, paint });

test('all 18 pairs are reachable from the opening using only visible, legal controls', () => {
  const plan = festival();
  const reached = new Set();
  const queue = [[]];
  while (queue.length) {
    const path = queue.shift();
    const puzzle = new Festival();
    for (const action of path) assert.ok(puzzle.move(action));
    const { rows, each, total } = puzzle.board;
    const id = [rows, each].join(',');
    if (reached.has(id)) continue;
    reached.add(id);
    assert.equal(puzzle.lit, rows * each === 12);
    assert.equal(total, rows * each);
    assert.equal(puzzle.design !== null, puzzle.lit);
    if (!puzzle.lit) for (const step of plan.actions.slice(0, 4)) {
      const probe = new Festival();
      probe.board = puzzle.board;
      if (probe.move(step)) queue.push([...path, step]);
    }
  }
  assert.equal(reached.size, 18);
  assert.deepEqual(reached, new Set(boards.map(({ rows, each }) => [rows, each].join(','))));
  assert.equal(boards.filter((b) => b.total < plan.goal).length, 10);
  assert.equal(boards.filter((b) => b.total > plan.goal).length, 5);
  assert.deepEqual(plan.examples.map(({ rows, each }) => [rows, each]), [[2, 6], [3, 4], [4, 3]]);
});

test('one optional move at a time always leads to a solution from every layout', () => {
  for (const board of boards) {
    const p = new Festival();
    p.board = board;
    const before = { ...board };
    const hint = p.hint();
    assert.deepEqual(p.board, before);
    assert.equal(!hint, board.total === 12);
    for (let i = 0; i < 6 && !p.lit; i++) assert(p.move(p.hint()));
    assert(p.lit);
    assert.equal(p.hint(), null);
    assert.equal(p.move('addLight'), false);
  }
  assert.equal(layout(2, 0), null);
  assert.equal(layout(2, 7), null);
  assert.equal(layout('3', 4), null);
});

test('turning preserves the total, gives a distinct layout and never invents six strings', () => {
  for (const b of boards) {
    const flip = turned(b);
    if (b.each < 2 || b.each > 4 || b.rows === b.each) assert.equal(flip, null);
    else {
      assert.equal(b.total, flip.total);
      assert.deepEqual(turned(flip), b);
    }
  }
  const p = new Festival(design(3));
  assert(p.move('turn'));
  assert.deepEqual(p.design, design(4));
  assert(p.move('turn'));
  assert.deepEqual([...p.found], [3, 4]);
  p.another(false);
  assert.equal(p.target.rows, 2);
  assert(p.move('removeRow'));
  for (let i = 0; i < 4; i++) assert(p.move('addLight'));
  assert.equal(p.found.size, 3);
  assert.equal(p.move('turn'), false);
  assert.deepEqual(p.design, design(2));
  assert(p.move('paint'));
  assert.deepEqual(p.design, design(2, 1));
  assert.equal(p.found.size, 3);
});

test('every admitted alternative is replayable using the same game and hints as a child', () => {
  for (const early of [false, true]) for (const { rows } of solutions) for (let mask = 0; mask <= 7; mask++) {
    const seen = [2, 3, 4].filter((r) => mask & (1 << (r - 2)));
    const from = design(rows);
    const ctx = options(from, seen, early, 1);
    assert(ctx.allowed.length > 0);
    const local = nextGoal(ctx);
    const normal = new Festival(from);
    normal.found = new Set(seen);
    normal.another(early);
    assert.deepEqual(normal.target, local);
    for (const choice of ctx.allowed) {
      const target = admit(ctx, { key: ctx.key, choice });
      assert.notEqual(target.rows, rows);
      if (solutions.some((b) => b.rows !== rows && !seen.includes(b.rows))) assert(!seen.includes(target.rows));
      if (early) assert(!target.rotate);
      const game = new Festival(from);
      game.found = new Set(seen);
      game.another(early, { key: ctx.key, choice });
      assert.deepEqual(game.target, target);
      assert(!game.lit);
      for (let step = 0; step < 9 && !game.lit; step++) {
        const action = game.hint();
        if (target.rotate) assert.equal(action, 'turn');
        assert(game.move(action));
      }
      assert.equal(game.lit, true);
      assert.deepEqual(game.board, target.example);
    }
  }
});

test('the local selector refuses unknown, stale, impossible, repeated and out-of-stage suggestions', () => {
  const ctx = options(design(3), [3], false, 1);
  const reply = { key: ctx.key, choice: 'four' };
  const expected = nextGoal(ctx);
  assert.equal(expected.rows, 2);
  assert.equal(nextGoal(ctx, reply).rows, 4);
  for (const value of [null, 'four', { ...reply, text: '<img>' }, { ...reply, choice: 'three' },
    { ...reply, choice: 'constructor' }, { ...reply, choice: 'five' }, { ...reply, key: 'stale' }]) {
    assert.equal(admit(ctx, value), null);
    assert.deepEqual(nextGoal(ctx, value), expected);
  }
  assert.equal(admit(options(design(3), [3], false, 2), reply), null);
  assert.equal(options(design(6), [], false, 1), null);
  assert.equal(options(design(3), [7], true, 1), null);
  assert.equal(nextGoal(null), null);
  for (const context of [options(design(3), [4], false, 1), options(design(4), [], true, 1),
    options(design(2), [2], false, 2)]) {
    assert.equal(admit(context, { key: context.key, choice: 'turn' }), null);
  }
  assert(earlyYears({ groep: 2 }));
  assert(earlyYears({ stageSource: 'parent', confirmedStage: 'grade_1' }));
  assert(!earlyYears({ groep: 5 }));
});

test('only solved finite designs survive a round trip, never arbitrary content, mastery or flags', () => {
  const profile = { math: { level: 2 }, flags: { harbour: true }, story: {}, grove: { sharing: { total: 9 } } };
  const before = structuredClone(profile);
  const valid = design(3);
  const save = (d) => keepDesign(profile, d, () => profile, () => true);
  for (const d of ['<script>', [], true, {}, { ...valid, seed: 'v0' }, { ...valid, rows: 4 },
    { ...valid, each: 3.5 }, { ...valid, each: '4' }, { ...valid, paint: 3 }, { ...valid, paint: -1 },
    { ...valid, text: 'Hi' }, { ...valid, flags: {} }, { ...valid, math: {} }, design(1)]) {
    assert.equal(readDesign(d), null);
    assert.equal(save(d), false);
    assert.deepEqual(profile, before);
  }
  assert(save(valid));
  valid.paint = 2;
  assert.deepEqual(profile.workshop, design(3));
  assert.deepEqual(new Festival(JSON.parse(JSON.stringify(profile.workshop))).design, design(3));
  assert.equal(keepDesign(profile, valid, () => ({}), () => true), false);
  assert.equal(keepDesign(profile, valid, () => profile, () => false), false);
  assert.equal(keepDesign(profile, null, () => profile, () => false), false);
  assert.deepEqual(profile.workshop, design(3));
  assert(save(null));
  assert.deepEqual(profile, before);
});

test('the island and workshop draw the exact same rows including 24 distinct positions on overfill', () => {
  const { mesh, hang } = lanternFrame();
  for (const board of boards) {
    const lights = new Map();
    hang(board, 2, board.total === 12, (x, y, colour) => {
      if (!lights.has(y)) lights.set(y, new Set());
      lights.get(y).add(x);
      assert(Number.isInteger(colour));
    });
    assert.equal(lights.size, board.rows);
    for (const row of lights.values()) assert.equal(row.size, board.each);
    assert(mesh.count <= mesh.instanceMatrix.count);
    assert(Number.isFinite(mesh.boundingSphere.radius));
  }
  mesh.geometry.dispose();
  mesh.material.dispose();
  mesh.dispose();
});

test('both local catalogues render all lantern cues without exposing a placeholder', () => {
  const say = narrator(festivalCues);
  for (const id of Object.keys(festivalCues)) for (const lang of ['nl', 'en']) {
    const line = say(id, lang, { n: 3, r: 4, total: 12 });
    assert.ok(line && !/[{}<>]/.test(line));
  }
});

test('a quarter turn carries every coloured lantern from its original spot to the new row', () => {
  const { mesh, hang } = lanternFrame();
  const positions = (board, angle) => {
    const lights = [];
    hang(board, 0, true, (x, y, colour) => lights.push([Math.round(x * 1000) || 0, Math.round(y * 1000), colour]), angle);
    return lights.sort();
  };
  for (const board of boards) {
    const target = turned(board);
    if (!target) continue;
    const angle = target.rows > target.each ? Math.PI / 2 : -Math.PI / 2;
    assert.deepEqual(positions(target, angle), positions(board, 0));
    const midway = positions(target, angle / 2);
    assert.equal(new Set(midway.map(([x, y]) => [x, y].join(','))).size, board.total);
  }
  mesh.geometry.dispose();
  mesh.material.dispose();
  mesh.dispose();
});
