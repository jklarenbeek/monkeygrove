import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { answerFare, cases, startFares } from '../src/town/fare-cases.js';
import { listPacks } from '../src/curriculum/index.js';

const answers = ['alone','bear','open','mimi','pact','free'];
const profile = () => ({ flags: { picnicLock: 'solo', picnicPact: 'help' }, bananas: 10 });
const save = () => true;
const pay = (p, n) => { p.bananas += n; return { bananas: n }; };

test('only the written agreement identifies a cartel, and a second owner needs access and pricing freedom', () => {
  const p = profile(), game = startFares(p);
  assert.deepEqual(cases.map(([key]) => key), ['equal','dock','entry','rider','deal','choice']);
  for (const [i, [key]] of cases.entries()) {
    assert(answerFare(p, game, key, answers[i], save, pay));
    assert.deepEqual(p.flags.fares[key], { first: answers[i], answer: answers[i], helped: false });
    assert.equal(p.bananas, i === 5 ? 12 : 10);
  }
  assert.equal(p.flags.picnicLock, 'solo');
  assert.equal(p.flags.picnicPact, 'help');
  assert.equal(game.index, 6);
  assert(!answerFare(p, game, 'choice', 'free', save, pay));
});

test('each hint or mistaken explanation survives exit, correction, time changes and replay', () => {
  const p = profile(), award = vi.fn(pay);
  vi.useFakeTimers();
  try {
    for (const [i, [key,a,b]] of cases.entries()) {
      const wrong = answers[i] === a ? b : a;
      const game = startFares(p);
      if (i % 2) assert(answerFare(p, game, key, 'hint', save, award));
      assert(answerFare(p, game, key, wrong, save, award));
      const resumed = startFares(p);
      assert.equal(resumed.hint, true);
      assert.equal(resumed.index, i);
      assert(answerFare(p, resumed, key, answers[i], save, award));
      assert.deepEqual(p.flags.fares[key], { first:wrong, answer:answers[i], helped:true });
      assert(!answerFare(p, game, key, answers[i], save, award));
    }
    const before = structuredClone(p);
    for (const day of ['2025-01-01','2030-10-28']) {
      vi.setSystemTime(new Date(day));
      const replay = startFares(p);
      for (const [i, [key]] of cases.entries()) {
        assert(answerFare(p, replay, key, 'hint', save, award));
        assert(answerFare(p, replay, key, answers[i], save, award));
      }
      assert.equal(replay.index, 6);
      assert.deepEqual(p, before);
    }
    assert.equal(award.mock.calls.length, 1);
  } finally { vi.useRealTimers(); }
});

test('wrong case, skipped cases, invalid input and failed writes cannot record a success or spend a prize', () => {
  const p = profile(), game = startFares(p);
  const old = structuredClone(p);
  for (const [index, key, value] of [[0,'equal','bad'],[0,'choice','free'],[5,'choice','free'],[-1,'dock','hint']]) {
    assert(!answerFare(p, { index }, key, value, save, pay));
  }
  assert(!answerFare(p, game, 'equal', 'hint', () => false, pay));
  assert.deepEqual(p, old);
  assert(!game.hint);
  for (const [i, [key]] of cases.entries()) {
    const flags = p.flags;
    assert(!answerFare(p, game, key, answers[i], () => false, () => null));
    assert.equal(p.flags, flags);
    assert.equal(game.index, i);
    assert.equal(p.bananas, 10);
    assert(answerFare(p, game, key, answers[i], save, pay));
    assert(!game.error);
  }
  assert.equal(p.bananas, 12);
});

test('the economy progression maps to the local packs without claiming a completed curriculum skill', () => {
  const packs = listPacks();
  assert.equal(packs.length, 9);
  for (const { id, objectives } of packs) {
    const stage = name => objectives.find(o => o.gameSkills.includes(name) || o.id.endsWith('.' + name))?.stage;
    assert.equal(stage('counting'), 'grade_1');
    assert.match(stage('money_to_100'), /^grade_[34]$/);
    assert.match(stage('tables_a'), /^grade_[345]$/);
    assert.match(stage('price_comparison'), /^grade_[56]$/);
    assert.match(stage('profit_margin_intro'), /^grade_[78]$/);
    assert.match(stage(id === 'DE_BY' ? 'frac_of_n' : 'percent_of'), /^grade_[578]$/);
  }
});
