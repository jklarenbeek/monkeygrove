import { test } from 'vitest';
import assert from 'node:assert/strict';
import { Rng } from '../src/rng.js';
import { createMathState, nextProblem, recordResult } from '../src/mathengine.js';
import { exerciseKey, freshProblem, readyForStretch } from '../src/math/variety.js';
import { finishRound, readTrail, setLevel } from '../src/math/trail.js';
import { tasks, voyageAfter, alternativeTrip } from '../src/grove/content.js';
import { readPost } from '../src/villages/atlas.js';
import { villageRound } from '../src/villages/rounds.js';

test('ordinary chamber practice recognises a solved fact in either order and preserves explicit recall', () => {
  const math = createMathState();
  const draw = (opts = {}) => nextProblem(math, { rng: new Rng('same'), skill: 'add_20', ...opts });
  const first = draw();
  const key = exerciseKey(first.equation);
  assert.equal(key, exerciseKey(`${first.meta.b} + ${first.meta.a} = ?`));
  assert.notEqual(exerciseKey('5 − 3 = ?'), exerciseKey('3 − 5 = ?'));
  recordResult(math, first, { correct: true });
  assert.equal(math.log[0].exercise, key);
  assert.notEqual(exerciseKey(draw().equation), key);
  const forced = () => draw({ skill: undefined, targetFact: '6x7', kind: 'fetch' });
  const fact = forced();
  recordResult(math, fact, { correct: true });
  assert.equal(forced().equation, fact.equation);
  let repeats = 0;
  assert.equal(freshProblem(math.log, first, () => { repeats++; return first; }), first);
  assert(repeats < 20);
});

test('older chamber prompts avoid repeats and three distinct successes earn a stretch without changing ratings', () => {
  const math = createMathState();
  const skill = 'counting';
  const add = (n) => ({ skill, observation: { prompt: `${n}, ${n + 1}, ⬚` }, ok: true, hint: false });
  math.log.push(add(1), add(2), add(2));
  assert(!readyForStretch(math.log, skill));
  assert.equal(freshProblem(math.log, { equation: add(1).observation.prompt }, () => ({ equation: 'new' })).equation, 'new');
  math.log.push(add(3));
  assert(readyForStretch(math.log, skill));
  const before = structuredClone(math);
  const draw = () => nextProblem(math, { world: 'tide', allowedSkills: [skill], rng: new Rng('stretch') });
  assert.equal(draw().difficulty, 640);
  assert.deepEqual(math, before);
  math.log.at(-1).t = 1;
  const afterBreak = nextProblem(math, { world: 'tide', allowedSkills: [skill], now: 864000001, rng: new Rng('stretch') });
  assert.equal(afterBreak.difficulty, 400);
  math.log.at(-1).hint = true;
  assert(!readyForStretch(math.log, skill));
  assert.equal(draw().difficulty, 400);
});

test('two distinct independent solves promote just this route. Assisted wins ease it back, never awarding twice', () => {
  const p = {}, post = readPost();
  function play(helped) {
    const { attempt } = villageRound(p, post, 'bloom', 'letter');
    attempt.helped = helped;
    const move = finishRound(p, attempt);
    assert.equal(finishRound(p, attempt), undefined);
    p.trail = readTrail(JSON.parse(JSON.stringify(p.trail)));
    return move;
  }
  assert.equal(play(false), 0);
  assert.equal(play(false), 1);
  assert.equal(p.trail.bloomletter.solo, 2);
  assert.equal(villageRound(p, post, 'bloom', 'letter').value.steps.length, 2);
  assert.equal(villageRound(p, post, 'bloom', 'game').attempt.level, 1);
  assert.equal(villageRound({}, post, 'bloom', 'letter').attempt.level, 1);
  assert.equal(play(true), 0);
  assert.equal(play(true), -1);
  assert.equal(p.trail.bloomletter.done, 4);
  assert.equal(p.trail.bloomletter.solo, 2);
  assert.equal(play(false), 0);
  setLevel(p, 0);
  assert.equal(villageRound(p, post, 'bloom', 'letter').attempt.level, 0);
  assert.equal(p.trail.bloomletter.run, 0);
  assert.equal(p.trail.bloomletter.solo, 3);
});

test('recent boards, story numbers, riddles and flights change on replay and survive reloading', () => {
  const p = {}, post = readPost();
  for (const town of ['mill', 'bloom', 'cape']) for (const kind of ['game', 'letter', 'riddle', 'flight']) {
    for (let i = 0; i < 80; i++) {
      const { attempt } = villageRound(p, post, town, kind);
      const old = p.trail?.[attempt.id];
      assert.notEqual(attempt.key, old?.recent[0], town + kind + i);
      attempt.helped = i % 9 >= 4;
      finishRound(p, attempt);
      p.trail = readTrail(p.trail);
      assert(p.trail[attempt.id].recent.length <= 6);
    }
  }
});

test('paired flowers still reuse the quantities when a promotion occurs between the two stories', () => {
  const p = {}, post = readPost();
  const first = villageRound(p, post, 'bloom', 'letter');
  finishRound(p, { ...first.attempt, round: 2, key: 12 });
  const flower = villageRound(p, post, 'bloom', 'letter');
  assert.equal(flower.value.id, 'flowers');
  assert.equal(finishRound(p, flower.attempt), 1);
  const twin = villageRound(p, post, 'bloom', 'letter', flower.attempt);
  assert.equal(twin.value.id, 'moreFlowers');
  assert.deepEqual(twin.value.vars, flower.value.vars);
  finishRound(p, twin.attempt);
  assert.equal(p.trail.bloomletter.level, 2);
  assert.equal(p.trail.bloomletter.run, 0);
});

test('the six-coconut loop is gone and the shore uses both new shares and remainders', () => {
  const p = {}, seen = [];
  let i = 1;
  for (let k = 0; k < 40; k++) {
    assert(tasks[i]);
    seen.push(i);
    finishRound(p, { id: 'sharing', level: p.trail?.sharing?.level ?? 1, key: i, round: i });
    const next = voyageAfter(i, p.trail.sharing);
    const alt = alternativeTrip(i, next, p.trail.sharing);
    assert(tasks[alt] && alt !== i && alt !== next);
    assert.equal(tasks[alt].scene, tasks[i].scene);
    i = next;
    assert(!p.trail.sharing.recent.includes(i));
  }
  assert.deepEqual(seen.slice(0, 5), [1, 2, 3, 4, 6]);
  assert(seen.includes(7) && seen.includes(9));
});

test('invalid rows cannot inject content or erase unrelated progress', () => {
  const row = { done: 3, solo: 2, recent: [1, 2], level: 2, run: 1, round: 3 };
  for (const invalid of [{ solo: 4 }, { recent: [NaN] }, { recent: Array(4) }, { level: -1 }, { run: 2 }, { done: Infinity }]) {
    const clean = readTrail({ pilot: { ...row, ...invalid }, tide: { ...row, text: 'drop' }, stranger: row });
    assert.deepEqual(clean, { tide: row });
    clean.tide.recent.pop();
    assert.equal(row.recent.length, 2);
  }
});
