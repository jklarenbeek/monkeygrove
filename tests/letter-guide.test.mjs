import assert from 'node:assert/strict';
import { test } from 'vitest';
import { readGuide, readPost } from '../src/villages/atlas.js';
import { quiz } from '../src/villages/quiz.js';
import { LetterGuide } from '../src/villages/guide.js';
import { notes } from '../src/villages/guide-notes.js';
import { story } from '../src/villages/story.js';
import { reading } from '../src/villages/reading.js';
import { mail } from '../src/villages/letters.js';
import { narrator } from '../src/grove/words.js';

const tell = narrator({ ...story, ...reading, ...mail, ...notes });
const speak = (lang) => (id, vars) => tell(id, lang, vars);
const correct = (q) => q.stages[q.index].options.indexOf(q.stages[q.index].answer);
const wrong = (q) => q.stages[q.index].options.findIndex((o) => o !== q.stages[q.index].answer);
const first = () => quiz('letter', 'bloom', 1, 0);

test('both languages have three distinct and usable hints at each step of all 19 stories', () => {
  const ids = new Set();
  for (const town of ['mill', 'bloom', 'cape']) for (const level of [0, 1, 2]) {
    for (let round = 0; round < 12; round++) for (const lang of ['en', 'nl']) {
      const q = quiz('letter', town, level, round);
      const say = speak(lang);
      const guide = new LetterGuide();
      ids.add(q.id);
      for (const stage of q.stages) {
        assert.equal(guide.hint(q, say), null);
        const before = structuredClone(q);
        const hints = new Set();
        for (const event of ['ask', 'another', 'another']) {
          guide.send(event, q);
          const tip = guide.hint(q, say);
          assert(tip && !/[{}<>]|undefined|NaN/.test(tip), tip);
          hints.add(tip);
          if (stage.meaning && guide.selection === 1) {
            const word = tip.match(/“([^”]+)”/)[1];
            assert(say(q.id, q.vars).toLowerCase().includes(word.toLowerCase()), word);
          }
          if (stage.expression && guide.selection === 2) {
            const [, expression, answer] = tip.match(/· (.*) = (\d+)$/);
            assert.notEqual(expression, stage.expression);
            assert.notEqual(Number(answer), stage.answer);
          }
        }
        assert.equal(hints.size, 3, q.id);
        assert.deepEqual(q, before);
        assert(guide.answer(q, correct(q)));
        assert(!guide.active);
      }
      assert.equal(guide.summary().used, 7);
    }
  }
  assert.equal(ids.size, 19);
});

test('wrong operation, duplicate quantities and counting direction lead to different prompts', () => {
  const say = speak('nl');
  for (const [index, choice, tip] of [[1, '14 + 6', 'gapTip'], [1, '6 + 6', 'sameTip'], [2, 9, 'tooHigh'], [2, 7, 'tooLow']]) {
    const q = first();
    q.index = index;
    const guide = new LetterGuide();
    assert(!guide.answer(q, q.stages[index].options.indexOf(choice)));
    assert.equal(q.index, index);
    assert.equal(guide.hint(q, say), say(tip));
    assert(!guide.answer(q, wrong(q)));
    assert.notEqual(guide.hint(q, say), say(tip));
    assert(guide.answer(q, correct(q)));
    assert.equal(guide.summary().used, index === 1 ? 2 : 4);
  }
});

test('TangleAI uses the next attempt to reorder future help only for the relevant step and operation', () => {
  const q = first();
  const guide = new LetterGuide();
  guide.send('ask', q);
  assert.equal(guide.selection, 0);
  assert(!guide.answer(q, wrong(q)));
  assert.equal(guide.selection, 1);
  assert(guide.answer(q, correct(q)));
  assert(guide.answer(q, correct(q)));
  assert(guide.answer(q, correct(q)));
  const saved = readPost({ ...readPost(), mimi: guide.summary() }).mimi;
  assert.equal(saved.used, 1);
  assert.deepEqual(saved.weights.slice(3, 6), [5, 13, 10]);
  assert.equal(saved.weights.filter((n) => n !== 10).length, 2);
  const retry = new LetterGuide(JSON.parse(JSON.stringify(saved)));
  const similar = quiz('letter', 'mill', 1, 0);
  assert.equal(retry.hint(similar, speak('nl')), null);
  retry.send('ask', similar);
  assert.equal(retry.selection, 1);
  assert.equal(retry.hint(similar, speak('nl')), notes.gapWord.nl);
  assert(retry.answer(similar, correct(similar)));
  retry.send('ask', similar);
  assert.equal(retry.selection, 0);
  const plus = new LetterGuide(saved);
  plus.send('ask', quiz('letter', 'bloom', 1, 1));
  assert.equal(plus.selection, 0);
  const sibling = new LetterGuide();
  sibling.send('ask', first());
  assert.equal(sibling.selection, 0);
  assert.deepEqual(guide.summary(), saved);
});

test('asking, changing, hiding, leaving and independent work never count as outcomes', () => {
  const q = first(), guide = new LetterGuide();
  guide.followed = true;
  guide.send('ask', q);
  assert.equal(guide.selection, 1);
  guide.send('another', q);
  guide.send('ask', q);
  assert(!guide.active);
  guide.send('another', q);
  assert(!guide.active);
  assert(!guide.answer(q, -1));
  assert.equal(q.index, 0);
  while (q.index < q.stages.length) assert(guide.answer(q, correct(q)));
  assert.deepEqual(guide.weights, Array(36).fill(10));
  const alone = new LetterGuide(guide.summary());
  assert.equal(alone.summary().used, 0);
  assert.equal(alone.active, false);
});

test('weights stay bounded and damaged hints cannot supply text or wipe stamps', () => {
  const q = first(), guide = new LetterGuide();
  for (let i = 0; i < 70; i++) assert(!guide.answer(q, wrong(q)));
  assert.deepEqual(guide.weights.slice(3, 6), [2, 2, 2]);
  const weights = Array(36).fill(20);
  const full = new LetterGuide({ v: 1, weights, used: 0 });
  full.send('ask', q);
  assert(full.answer(q, correct(q)));
  assert.deepEqual(full.weights, weights);
  const save = readPost();
  save.plays[1] = 9;
  for (const bad of [null, 9, { v: 1, used: 8, weights }, { v: 1, used: 0, weights: Array(36) },
    { v: 1, used: 0, weights: weights.slice(1) }, { v: 1, used: 0, weights: Array(36).fill(21) }]) {
    assert.equal(readGuide(bad), null);
    assert.deepEqual(readPost({ ...save, mimi: bad }), save);
  }
  assert.deepEqual(readGuide({ v: 1, weights, used: 0, message: 'never render' }), { v: 1, weights, used: 0 });
});
