import { phrase } from '../src/i18n/text.js';
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { album, finish, invited, recordHelp } from '../src/splash/album.js';
import { arrows, hit, move, puzzle, route } from '../src/splash/pool.js';
import { islandDay } from '../src/seasons.js';

const day = islandDay(new Date(2026, 11, 13, 9));
const player = (groep = 8) => ({ curriculum: { groep, ageAtStart: 12 }, bananas: 2 });

test('only the school group unlocks the game, regardless of age or practice level', () => {
  for (const n of [null, 1, 2, 3, 4, 5, 6, 7, 9, '8']) {
    const p = player(n);
    p.expeditions = { grade: 8 };
    p.groveLand = { stars: 125 };
    assert(!invited(p));
    assert.equal(finish(p, 0, day, 2), null);
    recordHelp(p, 0, day);
    assert.equal(p.splash, undefined);
    assert.equal(p.bananas, 2);
  }
  assert(invited({ curriculum: { groep: 8 } }));
});

function valid(g, rule) {
  const [left, right] = g.rafts;
  const pairs = Object.values(left.pads).flatMap(a => Object.values(right.pads)
    .filter(b => rule(a, b)).map(b => [a, b]));
  assert.deepEqual(pairs, [g.pair], 'exactly one pair fits the words');
  for (const r of g.rafts) {
    const used = [r.start, ...Object.keys(r.pads).map(Number), ...r.holes];
    assert.equal(new Set(used).size, 4 + r.holes.length);
    assert(used.every(i => i >= 0 && i < 12));
  }
  for (const line of [g.clue, g.hint]) assert(line[0] && line[1]);
  assert(g.par >= 2 && g.par <= 8);
}

test('every number clue has a unique answer and every reachable state has a way out', () => {
  const rules = [
    (a, b) => a + b === 8,
    (a, b) => a * 2 === b,
    (a, b) => a + b === 24 && b - a === 6,
    (a, b) => a * .75 === b,
    (a, b) => a * b === 48 && a > b,
    (a, b) => a + b === 60 && a === 2 * b,
    (a, b) => (a + b + 12) / 3 === 18,
    (a, b) => a + b === 8 && 2 * a + 3 * b === 21,
  ];
  for (const [i, rule] of rules.entries()) {
    const g = puzzle(i, day);
    valid(g, rule);
    assert.equal(g.par, [2, 3, 4, 5, 5, 6, 7, 8][i]);
    const positions = new Map([[g.start.join(), g.start]]);
    for (const pos of positions.values()) {
      const path = route(g, pos);
      assert(path);
      assert(hit(g, path.reduce((p, dir) => move(g, p, dir), pos)));
      for (const d of arrows.keys()) {
        const next = move(g, pos, d);
        positions.set(next.join(), next);
      }
    }
  }
});

test('one arrow controls two rafts, an edge can park one friend and water stops a hop', () => {
  const g = puzzle(1, day);
  assert.deepEqual(move(g, g.start, 3), [9, 9]);
  assert.equal(move(g, g.start, 2), g.start);
  assert.deepEqual(move(puzzle(2, day), [9, 9], 0), [9, 6]);
});

test('the encore follows island time and always has a solution on reflected boards', () => {
  assert.equal(islandDay(new Date(2026, 11, 13, 4, 59)), day - 1);
  assert.equal(islandDay(new Date(2026, 11, 13, 5)), day);
  for (let d = day; d < day + 366; d++) {
    const g = puzzle(8, d);
    const [n, points] = phrase('en-GB', ...g.clue).match(/\d+/g).map(Number);
    const check = [
      (a, b) => a + b === n && a * 2 + b * 5 === points,
      (a, b) => a + b === n && b - a === points,
      (a, b) => a - b === n && b === a * .75,
      (a, b) => a * b === n && 2 * (a + b) === points && a > b,
    ];
    valid(g, check[d % 4]);
    assert.notDeepEqual(g.clue, puzzle(8, d - 1).clue);
    assert(hit(g, route(g, g.start).reduce((p, k) => move(g, p, k), g.start)));
  }
});

test('first clears survive reloads, do not pay twice, and retain first-pass support', () => {
  let p = player();
  assert.equal(finish(p, 1, day, 3), null);
  recordHelp(p, 0, day);
  p = JSON.parse(JSON.stringify(p));
  assert.equal(finish(p, 0, day, 6).reward, 8);
  assert.equal(finish(p, 0, day, 2).reward, 0);
  for (let i = 1; i < 8; i++) finish(p, i, day, 8);
  assert.equal(p.splash.solo, 254);
  assert.equal(p.splash.best[0], 2);
  assert.equal(p.bananas, 66);
  recordHelp(p, 8, day);
  finish(p, 8, day, 12);
  assert.equal(finish(p, 8, day, 8).book.dailyBest, 8);
  assert.equal(p.splash.dailySolo, false);
  assert.equal(finish(p, 8, day + 1, 7).book.dailySolo, true);
  assert.equal(p.bananas, 66);
  assert.deepEqual(album({ best: [4, -1, 3], solo: 255 }).best, [4]);
  assert.equal(album({ best: [4, -1, 3], solo: 255 }).solo, 1);
});
