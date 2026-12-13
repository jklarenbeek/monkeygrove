import { test } from 'vitest';
import assert from 'node:assert/strict';
import { Rng } from '../src/rng.js';
import { checkAnswer, loadCourse, readLibrary, playerCourse } from '../src/languageengine.js';
import { GB, NZ, MA, initialYear, curricula } from '../src/language/curricula.js';
import { ids } from '../src/language/state.js';

const rng = new Rng('KS2');
test('England offers all ten skills at each year and 24 paired-source tasks', async () => {
  const course = await loadCourse(GB);
  assert.deepEqual([7, 8, 9, 10, 11].map(age => initialYear(GB, null, age)), [3, 4, 5, 6, 6]);
  assert.equal(course.bank.length, 92);
  for (const grade of GB.years) {
    const state = course.state(null);
    const available = course.bank.filter(q => q.level === grade);
    assert.deepEqual(new Set(available.map(q => q.skillId)), new Set(ids));
    for (const skill of ids) {
      const q = course.nextProblem(state, { grade, skill, rng });
      assert(q.standard.startsWith('KS2'));
      assert.equal(q.skillId, skill);
    }
    assert(course.practise(state, grade, rng, 0, 'harbour'));
    for (let i = 0; i < 6; i++) {
      const q = course.current(state, -1);
      assert.equal(q.step, i);
      assert.equal(q.grade, grade);
      assert.equal(q.sources.length, 2);
      assert(course.answer(state, -1, q.answer, 1).correct);
      assert.equal(!!course.practise(state, grade, rng, 1, 'next'), i < 5);
    }
  }
  const colour = course.bank.find(q => q.overseas === 'color');
  assert.match(checkAnswer(colour, 'color').message, /British/);
  assert.doesNotMatch(JSON.stringify(course.bank), /Zealand|Massachusetts/);
});

test('three English libraries retain their own bookmarks, all 60 English page tasks can be solved', async () => {
  const p = {};
  for (const c of [NZ, MA, GB]) {
    const course = await loadCourse(c);
    assert(course.commit(p, p.language, d => course.start(d, 1, c.years[0], rng), () => true));
    assert.equal(playerCourse('en', p.language), c);
  }
  const saved = readLibrary(JSON.parse(JSON.stringify(p.language)));
  for (const c of [GB, NZ, MA]) assert.equal(saved.courses[c.id].books[1].level, c.years[0]);
  const course = await loadCourse(GB);
  const prompts = new Set();
  for (const year of GB.years) for (let i = 0; i < 3; i++) {
    const state = course.state(null);
    course.start(state, i, year, rng);
    for (let j = 0; j < 5; j++) {
      if (j === 4) assert(course.advance(state, i, 'secret', 3, rng));
      const q = course.current(state, i);
      assert(q.standard);
      prompts.add(q.parts?.join('/') || q.prompt + q.answer);
      assert.equal(q.grade, year);
      assert(course.answer(state, i, q.answer, 10).correct);
      assert(course.advance(state, i, 'next', 3, rng));
    }
    assert(course.advance(state, i, 'end2', 3, rng));
  }
  assert.equal(prompts.size, 60);
});

test('all nine routes have usable mixed and adventure questions and valid answers', async () => {
  assert.equal(curricula.length, 9);
  for (const region of curricula) {
    const course = await loadCourse(region);
    for (const year of region.years) {
      assert([course.harbour, course.bank.filter(q => q.skillId === 'source')]
        .some(pool => pool.filter(q => q.level === year).length >= 2), region.id + year);
      for (const skill of ids.filter(k => !['class', 'order'].includes(k))) {
        const pool = course.bank.filter(q => q.level === year && q.skillId === skill && !q.parts);
        assert(pool.length);
        for (const q of pool) assert(checkAnswer(q, q.answer).correct, region.id + q.prompt);
      }
    }
  }
});
