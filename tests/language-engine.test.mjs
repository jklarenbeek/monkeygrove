import { test } from 'vitest';
import assert from 'node:assert/strict';
import { Rng } from '../src/rng.js';
import { bank } from '../src/language/bank.js';
import { createLanguageState, readLanguage, nextProblem, checkAnswer, recordResult,
  masteryReport, expectedSuccess, SKILLS, present } from '../src/languageengine.js';

test('every language skill has at least three distinct tasks per grade and one keyed answer per task', () => {
  assert.equal(bank.length, 144);
  assert.equal(new Set(bank.map(q => q.id)).size, bank.length);
  for (const skill of Object.keys(SKILLS)) for (const grade of [6, 7, 8]) {
    const pool = bank.filter(q => q.skillId === skill && q.level === grade);
    assert(pool.length >= 3);
    assert.equal(new Set(pool.map(q => q.parts?.join(' ') || q.prompt)).size, pool.length);
    const chosen = nextProblem(createLanguageState(), { skill, grade, rng: new Rng(8) });
    assert.equal(chosen.level, grade);
    for (const item of pool) for (let seed = 0; seed < 10; seed++) {
      const q = present(item, new Rng(seed));
      assert.ok(q.hint && q.why && q.prompt && q.answer);
      assert(checkAnswer(q, q.answer).correct);
      if (q.parts) assert(!checkAnswer(q, q.parts.join(' ')).correct);
      if (q.options) assert.equal(q.options.filter(s => checkAnswer(q, s).correct).length, 1);
    }
  }
  assert.throws(() => nextProblem(createLanguageState()));
});

test('scoring is deterministic and grade, help, decay and recent questions affect practice', () => {
  const state = createLanguageState();
  const next = () => nextProblem(state, { grade: 7, skill: 'verb', rng: new Rng(5) });
  const first = next();
  assert.deepEqual(next(), first);
  assert.equal(state.log.length, 0);
  assert(expectedSuccess(state, first) > .4);
  recordResult(state, first, { correct: true }, { now: 1 });
  assert.notEqual(next().id, first.id);
  for (let i = 0; i < 30; i++) recordResult(state, next(), { correct: true }, { now: i + 2 });
  assert.equal(next().level, 8);
  assert.equal(masteryReport(state).verb.solo, 31);
  assert(masteryReport(state, { now: 1e11 }).verb.rating < masteryReport(state).verb.rating);
  for (let i = 0; i < 300; i++) recordResult(state, next(), { correct: true, usedHint: true });
  assert.equal(next().level, 6);
  assert.equal(state.log.length, 200);
  assert.equal(state.skills.verb.hist.length, 10);
  assert.equal(masteryReport(state).verb.solo, 31);
  assert.deepEqual(readLanguage(JSON.parse(JSON.stringify(state))), state);
});

test('proofreading is sensitive to case, accents and punctuation, tolerant of apostrophe glyphs and spaces', () => {
  const q = { answer: 'Twee foto’s.' };
  assert(checkAnswer(q, " Twee  foto's. ").correct);
  for (const a of ['Twee fotos.', 'twee foto’s.', 'Twee foto’s', '']) assert(!checkAnswer(q, a).correct);
  assert(!checkAnswer({ answer: 'cafés' }, 'cafes').correct);
  const state = readLanguage({ v: 1, books: [{ seen: 1, last: 2, at: 7 }], log: [{ skill: 'other' }],
    skills: { spell: { r: Infinity, n: -1 } }, text: 'not retained' });
  assert.deepEqual(state, createLanguageState());
});

test('Dutch verb contrasts, varied starting cards and easier practice after repeated assistance', () => {
  const choices = new Set();
  for (let i = 0; i < 50; i++) {
    const q = nextProblem(createLanguageState(), { skill: 'verb', grade: 8, rng: new Rng(i) });
    assert.equal(q.level, 8);
    choices.add(q.id);
  }
  assert(choices.size >= 8);
  const rescue = bank.filter(p => p.skillId === 'verb' && p.prompt.includes('redden'));
  assert.deepEqual(rescue.map(p => p.answer), ['redt', 'red', 'gered']);
  assert.match(checkAnswer(rescue[0], 'red').message, /uitgang/);
  const state = createLanguageState();
  const next = () => nextProblem(state, { grade: 8, skill: 'verb', rng: new Rng(8) });
  for (let i = 0; i < 24; i++) recordResult(state, next(), { correct: true, usedHint: true });
  assert(next().level < 8);
  assert.equal(next().scaffold, 0);
  assert.equal(state.skills.verb.solo, 0);
  assert.equal(state.skills.spell.n, 0);
});
