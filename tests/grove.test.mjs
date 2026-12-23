import { test } from 'vitest';
import assert from 'node:assert/strict';
import { Shares } from '../src/math/sharing.js';
import { saveRound } from '../src/grove/rewards.js';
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

test('the tutor rejects switched and failed writes, and keeps one copied summary per profile', async () => {
  const a = {}, b = {};
  let current = a;
  const store = openTutor(a, () => current, () => true);
  await store.set('sharing', { total: 6 });
  const summary = { total: 8, firstFull: [4, 4] };
  await store.set('sharing', summary);
  summary.firstFull[0] = 1;
  assert.deepEqual(a.grove, { sharing: { total: 8, firstFull: [4, 4] } });
  const pending = store.set('sharing', { total: 10 });
  current = b;
  await assert.rejects(pending);
  assert.equal(a.grove.sharing.total, 8);
  assert(!b.grove);
  current = null;
  await assert.rejects(store.set('sharing', { total: 2 }));
  // Full storage. The next unrelated save must not include this summary.
  const full = openTutor(b, () => b, () => false);
  await assert.rejects(full.set('sharing', { total: 4 }));
  assert(!Object.hasOwn(b, 'grove'));
  assert.equal(a.grove.sharing.total, 8);
});

test('the tutor waits for another tab and checks the explorer again when its turn comes', async () => {
  const a = { grove: { sharing: { total: 4 } } };
  let current = a, saves = 0;
  const queue = [];
  const locks = { request: (name, work) => new Promise((resolve, reject) => {
    queue.push({ name, run: () => { try { resolve(work()); } catch (error) { reject(error); } } });
  }) };
  const store = openTutor(a, () => current, () => { saves++; return true; }, locks);
  const first = store.set('sharing', { total: 6 });
  const second = store.set('sharing', { total: 8 });
  assert.equal(a.grove.sharing.total, 4);
  // Tabs that still run an older version hold this same name.
  assert.deepEqual(queue.map((q) => q.name), ['ledger:monkeygrove.save', 'ledger:monkeygrove.save']);
  queue[0].run();
  await first;
  assert.equal(a.grove.sharing.total, 6);
  current = {};
  queue[1].run();
  await assert.rejects(second);
  assert.equal(a.grove.sharing.total, 6);
  assert.equal(saves, 1);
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
for (const [id, round] of [['sharing', 1], ['sharing', 3], ['lanterns', 4]]) {
  test(`${id} ${round} retries the same solved board and pays one Starflower`, async () => {
    const profile = {
      flags: { voyage: round, firstQuest: 'ferry', unrelated: true },
      trail: { flight: { done: 1 } }, bananas: 13,
      grove: { sharing: { total: 4 } }, groveLand: { seedTypes: 255, water: 2, starSeeds: 1 },
    };
    const before = structuredClone(profile), original = { ...profile };
    const attempt = { id, round, key: round, level: 1, helped: true };
    const summary = { total: tasks[round].total };
    let writes = 0, saved;
    const commit = () => saveRound(profile, attempt, () => {
      if (++writes < 3) return false;
      saved = structuredClone(profile);
      return true;
    });
    const tutor = openTutor(profile, () => profile, commit);
    const submit = async () => id === 'sharing' ? tutor.set('sharing', summary).catch(() => null) : commit();
    for (let i = 0; i < 2; i++) {
      assert.equal(await submit(), null);
      assert.deepEqual(profile, before);
      for (const key of Object.keys(original)) assert.equal(profile[key], original[key]);
      assert(!attempt.finished);
    }
    assert.deepEqual(await submit(), { bananas: 2, seed: 8, water: 1 });
    assert.equal(await submit(), null);
    assert.equal(writes, 3);
    assert.deepEqual(profile, saved);
    assert.equal(saved.bananas, 15);
    assert.equal(saved.groveLand.starSeeds, 2);
    assert.equal(saved.groveLand.water, 3);
    assert.equal(saved.trail[id].done, 1);
    assert.equal(saved.trail[id].solo, 0);
    assert.deepEqual(saved.trail.flight, before.trail.flight);
    assert.deepEqual(saved.grove.sharing, id === 'sharing' ? summary : before.grove.sharing);
    assert.equal(saved.flags.voyage, id === 'sharing' ? round + 1 : round);
    assert.equal(saved.flags.firstQuest, round === 1 ? undefined : 'ferry');
    assert.equal(saved.flags.harbour, round === 1 ? true : undefined);
    assert(saved.flags.unrelated);
  });
}

test('a refused first round never leaks new profile fields into another save', async () => {
  const profile = { flags: { voyage: 1 }, bananas: 8 };
  const attempt = { id: 'sharing', key: 1, round: 1, level: 1 };
  const tutor = openTutor(profile, () => profile, () => saveRound(profile, attempt, () => false));
  await assert.rejects(tutor.set('sharing', { total: 6 }));
  assert.deepEqual(profile, { flags: { voyage: 1 }, bananas: 8 });
  assert.equal(saveRound(profile, attempt, () => true).seed, 1);
  assert.equal(profile.trail.sharing.solo, 1);
});
