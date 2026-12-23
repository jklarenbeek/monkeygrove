import assert from 'node:assert/strict';
import { test, vi } from 'vitest';
import { Rng } from '../src/rng.js';
import { evidence } from '../src/history.js';
import { createMathState, nextProblem, recordResult } from '../src/mathengine.js';
import { readLibrary } from '../src/language/state.js';
import { loadCourse } from '../src/language/course.js';
import { recordResult as word } from '../src/language/results.js';
import { GB } from '../src/language/curricula.js';
import { periods, goals, focus } from '../src/voyage/growth.js';
import { decode, encode, limit } from '../src/voyage/transfer.js';
import { createCurriculumState, setCurriculumGroep } from '../src/curriculum/placement.js';

const rng = new Rng('growth');
const stamp = (y, m, d) => new Date(y, m - 1, d, 12).getTime();

test('older log evidence is counted once, daily totals survive 200 entries and month and Monday boundaries', () => {
  const m = createMathState();
  m.log.push({ t: stamp(2025, 12, 31), ok: true }, { t: stamp(2026, 1, 4), ok: true, hint: true });
  const now = stamp(2026, 1, 5);
  for (let i = 0; i < 250; i++) {
    recordResult(m, nextProblem(m, { skill: 'area', rng, now }), { correct: i % 2, usedHint: false }, { now });
  }
  assert.equal(m.log.length, 200);
  assert.deepEqual(evidence(m), [[20251231, 1, 1], [20260104, 1, 0], [20260105, 250, 125]]);
  assert.deepEqual(periods(m, now, false).slice(-2).map(p => [p.count, p.solo]), [[2, 1], [250, 125]]);
  assert.deepEqual(periods(m, now, true).slice(-2).map(p => [p.count, p.solo]), [[1, 1], [251, 125]]);
  assert.deepEqual(periods(m, now, false, true).slice(-2).map(p => [p.count, p.solo]), [[2, 0], [250, 125]]);
});

test('each explorer has separate goals and course history, weak skills precede unknown ones', async () => {
  const course = await loadCourse(GB), state = course.state(null);
  const p = { math: createMathState(), curriculum: setCurriculumGroep(createCurriculumState(), 8) };
  const now = stamp(2026, 12, 13);
  for (let i = 0; i < 6; i++) {
    const q = course.nextProblem(state, { grade: 6, skill: 'marks', rng, now });
    word(state, q, { correct: true, usedHint: true }, { now });
  }
  p.language = readLibrary({ v: 2, courses: { EN_GB: state } });
  assert.equal(focus(goals(p, course, now)).id, 'marks');
  assert.equal(focus(goals(p, course, now)).kind, 'repeat');
  assert.deepEqual(evidence(course.state(p.language)), [[20261213, 6, 0]]);
  assert.equal(focus(goals({ ...p, language: undefined }, course, now)).kind, 'empty');
});

test('file round trip preserves credit, skips personal details and appends atomically', async () => {
  const data = new Map();
  vi.stubGlobal('localStorage', { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) });
  try {
    const s = await import('../src/state.js');
    const p = s.createProfile('Private Name', { lang: 'en-GB', birthDate: '2016-01-21' });
    p.curriculum = setCurriculumGroep(p.curriculum, 8);
    p.voyage = { v: 1, chapters: [{ seen: 1, last: 1, step: 3 }] };
    p.town = { districts: [[], []], badges: 3 };
    p.townOrders = [5, 7, 2];
    p.groveLand = { plots: { tide: { flags: 4 } } };
    p.beach = { plays: [2, 0, 1], club: { games: [1, 1], rhythms: 5, beat: [17, 68, 85, 170], name: 'x' } };
    p.clock = { v: 1, seen: 3, stars: [16, 40, 99], times: [287, 12, 12, 288], name: 'x' };
    const q = nextProblem(p.math, { skill: 'coordinates', rng });
    recordResult(p.math, q, { correct: true }, { now: stamp(2026, 10, 2) });
    const text = encode(p);
    assert.doesNotMatch(text, /Private Name|2016-01-21|birthDate|observation|prompt/);
    const d = decode(text);
    assert.equal(d.groveLand.plots.tide.flags, 4);
    assert.equal(d.town.badges, 3);
    assert.deepEqual(d.townOrders, [5, 7]);
    assert.deepEqual(d.beach, { plays: [2, 0, 1, 0, 0, 0, 0], club: { games: [1, 1, 0, 0, 0], rhythms: 5, beat: [17, 68, 85, 170] } });
    assert.deepEqual(d.clock, { v: 1, seen: 3, stars: [16, 40], times: [12, 287] });
    assert.equal(d.voyage.chapters[0].step, 3);
    assert.equal(d.math.skills.coordinates.n, 1);
    assert.deepEqual(d.math.skills.coordinates.soloHist, [1]);
    assert.deepEqual(d.math.verified.days, p.math.verified.days);
    assert.equal(d.math.log[0].solo, true);
    assert.equal(d.curriculum.groep, 8);
    const previous = s.activeProfile().id;
    const second = s.appendExplorer(d, 2, 'Copy');
    assert(second);
    assert.deepEqual(second.clock, d.clock);
    assert.notEqual(second.id, previous);
    assert.equal(s.activeProfile().id, previous);
    assert.equal(s.profiles().length, 2);
    localStorage.setItem = () => { throw Error('full'); };
    assert(!s.appendExplorer(d, 3, 'Failed'));
    assert.equal(s.profiles().length, 2);
    assert.equal(s.activeProfile().id, previous);
    const modified = JSON.parse(text);
    modified.data.town.badges = 8;
    modified.data.townOrders = [8, '7'];
    const safe = decode(JSON.stringify(modified));
    assert.equal(safe.town.badges, undefined);
    assert.deepEqual(safe.townOrders, [0, 0]);
    modified.data.avatar.creature = 'other';
    modified.data.math.skills.area.extra = 'never';
    modified.data.name = 'never';
    assert.doesNotMatch(JSON.stringify(decode(JSON.stringify(modified))), /never|other/);
    for (const bad of ['', '{}', text.slice(0, -4), text + ' '.repeat(limit), 'null']) assert.equal(decode(bad), null);
  } finally { vi.unstubAllGlobals(); }
});
