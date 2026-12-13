import { test } from 'vitest';
import assert from 'node:assert/strict';
import { Rng } from '../src/rng.js';
import { door } from '../src/language/journey.js';
import { loadCourse, courseFor, createLanguageState, readLanguage, checkAnswer, SKILLS } from '../src/languageengine.js';
import { story, keep } from '../src/chorus/book.js';
import { line } from '../src/chorus/story.js';
import { melody } from '../src/chorus/games.js';

const dutch = await loadCourse(courseFor('nl'));
const { answer, current, advance, start, commit, echoes, coda, tales, practise } = dutch;
const done = { done: 1 };
const rng = new Rng(713);
const visit = (p, i, act) => advance(p.language, i, act, story(p).paths[i], rng);

function solve(p, i) {
  const d = p.language, q = current(d, i);
  assert(q.prompt && q.hint && q.why && q.page.reveal && q.page.text && SKILLS[q.skillId]);
  assert(!visit(p, i, 'next'));
  if (q.options) assert.equal(q.options.filter(v => checkAnswer(q, v).correct).length, 1);
  if (q.parts) assert(!checkAnswer(q, q.parts.join(' ')).correct);
  const old = d.log.length;
  assert(answer(d, i, q.answer, 2).correct);
  assert(!answer(d, i, q.answer, 3));
  assert.equal(d.log.length, old + 1);
  p.language = readLanguage(JSON.parse(JSON.stringify(d)));
  assert.deepEqual(p.language, d);
  assert.deepEqual(current(p.language, i), q);
  assert(visit(p, i, 'next'));
}

function book(p, i, grade) {
  assert(start(p.language, i, grade, rng));
  assert(!start(p.language, i, grade, rng));
  for (let n = 0; n < 4; n++) {
    assert(!visit(p, i, 'end0'));
    assert(!visit(p, i, 'secret'));
    assert.equal(current(p.language, i).grade, grade);
    solve(p, i);
  }
  assert(!current(p.language, i));
  assert(!visit(p, i, 'end1'));
  assert(!visit(p, i, 'end2'));
}

test('all six reading orders work in groups 6, 7 and 8 without stamps, then all nine endings are reachable', () => {
  const paths = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const grade of [6, 7, 8]) for (const order of paths) {
    const p = { language: createLanguageState() };
    for (const [k, i] of order.entries()) {
      book(p, i, grade);
      assert.equal(coda(story(p)).length, 0);
      assert.equal(echoes(story(p), i).length, k);
      assert.equal(visit(p, i, 'secret'), k > 0);
      if (k) {
        solve(p, i);
        const first = (i + 1) % 3 === order[0];
        if (k === 1) assert(!visit(p, i, first ? 'end2' : 'end1'));
        assert(visit(p, i, first ? 'end1' : 'end2'));
      } else assert(visit(p, i, 'end0'));
      const graph = story(p);
      assert(graph.open[i + 2] && !graph.memories[i]);
      assert(!graph.open[6]);
      assert.match(line(a => a, i + 2, graph.clues, false, graph.memories), /mot|walvis|toren/);
      assert.equal(graph.found, 0);
      assert(!visit(p, i, 'end0'));
    }
    assert.equal(story(p).coda, 1);
    const endings = new Set();
    for (const i of order) for (const n of [0, 1, 2]) {
      assert(visit(p, i, 'choose'));
      assert(door(story(p).paths[i], n));
      if (n) {
        assert(visit(p, i, 'secret'));
        solve(p, i);
      }
      assert(visit(p, i, 'end' + n));
      const graph = story(p);
      const event = tales[i].endings[n].gift;
      for (const j of order) if (j !== i) assert(echoes(graph, j).includes(event));
      assert(coda(graph).includes(event));
      endings.add(graph.room);
      assert(coda(graph).every(Boolean));
    }
    assert.deepEqual(endings, new Set([1, 2, 3]));
    assert(p.language.books.every(b => b.seen === 7));
    assert(!keep(p, undefined, 6, melody, () => true));
    p.chorus = { v: 1, plays: [1, 1, 1, 1, 1, 1] };
    assert(keep(p, p.chorus, 6, melody, () => true));
    assert.equal(story(p).coda, 2);
    assert.match(coda(story(p)).at(-1), /orkestlied/);
  }
});

test('one island discovery opens the corresponding route, even in a book waiting for a key', () => {
  for (const [i, trail, mask] of [[0, { capeletter: done }, 1], [1, { sharing: done }, 1],
    [2, { tide: done, beam: done, pilot: done }, 1], [2, { lanterns: done }, 2]]) {
    const p = { language: createLanguageState() };
    book(p, i, 8);
    assert(!visit(p, i, 'secret'));
    p.trail = trail;
    assert.equal(story(p).paths[i], mask);
    assert.equal(echoes(story(p), i).length, 1);
    assert(visit(p, i, 'secret'));
    solve(p, i);
    assert(visit(p, i, 'end' + mask));
  }
  assert.deepEqual(story({ workshop: { rows: 4, each: 3 } }).paths, [0, 0, 2]);
  assert.deepEqual(story({ chorus: { v: 1, plays: Array(7).fill(1), tune: melody } }).paths, [2, 2, 2]);
  assert.deepEqual(story({ chorus: { v: 1, plays: [1], tune: melody } }).paths, [0, 0, 0]);
});

test('storage failure, a stale screen, switching books, help, incomplete answers and retries', () => {
  const p = { bananas: 13, math: {} };
  const save = fn => commit(p, p.language, fn, () => true);
  const begin = d => start(d, 1, 7, rng);
  assert(!commit(p, undefined, begin, () => false));
  assert(!p.language);
  assert(save(begin));
  const source = p.language;
  const q = current(dutch.state(source), 1);
  assert(!save(d => answer(d, 1, ' ', 42)));
  assert(!save(d => answer(d, 1, 'my private answer', 42)).correct);
  assert(!JSON.stringify(p).includes('private'));
  assert(!commit(p, source, () => true, () => true));
  assert(save(d => start(d, 2, 6, rng)));
  assert(save(d => start(d, -1, 8, rng, 45, 'order')));
  assert(!save(d => start(d, -1, 6, rng)));
  assert.deepEqual(current(dutch.state(p.language), 1), q);
  assert(dutch.state(p.language).books[1].help && !dutch.state(p.language).books[2].help);
  const saved = p.language;
  const finish = d => answer(d, 1, q.answer, 45);
  assert(!commit(p, saved, finish, () => { throw Error('full'); }));
  assert.equal(p.language, saved);
  assert(save(finish).correct && !save(finish));
  assert.equal(dutch.state(p.language).skills[q.skillId].solo, 0);
  assert.equal(dutch.state(p.language).log.length, 1);
  assert.deepEqual(p.math, {});
  assert.equal(p.bananas, 13);
});

test('the two grade 8 investigations keep their sources, resume and finish exactly once', () => {
  let d = createLanguageState();
  assert(practise(d, 6, rng, 0, 'harbour'));
  for (let k = 0; k < 9; k++) {
    const q = current(d, -1);
    assert.equal(q.step, k);
    assert.equal(q.grade, 8);
    assert.equal(q.sources.length, 2);
    assert.match(q.sources[0][0], k < 7 ? /poster/ : /hotel/);
    if (q.options) assert.equal(new Set(q.options).size, 3);
    assert(!practise(d, 6, rng, 0, 'next'));
    assert(answer(d, -1, q.answer, k + 1).correct);
    d = readLanguage(JSON.parse(JSON.stringify(d)));
    assert.deepEqual(current(d, -1), q);
    assert.equal(practise(d, 6, rng, 0, 'next'), k < 8);
  }
  assert.equal(d.log.length, 9);
  assert(practise(d, 7, rng, 0, 'verb'));
  const q = current(d, -1);
  assert(answer(d, -1, q.answer, 12).correct);
  d = readLanguage(d);
  assert(practise(d, 7, rng, 13, 'next'));
  const next = current(d, -1);
  assert.equal(next.skillId, 'verb');
  assert.notEqual(next.id, q.id);
});
