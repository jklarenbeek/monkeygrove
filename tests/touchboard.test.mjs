import { test } from 'vitest';
import assert from 'node:assert/strict';
import { separate } from '../src/touchboard.js';
import { Rng } from '../src/rng.js';

const off = (q, a, b) => {
  let least = Infinity;
  for (let k = 0; k <= 1; k += .02) least = Math.min(least, Math.hypot(q.x - a.x - (b.x - a.x) * k, q.y - a.y - (b.y - a.y) * k));
  return least;
};

test('labels keep apart, and no stem runs through another number', () => {
  const rng = new Rng('stems');
  let moved = 0, under = 0;
  for (let round = 0; round < 400; round++) {
    const points = [];
    // Six stones close together on a phone, some of them right behind each other.
    for (let i = 0; i < 6; i++) {
      const stone = { x: 60 + rng.float() * 270, y: 330 + rng.float() * 240 };
      const at = separate(points, stone, 390, 190, 742);
      if (Math.hypot(at.x - stone.x, at.y - stone.y) > 20) moved++;
      points.push({ ...at, stone });
    }
    points.forEach((a, i) => points.forEach((b, k) => {
      if (i === k) return;
      assert.ok(Math.abs(a.x - b.x) >= 52 || Math.abs(a.y - b.y) >= 50, `round ${round}: ${i} over ${k}`);
      // A stone right under another label has no way out. Its stem lies below that number.
      if (Math.hypot(b.x - a.stone.x, b.y - a.stone.y) < 20) return void under++;
      assert.ok(off(b, a, a.stone) > 15, `round ${round}: the stem of ${i} runs through ${k}`);
    }));
  }
  assert.ok(moved > 100, 'and the stones were close enough to matter');
  assert.ok(under < 400, `${under} of 12000 pairs`);
});

test('a stone with room around it keeps its label right above it', () => {
  assert.deepEqual(separate([], { x: 200, y: 400 }, 390, 190, 742), { x: 200, y: 386 });
});

test('the explorer who waits among the stones is not hidden behind a number', () => {
  const count = (told) => {
    const rng = new Rng('peekaboo');
    let behind = 0;
    for (let round = 0; round < 400; round++) {
      const points = [], me = { x: 90 + rng.float() * 210, y: 350 + rng.float() * 200 };
      for (let i = 0; i < 6; i++) {
        const stone = { x: 60 + rng.float() * 270, y: 330 + rng.float() * 240 };
        points.push({ ...separate(points, stone, 390, 190, 742, 48, told ? me : null), stone });
      }
      points.forEach((a, i) => points.forEach((b, k) => assert.ok(i === k || Math.abs(a.x - b.x) >= 52 || Math.abs(a.y - b.y) >= 50)));
      if (points.some((q) => Math.abs(q.x - me.x) < 24 && Math.abs(q.y - me.y) < 24)) behind++;
    }
    return behind;
  };
  const before = count(false), after = count(true);
  assert.ok(before > 50, `${before} of 400 rooms before`);
  assert.ok(after <= 4, `${after} of 400 rooms now`);
});
