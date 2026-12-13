import { test } from 'vitest';
import assert from 'node:assert/strict';
import { Shares } from '../src/math/sharing.js';
import { tasks } from '../src/grove/content.js';
import { Quest, openTutor, say } from '../src/grove/quest.js';
import { createMathState, nextProblem, recordResult } from '../src/mathengine.js';
import { Rng } from '../src/rng.js';

for (const [index, task] of tasks.entries()) {
  test(`${task.scene} ${task.total} ÷ ${task.groups} conserves every item, works from both ends and locks once`, () => {
    const { total, groups } = task;
    for (let start = 0; start < groups; start++) {
      const q = new Quest(index);
      const b = q.board;
      const check = () => {
        assert.equal(b.counts.reduce((sum, n) => sum + n, b.pile), total);
        assert(b.pile >= 0 && b.counts.every((n) => n >= 0));
      };
      assert.equal(q.tap(-1), null);
      q.tap(start);
      q.undo();
      check();
      assert.equal(b.pile, total);
      for (let n = 0; n < total - b.remainder; n++) {
        assert.equal(q.state, 'play');
        q.leave();
        assert.equal(q.state, 'play');
        q.tap((start + n) % groups);
        check();
      }
      if (b.remainder) {
        assert.equal(q.state, 'play');
        q.tap(start);
        q.leave();
        assert.equal(q.state, 'play');
        q.undo();
        q.leave();
        check();
      }
      assert.equal(q.state, 'won');
      const final = q.summary();
      assert(final.matchedFirst && !final.aided);
      q.help();
      q.undo();
      assert.equal(q.tap(0), null);
      assert.deepEqual(final, q.summary());
      check();
    }
  });
}

test('deal, move from a full group, undo the move and fix without a reset', () => {
  const q = new Quest(1);
  for (const i of [0, 0, 0, 0, 0, 1]) q.tap(i);
  assert.equal(q.summary(), null);
  assert.equal(q.tap(0), null);
  q.tap(1);
  assert.deepEqual(q.board.counts, [4, 2]);
  q.undo();
  assert.deepEqual(q.board.counts, [5, 1]);
  q.tap(1);
  q.tap(1);
  assert.equal(q.state, 'won');
  assert.equal(q.summary().matchedFirst, false);
  assert.deepEqual(q.summary().firstFull, [5, 1]);
  assert.equal(q.summary().aided, false);
});

test('one support step at a time, repeat requests change strategy and later unaided play fades help', () => {
  const q = new Quest(1);
  assert.equal(q.cue(), 'ferry');
  q.help();
  assert.equal(q.cue(), 'equal');
  q.tap(0);
  q.help();
  assert.equal(q.state, 'pair');
  q.help();
  assert.equal(q.state, 'small');
  q.help();
  assert.equal(q.state, 'play');
  const assisted = new Quest(1);
  assisted.tap(1);
  assisted.help();
  assert.equal(assisted.cue(), 'compare');
  for (const i of [1, 1, 1, 0, 0, 0]) assisted.tap(i);
  assert.equal(assisted.summary().aided, true);
  const retry = new Quest(2, assisted.summary());
  retry.help();
  assert.equal(retry.state, 'pair');
  const independent = new Quest(2, assisted.summary());
  for (const i of [1, 0, 1, 0, 1, 0, 1, 0]) independent.tap(i);
  const next = new Quest(3, independent.summary());
  next.help();
  assert.equal(next.state, 'compare');
  assert.equal(say('left', 'en', { n: 3 }), '3 left');
  assert.equal(say('left', 'nl', { n: 3 }), 'Nog 3');
});

test('Tangle storage rejects stale, switched and failed writes, and keeps one summary per profile', async () => {
  const a = {}, b = {};
  let current = a;
  const store = openTutor(a, () => current, () => true);
  await store.set('sharing', { total: 6 });
  await store.set('sharing', { total: 8 });
  assert.deepEqual(a.grove, { sharing: { total: 8 } });
  const pending = store.set('sharing', { total: 10 });
  current = b;
  await assert.rejects(pending);
  assert.equal(a.grove.sharing.total, 8);
  assert(!b.grove);
  current = null;
  await assert.rejects(store.set('sharing', { total: 2 }));
  const full = openTutor(b, () => b, () => false);
  await assert.rejects(full.set('sharing', { total: 4 }));
  assert.equal(full.status().durability, 'failed');
  assert.equal(b.grove.sharing.total, 4);
  await store.close();
  await assert.rejects(store.get('sharing'));
});

test('legacy explanations stay separate from an observed uneven share, without altering Elo', () => {
  const math = createMathState();
  const p = nextProblem(math, { skill: 'share', kind: 'share', rng: new Rng(127) });
  const before = structuredClone(math);
  const res = { correct: false, usedHint: false, ms: 5200 };
  recordResult(before, p, res, { now: 1234 });
  const counts = [6, 4, 5, 5];
  recordResult(math, p, { ...res, counts, submitted: { tag: 'unfair_share' } }, { now: 1234 });
  counts[0] = 4;
  const entry = math.log.at(-1);
  assert.equal(entry.value, 5);
  assert.deepEqual(entry.observation, {
    source: 'chamber', prompt: '20 ÷ 4', kind: 'share', pattern: [6, 4, 5, 5], tag: 'unfair_share', hintId: null,
  });
  delete entry.observation;
  assert.deepEqual(math, before);
});

test('shared arithmetic accepts an equal division with spare items only after all complete rounds', () => {
  const shares = new Shares(11, 3);
  for (let i = 0; i < 6; i++) shares.deal(i % 3);
  assert(shares.even && !shares.fair);
  for (let i = 0; i < 3; i++) shares.deal(i);
  assert(shares.fair);
  shares.deal(0);
  assert(!shares.fair);
  shares.undo();
  assert(shares.fair);
});
