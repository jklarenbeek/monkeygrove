import { browserLanguage } from '../src/locales.js';
import { migrate } from '../src/state.js';
import { test, vi } from 'vitest';
import { gzipSync } from 'node:zlib';
import { readPack } from '../src/language/unpack.js';
import assert from 'node:assert/strict';
import { Rng } from '../src/rng.js';
import { story } from '../src/chorus/book.js';
import { courseFor, loadCourse, nextProblem, checkAnswer, readLibrary, readLanguage, recordResult, present, SKILLS } from '../src/languageengine.js';
import { NL, NZ, GB, MA, BY, RU, ES, PT, FR, initialYear, playerCourse } from '../src/language/curricula.js';
import { localVoice } from '../src/language/course.js';
import { createCourse } from '../src/language/journey.js';

const nl = await loadCourse(NL);
const en = await loadCourse(NZ);
const us = await loadCourse(MA);
const de = await loadCourse(BY);
const ru = await loadCourse(RU);
const [es, pt, fr] = await Promise.all([ES, PT, FR].map(loadCourse));
const rng = new Rng(1045);
const save = (p, c, update) => c.commit(p, p.language, update, () => true);

test('only matching first-language courses open, and age or school group only suggests the first year', async () => {
  assert.equal(courseFor('en'), NZ);
  assert.equal(courseFor('nl'), NL);
  assert.equal(courseFor('it'), undefined);
  assert.equal(courseFor('en', { subject: 'nl' }), undefined);
  assert.equal(courseFor('en', { id: NL.id }), undefined);
  assert.equal(courseFor('en', { type: 'second' }), undefined);
  await assert.rejects(loadCourse(null));
  assert.throws(() => createCourse(NL, en));
  assert.deepEqual([9, 10, 11, 12].map(age => initialYear(NZ, 8, age)), [5, 6, 7, 8]);
  assert.equal(initialYear(NZ, 7, null), 6);
  assert.equal(initialYear(NL, 7, 12), 7);
  assert.equal(initialYear(NZ, 8, 15), 8);
  assert.equal(initialYear(NL, 5, 8), 6);
});

test('each English year has 40 original practice cards across ten skills and 15 book tasks', () => {
  assert.deepEqual(Object.keys(en.words).sort(), Object.keys(nl.words).sort());
  assert.equal(en.bank.length, 160);
  assert.equal(en.harbour.length, 9);
  assert.equal(new Set(en.bank.map(q => q.id)).size, 160);
  const old = new Set(nl.bank.map(q => q.prompt));
  for (const [tier, year] of NZ.years.entries()) {
    const pool = en.bank.filter(q => q.level === year);
    assert.equal(pool.length, 40);
    for (const skill of Object.keys(SKILLS)) {
      const tasks = pool.filter(q => q.skillId === skill);
      assert(tasks.length >= 3);
      assert.equal(new Set(tasks.map(q => q.parts?.join(' ') || q.prompt)).size, tasks.length);
      const q = en.nextProblem(en.state(), { grade: year, skill, rng });
      assert.equal(q.course, NZ.id);
      assert.equal(q.level, year);
      assert.equal(nextProblem(en.state(), { course: en, grade: year, skill, rng }).level, year);
      assert.equal(q.goal, en.goal(year, skill));
    }
    const pages = en.tales.flatMap(tale => tale.pages);
    assert.equal(pages.length, 15);
    for (const card of [...pool, ...pages.map(p => p.tasks[tier]), ...(year === 8 ? en.harbour : [])]) {
      assert(!old.has(card.prompt));
      assert(card.answer && card.prompt && card.hint && card.why && en.goal(year, card.skillId));
      assert.doesNotMatch(JSON.stringify(card), /Zet de|Kijk naar|Hoofdletter|Lees de|Vul |woordgroep|Gebruik alle/);
      for (let seed = 0; seed < 10; seed++) {
        const q = present(card, new Rng(seed));
        assert(checkAnswer(q, q.answer).correct);
        assert(checkAnswer(q, '  ').empty);
        if (q.parts) assert(!checkAnswer(q, q.parts.join(' ')).correct);
        if (q.options) {
          assert.equal(new Set(q.options).size, 3);
          assert.equal(q.options.filter(s => checkAnswer(q, s).correct).length, 1);
        }
      }
    }
  }
});

test('English checks distinguish NZ spelling, homophones, apostrophes, capitalisation and verb forms', () => {
  const match = (answer, input) => checkAnswer(en.bank.find(q => q.answer === answer), input);
  assert.match(match('colour', 'color').message, /New Zealand/);
  assert.match(match('queue', 'cue').message, /sounds/);
  assert.match(match('Dot’s boat', 'Dots boat').message, /apostrophe/);
  assert(match('Dot’s boat', "  Dot's   boat ").correct);
  assert.match(match('Dot’s boat', 'dot’s boat').message, /capital/);
  assert.match(match('swam', 'swimmed').message, /verb form/);
  assert.match(match('Is it dark?', 'Is it dark.').message, /punctuation/);
  assert.match(checkAnswer({ course: NL.id, answer: 'redt', skillId: 'verb', hint: 'Lees de zin.' }, 'red').message, /uitgang/);
  assert.throws(() => checkAnswer({ course: 'missing' }, 'a'));
});

test('the 1.9.0 save belongs exclusively to Dutch, including a half-solved practice question and previous gifts', () => {
  const old = nl.state();
  assert(nl.practise(old, 8, rng, 0, 'verb'));
  nl.answer(old, -1, 'fout', 0);
  old.books[0] = { ...old.books[0], at: 7, last: 2, seen: 3, seed: 33, level: 8 };
  const expected = nl.current(old, -1);
  delete old.course;
  const next = readLibrary(old);
  assert.deepEqual(next.gifts, [2, 0, 0]);
  assert.deepEqual(next.courses.NL_NL, { ...old, course: NL.id });
  assert.equal(next.courses.EN_NZ, undefined);
  assert.deepEqual(nl.current(nl.state(next), -1), expected);
  assert.deepEqual(en.state(old), en.state());
  assert.deepEqual(readLibrary(structuredClone(next)), next);
  assert(!en.current(old, -1));
  assert(!en.practise(nl.state(), 7, rng, 0, 'read'));
  assert.throws(() => en.nextProblem(nl.state(), { grade: 7, rng }));
  assert.throws(() => nextProblem(nl.state(), { items: en.bank, rng }));
  assert.throws(() => recordResult(en.state(), expected, { correct: true }));
  assert.deepEqual(readLibrary({ v: 2, courses: { EN_NZ: old, unknown: old }, gifts: [2, 2, 3] }), readLibrary());
});

test('a language switch never shares an unfinished question, a hint, a grade or an answer', () => {
  const p = {};
  assert(save(p, nl, d => nl.start(d, 1, 8, rng)));
  const start = p.language;
  const saved = structuredClone(start.courses.NL_NL);
  assert(save(p, en, d => en.start(d, 1, 5, rng)));
  assert(!nl.commit(p, start, () => true, () => true));
  assert(!save(p, en, d => en.answer(d, 1, 'private answer', 1)).correct);
  assert(!JSON.stringify(p).includes('private'));
  const src = p.language;
  const q = en.current(en.state(src), 1);
  const solve = d => en.answer(d, 1, q.answer, 2);
  assert(!en.commit(p, src, solve, () => false));
  assert.equal(p.language, src);
  assert(save(p, en, solve).correct);
  assert(!save(p, en, solve));
  assert.equal(en.state(p.language).skills[q.skillId].solo, 0);
  assert.equal(en.state(p.language).log.length, 1);
  assert.deepEqual(nl.state(p.language), saved);
  assert.equal(nl.current(saved, 1).grade, 8);
  assert(!en.current(saved, 1));
  assert.deepEqual(readLanguage(saved, NZ), en.state());
});

function finish(p, course, i, grade, ending) {
  function page() {
    const q = course.current(course.state(p.language), i);
    assert.equal(q.grade, grade);
    assert(save(p, course, d => course.answer(d, i, q.answer, 100)).correct);
    p.language = readLibrary(JSON.parse(JSON.stringify(p.language)));
    assert.deepEqual(course.current(course.state(p.language), i), q);
    assert(save(p, course, (d, g) => course.advance(d, i, 'next', g.paths[i], rng)));
  }
  assert(save(p, course, d => course.start(d, i, grade, rng)));
  for (let j = 0; j < 4; j++) page();
  if (ending) {
    assert(save(p, course, (d, g) => course.advance(d, i, 'secret', g.paths[i], rng)));
    page();
  }
  assert(save(p, course, (d, g) => course.advance(d, i, 'end' + ending, g.paths[i], rng)));
}

for (const course of [en, us, de, ru, es, pt, fr]) test(course.region.id + ' reaches every page, ending, gift, room and music route', () => {
  for (const grade of course.region.years) {
    const p = { trail: { sharing: { done: 1 }, millletter: { done: 1 }, lanterns: { done: 1 } } };
    const rooms = new Set();
    for (let i = 0; i < 3; i++) finish(p, course, i, grade, 0);
    for (let i = 0; i < 3; i++) for (const choice of [0, 1, 2]) {
      finish(p, course, i, grade, choice);
      const g = story(p);
      const gift = course.tales[i].endings[choice].gift;
      assert(g.open[i + 2]);
      assert(course.coda(g).includes(gift));
      assert(course.echoes(g, (i + 1) % 3).includes(gift));
      rooms.add(g.room);
    }
    assert.equal(rooms.size, 3);
    assert.deepEqual(course.state(p.language).books.map(b => b.seen), [7, 7, 7]);
    assert.deepEqual(nl.state(p.language), nl.state());
  }
});

test('one shared island follows the latest actual choice, including a reselected ending in either language', () => {
  const p = {};
  finish(p, nl, 0, 7, 0);
  assert(en.echoes(story(p), 1).includes(en.tales[0].endings[0].gift));
  finish(p, en, 1, 5, 2);
  assert(nl.echoes(story(p), 0).includes(nl.tales[1].endings[2].gift));
  finish(p, nl, 2, 6, 1);
  assert.equal(story(p).coda, 1);
  assert.equal(nl.state(p.language).log.length, 9);
  assert.equal(en.state(p.language).log.length, 5);
  assert(en.coda(story(p)).every(line => !/Knoop|Mies|Brom|De uil/.test(line)));
  finish(p, en, 0, 7, 1);
  assert.equal(story(p).gifts[0], 2);
  assert(save(p, nl, d => nl.advance(d, 0, 'choose', 3, rng)));
  assert.equal(story(p).gifts[0], 2);
  const old = p.language;
  const choose = d => nl.advance(d, 0, 'end0', 3, rng);
  assert(!nl.commit(p, old, choose, () => { throw Error('full'); }));
  assert.equal(p.language, old);
  assert.equal(story(p).gifts[0], 2);
  assert(save(p, nl, choose));
  assert.equal(story(p).gifts[0], 1);
  assert.equal(en.state(p.language).books[0].last, 2);
  assert.deepEqual(readLibrary(p.language), p.language);
});

test('NZ source cases resume, record each answer once and keep the chosen practice year independent', () => {
  let d = en.state();
  d.grade = 5;
  assert(en.practise(d, 5, rng, 0, 'harbour'));
  for (let i = 0; i < 9; i++) {
    const q = en.current(d, -1);
    assert.equal(q.sources.length, 2);
    assert.equal(q.grade, 8);
    assert.equal(q.step, i);
    assert(en.answer(d, -1, q.answer, i + 1).correct);
    assert(!en.answer(d, -1, q.answer, i + 2));
    d = readLanguage(d);
    assert.deepEqual(en.current(d, -1), q);
    assert.equal(en.practise(d, 5, rng, 0, 'next'), i < 8);
  }
  assert.equal(d.log.length, 9);
  assert.equal(d.grade, 5);
});

test('read-aloud uses only a local voice in the current language, with a matching region first', () => {
  const nl = { localService: true, lang: 'nl-NL' }, nz = { localService: true, lang: 'en_NZ' };
  const uk = { localService: true, lang: 'en-GB' }, cloud = { localService: false, lang: 'en-NZ' };
  assert.equal(localVoice([nl, cloud], NZ), undefined);
  assert.equal(localVoice([cloud, nl, uk], NZ), uk);
  assert.equal(localVoice([nl, cloud, uk, nz], NZ), nz);
  assert.equal(localVoice([nz, uk, nl], NL), nl);
  assert.equal(localVoice([nz, uk], NL), undefined);
});

test('English curriculum choice is local to a player, survives Dutch and respects pre-selector NZ saves', () => {
  assert.equal(courseFor('en', { id: 'EN_US_MA' }), MA);
  assert.equal(courseFor('nl', { id: MA.id }), undefined);
  assert.equal(courseFor('en', { id: 'EN_US' }), undefined);
  assert.equal(playerCourse('en', null, 'en-US'), MA);
  assert.equal(playerCourse('en', null, 'en-NZ'), NZ);
  assert.equal(playerCourse('en', null, 'en-GB'), GB);
  assert.equal(playerCourse('nl', null, 'en-US'), NL);
  assert.deepEqual([9, 10, 11, 12, 13].map(age => initialYear(MA, 8, age)), MA.years);
  assert.equal(initialYear(MA, 8, null), 6);
  assert.equal(initialYear(MA, 8, 15), 8);
  const p = {};
  assert(save(p, en, d => en.start(d, 1, 5, rng)));
  delete p.language.english;
  const before = structuredClone(p.language);
  assert.equal(playerCourse('en', readLibrary(before), 'en-US'), NZ);
  assert(!us.commit(p, p.language, () => true, () => false));
  assert.deepEqual(p.language, before);
  assert(save(p, us, d => us.start(d, 1, 5, rng)));
  const old = p.language;
  assert(save(p, nl, d => nl.start(d, 0, 7, rng)));
  assert(!us.commit(p, old, () => true, () => true));
  assert.equal(playerCourse('en', readLibrary(p.language), 'en-NZ'), MA);
  assert.deepEqual(en.state(p.language), before.courses.EN_NZ);
  assert(save(p, en, () => true));
  assert.equal(playerCourse('en', readLibrary(p.language), 'en-US'), NZ);
  assert.deepEqual(us.state(p.language), old.courses.EN_US_MA);
  const damaged = { ...p.language, english: 'fake' };
  assert(!readLibrary(damaged).english);
  assert.equal(playerCourse('en', readLibrary(damaged), 'en-US'), NZ);
});

test('each Massachusetts grade has distinct original cards, pages, sources, goals and valid answer choices', () => {
  assert.deepEqual(Object.keys(us.words).sort(), Object.keys(en.words).sort());
  assert.equal(us.bank.length, 200);
  assert.equal(us.harbour.length, 30);
  assert.equal(new Set([...us.bank, ...us.harbour].map(q => q.id)).size, 230);
  const nz = new Set([...en.bank, ...en.harbour, ...en.tales.flatMap(t => t.pages.flatMap(p => p.tasks))].map(q => q.answer + q.prompt));
  assert.doesNotMatch(JSON.stringify(us.tales), /letterbox|pyjama|moustache|Mum|practise|harbour(?!")|colours/i);
  for (const [tier, grade] of MA.years.entries()) {
    const pool = us.bank.filter(q => q.level === grade);
    assert.equal(pool.length, 40);
    for (const skill of Object.keys(SKILLS)) {
      const tasks = pool.filter(q => q.skillId === skill);
      assert.equal(tasks.length, 4);
      assert.equal(new Set(tasks.map(q => q.parts?.join(' ') || q.prompt)).size, 4);
      const q = us.nextProblem(us.state(), { grade, skill, rng });
      assert.equal(q.level, grade);
      assert.equal(q.goal, us.goal(grade, skill));
    }
    const pages = us.tales.flatMap(t => t.pages.map(p => p.tasks[tier]));
    const all = [...pool, ...pages, ...us.harbour.filter(q => q.level === grade)];
    assert.equal(all.length, 61);
    for (const card of all) {
      assert(!nz.has(card.answer + card.prompt), card.prompt);
      assert(card.answer && card.prompt && card.hint && card.why && us.goal(grade, card.skillId));
      assert.equal(card.course, MA.id);
      assert.equal(card.level, grade);
      assert.match(card.standard, /^(L|RI|RL|W)\.[4-8]\.[1-9]$/);
      assert.equal(Number(card.standard.split('.')[1]), grade);
      assert.doesNotMatch(card.prompt + card.why + card.hint, /New Zealand|practise|Taal oefenen|Vul |Gebruik alle/);
      const q = present(card, rng);
      assert(checkAnswer(q, q.answer).correct);
      if (q.parts) assert(!checkAnswer(q, q.parts.join(' ')).correct);
      if (q.options) {
        assert.equal(new Set(q.options).size, 3);
        assert.equal(q.options.filter(s => checkAnswer(q, s).correct).length, 1);
      }
    }
  }
});

test('US and NZ spelling, voice selection, scoring and simultaneous bookmarks remain regional', () => {
  const color = us.bank.find(q => q.answer === 'color');
  assert.match(checkAnswer(color, 'colour').message, /US spelling/);
  assert(checkAnswer(color, 'color').correct);
  const voice = { localService: true, lang: 'en-US' }, kiwi = { localService: true, lang: 'en-NZ' };
  assert.equal(localVoice([kiwi, voice], MA), voice);
  assert.equal(localVoice([voice, kiwi], NZ), kiwi);
  assert.equal(localVoice([{ ...voice, localService: false }, { lang: 'nl', localService: true }], MA), undefined);
  const d = us.state(), n = en.state();
  assert(us.start(d, 0, 5, rng));
  assert(en.start(n, 0, 5, rng));
  assert.notEqual(us.current(d, 0).prompt, en.current(n, 0).prompt);
  assert(!us.current(n, 0));
  assert(!en.practise(d, 5, rng, 0, 'read'));
  assert.throws(() => us.nextProblem(n, { grade: 5, rng }));
  assert.throws(() => recordResult(n, color, { correct: true }));
  assert.deepEqual(readLanguage(n, MA), us.state());
  assert.deepEqual(readLibrary({ v: 2, courses: { EN_US_MA: n }, english: MA.id }), readLibrary());
});

test('the two US investigations resume at the chosen grade even if the next practice grade changes', () => {
  for (const grade of MA.years) {
    let d = us.state();
    assert(us.practise(d, grade, rng, 0, 'harbour'));
    for (let step = 0; step < 6; step++) {
      const q = us.current(d, -1);
      assert.equal(q.grade, grade);
      assert.equal(q.caseIndex, Math.floor(step / 3));
      assert.equal(q.step, step);
      assert.equal(q.sources.length, 2);
      assert(us.answer(d, -1, q.answer, step).correct);
      assert(!us.answer(d, -1, q.answer, step));
      d = readLanguage(JSON.parse(JSON.stringify(d)));
      assert.deepEqual(us.current(d, -1), q);
      assert.equal(us.practise(d, 4, rng, 0, 'next'), step < 5);
    }
    assert.equal(d.log.length, 6);
  }
});

test('a shared choice crosses three courses without transferring a single score', () => {
  const p = {};
  finish(p, nl, 0, 6, 0);
  finish(p, en, 1, 6, 2);
  finish(p, us, 2, 6, 1);
  assert(story(p).coda);
  for (const [i, c] of [nl, en, us].entries()) {
    const state = c.state(p.language);
    assert.equal(state.books.filter(b => b.last).length, 1);
    assert.equal(state.log.length, i === 0 ? 4 : 5);
    assert(c.coda(story(p)).includes(c.tales[2].endings[1].gift));
  }
});

test('the offline decoder reads the same multilingual records without native gzip support', async () => {
  const values = [nl.words, en.words, us.words, us.harbour];
  const bytes = gzipSync(JSON.stringify(values));
  assert.deepEqual(await readPack(new Response(bytes)), values);
  vi.stubGlobal('DecompressionStream', undefined);
  try {
    assert.deepEqual(await readPack(new Response(bytes)), values);
    await assert.rejects(readPack(new Response(null, { status: 404 })));
  } finally { vi.unstubAllGlobals(); }
});

test('Bayern has a native first-language course with five age suggestions and no English fallback', () => {
  assert.equal(courseFor('de'), BY);
  assert.equal(courseFor('de', { subject: 'en' }), undefined);
  assert.equal(courseFor('de', { id: MA.id }), undefined);
  assert.equal(courseFor('nl', { id: BY.id }), undefined);
  assert.equal(courseFor('en', { id: BY.id }), undefined);
  assert.deepEqual([8, 9, 10, 11, 12].map(age => initialYear(BY, 8, age)), BY.years);
  assert.equal(initialYear(BY, 6, null), 4);
  const local = lang => ({ lang, localService: true });
  assert.equal(localVoice([local('nl'), local('en-US'), { lang: 'de-DE', localService: false }], BY), undefined);
  assert.equal(localVoice([local('de-AT'), local('de-DE')], BY).lang, 'de-DE');
  assert.equal(playerCourse('de', { english: MA.id }, 'en-NZ'), BY);
});

test('each Bavarian level has 40 exercises, two investigations and 15 story tasks with curriculum references', () => {
  assert.deepEqual(Object.keys(de.words).sort(), Object.keys(nl.words).sort());
  assert.equal(new Set([...de.bank, ...de.harbour].map(q => q.id)).size, 230);
  const all = new Set();
  for (const [tier, grade] of BY.years.entries()) {
    const pool = de.bank.filter(q => q.level === grade);
    for (const skill of Object.keys(SKILLS)) {
      assert.equal(pool.filter(q => q.skillId === skill).length, 4);
      assert(de.goal(grade, skill).length > 8);
    }
    const cases = de.harbour.filter(q => q.level === grade);
    assert.deepEqual(cases.map(q => q.caseIndex), [0, 0, 0, 1, 1, 1]);
    const pages = de.tales.flatMap(t => t.pages.map(p => p.tasks[tier]));
    assert.equal(pages.length, 15);
    for (const q of [...pool, ...cases, ...pages]) {
      assert(q.prompt && q.answer && q.hint && q.why);
      assert.equal(q.course, BY.id);
      assert.equal(q.level, grade);
      if (grade < 5 && q.skillId === 'marks') assert.equal(q.standard, 'D3/4 4.3');
      if (grade < 6) assert.doesNotMatch([q.why, q.prompt].join(' '), /Futur|Plusquamperfekt/);
      assert(q.standard.startsWith(grade < 5 ? 'D3/4 ' : 'D' + grade + ' '));
      assert(checkAnswer(q, q.answer).correct);
      if (q.options) {
        assert.equal(new Set(q.options).size, 3);
        assert.equal(q.options.filter(a => checkAnswer(q, a).correct).length, 1);
      }
      if (q.parts) assert.equal(q.parts.join(' '), q.answer);
      all.add(q.prompt + q.answer);
    }
  }
  assert.equal(all.size, 305);
  assert.doesNotMatch(JSON.stringify([de.words, de.tales, de.bank, de.harbour]),
    /\b(?:Bouw de zin|Begin met|Write the|Grade|Continue with|Jouw|Kies het|Check the|Try again|Owl|The Eighth Tick|Geheim pad)\b/);
});

test('German spelling keeps capitals, umlauts and ß meaningful and accepts decomposed Unicode', () => {
  const card = answer => de.bank.find(q => q.answer === answer);
  assert.match(checkAnswer(card('Hund'), 'hund').message, /Groß-/);
  assert.match(checkAnswer(card('Floß'), 'Floss').message, /ß/);
  assert.match(checkAnswer(card('Kälte'), 'Kalte').message, /Umlaut/);
  assert.match(checkAnswer(card('dass'), 'das').message, /welches/);
  assert(checkAnswer(card('Bäume'), ' Bäume '.normalize('NFD')).correct);
  assert(!checkAnswer({ ...card('Hund'), skillId: 'syntax' }, 'hund').correct);
  assert(!checkAnswer(card('Kälte'), 'Kaelte').correct);
});

test('German guests cross an existing English and Dutch graph without transferring bookmarks or changing US preference', () => {
  const p = {};
  finish(p, en, 0, 8, 0);
  finish(p, nl, 1, 7, 2);
  assert(save(p, us, d => us.start(d, 1, 4, rng)));
  const old = structuredClone(p.language);
  assert(de.echoes(story(p), 2).includes(de.tales[0].endings[0].gift));
  finish(p, de, 2, 6, 1);
  assert.equal(story(p).coda, 1);
  assert(us.coda(story(p)).includes(us.tales[2].endings[1].gift));
  assert(de.coda(story(p)).includes(de.tales[2].endings[1].gift));
  assert.equal(playerCourse('en', p.language, 'en-NZ'), MA);
  for (const c of [nl, en, us]) assert.deepEqual(c.state(p.language), c.state(old));
  assert.equal(de.state(p.language).log.length, 5);
  assert.equal(de.current(us.state(p.language), 1), null);
  const before = p.language;
  assert(!de.commit(p, before, d => de.start(d, 0, 3, rng), () => false));
  assert.equal(p.language, before);
});

for (const course of [de, ru, es, pt, fr]) test(course.region.id + ' paired texts keep the original level on resume even across a grade change', () => {
  for (const grade of course.region.years) {
    const p = {};
    for (let step = 0; step < 6; step++) {
      assert(save(p, course, d => course.practise(d, step ? course.region.years.at(-1) : grade, rng, step, step ? 'next' : 'harbour')));
      p.language = readLibrary(structuredClone(p.language));
      const q = course.current(course.state(p.language), -1);
      assert.equal(q.grade, grade);
      assert.equal(q.step, step);
      assert.equal(q.sources.length, 2);
      assert.equal(!!q.tell, step % 3 === 2);
      assert(save(p, course, d => course.answer(d, -1, q.answer, step)).correct);
      assert(!save(p, course, d => course.answer(d, -1, q.answer, step)));
    }
    assert(!save(p, course, d => course.practise(d, grade, rng, 7, 'next')));
    assert.equal(course.state(p.language).log.length, 6);
  }
});

test('the whole game respects browser defaults, regional choices and saved library settings', () => {
  for (const [locale, lang] of Object.entries({ 'ru-RU': 'ru', RU_kz: 'ru', 'de-AT': 'de', 'en-US': 'en-US', 'en-NZ': 'en-NZ', 'en-GB': 'en-GB' })) {
    assert.equal(browserLanguage(locale), lang);
  }
  assert.equal(playerCourse('en-US', { english: NZ.id }), MA);
  assert.equal(playerCourse('en-GB', { english: MA.id }), GB);
  assert.equal(playerCourse('en-NZ', { english: MA.id }), NZ);
  for (const [old, expected] of [
    [{ germanLibrary: true }, 'de'], [{ germanLibrary: false }, 'nl'],
    [{ libraryLang: '', germanLibrary: true }, 'nl'], [{ libraryLang: 'ru', germanLibrary: true }, 'ru'],
    [{ libraryLang: 'unknown' }, 'nl'],
  ]) {
    const save = migrate({ v: 1, settings: { ...old, lang: 'nl' }, profiles: [{ id: 'a', lang: 'nl' }], activeProfile: 'a' });
    assert.equal(save.settings.lang, expected);
    assert.equal(save.profiles[0].lang, expected);
    assert(!('libraryLang' in save.settings || 'germanLibrary' in save.settings));
  }
});

test('Russian is a separate first-language course with local speech and explicit grade placement', () => {
  assert.equal(courseFor('ru'), RU);
  assert.equal(courseFor('ru', { subject: 'de' }), undefined);
  assert.equal(courseFor('ru', { type: 'second' }), undefined);
  assert.equal(courseFor('ru', { id: BY.id }), undefined);
  assert.equal(courseFor('en', { id: RU.id }), undefined);
  assert.deepEqual([9, 10, 11, 12, 13].map(age => initialYear(RU, 8, age)), RU.years);
  assert.equal(initialYear(RU, 6, null), 3);
  assert.equal(playerCourse('ru', { english: NZ.id }, 'de-DE'), RU);
  const local = lang => ({ lang, localService: true });
  assert.equal(localVoice([local('nl'), local('de-DE'), { lang: 'ru-RU', localService: false }], RU), undefined);
  assert.equal(localVoice([local('ru-KZ'), local('ru_RU')], RU).lang, 'ru_RU');
});

test('each Russian class has ten tracks, two source pairs and three complete books in Cyrillic', () => {
  assert.deepEqual(Object.keys(ru.words).sort(), Object.keys(nl.words).sort());
  assert.equal(new Set([...ru.bank, ...ru.harbour].map(q => q.id)).size, 230);
  const unique = new Set();
  const native = (key, value) => {
    if (typeof value === 'string' && key !== 'course' && key !== 'skillId') assert.doesNotMatch(value, /[a-z]/i, key);
    return value;
  };
  JSON.stringify([ru.goals, ru.words, ru.tales, ru.bank, ru.harbour], native);
  for (const [tier, grade] of RU.years.entries()) {
    const pool = ru.bank.filter(q => q.level === grade);
    for (const skill of Object.keys(SKILLS)) {
      assert.equal(pool.filter(q => q.skillId === skill).length, 4);
      assert(ru.goal(grade, skill).length > 8);
    }
    const cases = ru.harbour.filter(q => q.level === grade);
    assert.deepEqual(cases.map(q => q.caseIndex), [0, 0, 0, 1, 1, 1]);
    const pages = ru.tales.flatMap(t => t.pages.map(p => p.tasks[tier]));
    assert.equal(pages.length, 15);
    for (const q of [...pool, ...cases, ...pages]) {
      assert(q.prompt && q.answer && q.hint && q.why);
      assert.equal(q.course, RU.id);
      assert.equal(q.level, grade);
      assert(q.standard.startsWith('ФРП · ' + grade + ' класс · '));
      assert(checkAnswer(q, q.answer).correct);
      if (q.options) {
        assert.equal(new Set(q.options).size, 3);
        assert.equal(q.options.filter(a => checkAnswer(q, a).correct).length, 1);
      } else if (q.parts) {
        assert.equal(q.parts.join(' '), q.answer);
        assert.equal(q.parts.length, 3);
      } else assert.match(q.answer, /^[а-яё]+$/u); // Every input can be entered on the in-game keyboard.
      unique.add(q.prompt + q.answer);
    }
  }
  assert.equal(unique.size, 305);
});

test('Russian free input handles stress and Unicode without weakening spelling or option checks', () => {
  const card = answer => ru.bank.find(q => q.answer === answer);
  assert(checkAnswer(card('трава'), ' Трава́ ').correct);
  assert(checkAnswer(card('шёпот'), 'шёпот'.normalize('NFD')).correct);
  assert.match(checkAnswer(card('шёпот'), 'шепот').message, /е и ё/);
  assert(checkAnswer(card('попадёт'), 'попадет').correct);
  assert.match(checkAnswer(card('трава'), 'трaва').message, /клавиатуру/);
  assert.match(checkAnswer(card('подъезд'), 'подьезд').message, /знаки/);
  assert.match(checkAnswer(card('написанное'), 'написаное').message, /букв н/);
  assert(!checkAnswer(card('прокатиться'), 'прокатится').correct);
  assert(!checkAnswer(card('пенится'), 'пениться').correct);
  assert(!checkAnswer(card('парус'), 'ПАРУС').correct);
  assert(!checkAnswer(card('трава'), 'gras').correct);
});

test('Russian choices cross the island in both directions without changing other course records', () => {
  const p = {};
  finish(p, de, 0, 4, 0);
  finish(p, nl, 1, 7, 2);
  assert(save(p, en, d => en.start(d, 1, 6, rng)));
  assert(save(p, us, d => us.start(d, 1, 4, rng)));
  const old = structuredClone(p.language);
  assert(ru.echoes(story(p), 2).includes(ru.tales[0].endings[0].gift));
  finish(p, ru, 2, 7, 1);
  assert.equal(story(p).coda, 1);
  assert.equal(playerCourse('en', p.language, 'en-NZ'), MA);
  for (const c of [nl, en, us, de]) {
    assert(c.coda(story(p)).includes(c.tales[2].endings[1].gift));
    assert.deepEqual(c.state(p.language), c.state(old));
    assert.equal(ru.current(c.state(p.language), 1), null);
  }
  assert.equal(ru.state(p.language).log.length, 5);
  const before = p.language;
  assert(!ru.commit(p, before, d => ru.start(d, 0, 3, rng), () => false));
  assert.equal(p.language, before);
});

for (const course of [es, pt, fr]) {
  const { region, words } = course;

  test(region.id + ' provides 40 independent cards, 6 source tasks and 15 book pages per year', () => {
    assert.equal(playerCourse(region.lang, {}, 'en-US'), region);
    assert.deepEqual([9, 10, 11, 12].map(age => initialYear(region, 8, age)), [4, 5, 6, 6]);
    assert.deepEqual([6, 7, 8].map(group => initialYear(region, group, null)), [4, 5, 6]);
    assert.equal(courseFor(region.lang, { subject: 'nl' }), undefined);
    const voice = { lang: region.locale, localService: true };
    assert.equal(localVoice([{ ...voice, localService: false }, voice], region), voice);
    assert.equal(new Set([...course.bank, ...course.harbour].map(q => q.id)).size, 138);
    const unique = new Set();
    for (const [tier, grade] of region.years.entries()) {
      assert(words.grades[grade]);
      const pool = course.bank.filter(q => q.level === grade);
      for (const skill of Object.keys(SKILLS)) {
        assert.equal(pool.filter(q => q.skillId === skill).length, 4);
        assert.equal(course.nextProblem(course.state(), { grade, skill, rng }).level, grade);
        assert(course.goal(grade, skill).length > 8);
      }
      const cases = course.harbour.filter(q => q.level === grade);
      assert.deepEqual(cases.map(q => q.caseIndex), [0, 0, 0, 1, 1, 1]);
      assert(cases[2].tell && cases[5].tell);
      const pages = course.tales.flatMap(t => t.pages.map(p => p.tasks[tier]));
      assert.equal(pages.length, 15);
      for (const q of [...pool, ...cases, ...pages]) {
        assert(q.prompt && q.answer && q.hint && q.why && q.standard);
        assert.equal(q.course, region.id);
        assert.equal(q.level, grade);
        assert(checkAnswer(q, q.answer.normalize('NFD')).correct);
        assert(!checkAnswer(q, '').correct);
        if (q.options) {
          assert.equal(new Set(q.options).size, 3);
          assert.equal(q.options.filter(a => checkAnswer(q, a).correct).length, 1);
        }
        if (q.parts) assert.equal(q.parts.join(' '), q.answer);
        unique.add(q.prompt + q.answer);
      }
    }
    assert.equal(unique.size, 183);
    const first = course.tales[0].pages[0].tasks[0];
    const plain = first.answer.normalize('NFD').replace(/\p{M}/gu, '');
    const response = checkAnswer(first, plain);
    assert(!response.correct && response.message !== first.hint);
    assert(!checkAnswer(first, first.answer.toUpperCase()).correct);
    assert.doesNotMatch(JSON.stringify(course.tales), /De achtste|Your turn|Next page|Check your|Bouw de zin|Geheim pad/);
  });
}

test('a Spanish discovery opens the Portuguese trail and all three visitors speak French at the door', () => {
  const p = {};
  assert(save(p, us, d => us.start(d, 1, 6, rng)));
  const existing = us.state(p.language);
  finish(p, es, 0, 4, 0);
  assert(pt.echoes(story(p), 1).includes(pt.tales[0].endings[0].gift));
  assert.equal(pt.state(p.language).books[0].level, 0);
  finish(p, pt, 1, 5, 2);
  finish(p, fr, 2, 6, 1);
  assert.equal(story(p).coda, 1);
  for (const [i, ending] of [0, 2, 1].entries()) {
    assert(fr.coda(story(p)).includes(fr.tales[i].endings[ending].gift));
  }
  assert.deepEqual([es, pt, fr].map(c => c.state(p.language).log.length), [4, 5, 5]);
  assert.deepEqual(us.state(p.language), existing);
  assert.equal(playerCourse('en', p.language), MA);
  assert.equal(es.current(fr.state(p.language), 2), null);
  const old = p.language;
  assert(!es.commit(p, old, d => es.start(d, 0, 5, rng), () => false));
  assert.equal(p.language, old);
});
