import { Rng } from '../rng.js';
import { scaffoldFor } from '../math/rating.js';
import { story } from '../chorus/book.js';
import { readLibrary, readLanguage } from './state.js';
import { selectProblem } from './selection.js';
import { checkAnswer, present } from './answers.js';
import { recordResult } from './results.js';

export const door = (mask, i) => i === 0 || (i === 1 && !!(mask & 1)) || (i === 2 && !!(mask & 2));

export function createCourse(region, pack) {
  if (pack.id !== region.id) throw new RangeError('Wrong curriculum');
  // Tag even an unshuffled authoring item so checks cannot use another
  // language's rules when called outside the interactive journey.
  const tag = q => ({ ...q, course: region.id });
  const course = {
    ...pack, region,
    bank: pack.bank.map(tag),
    harbour: pack.harbour.map(tag),
    tales: pack.tales.map(t => ({ ...t, pages: t.pages.map(p => ({ ...p, tasks: p.tasks.map(tag) })) })),
    state: raw => readLibrary(raw).courses[region.id] ?? readLanguage(null, region),
    sourcesFor: grade => course.harbour.find(card => card.level === grade) ?? course.harbour[0],
    goal: (year, id) => pack.goals[year][id],
    nextProblem(state, options) {
      const q = selectProblem(region, course.bank, state, options);
      return { ...q, goal: course.goal(q.level, q.skillId) };
    },
    echoes: (graph, i) => echoes(pack, graph, i),
    coda: graph => coda(pack, graph),
    current: (state, i) => current(course, state, i),
    start: (...args) => start(course, ...args),
    practise: (...args) => practise(course, ...args),
    answer: (...args) => answer(course, ...args),
    advance: (...args) => advance(course, ...args),
    commit: (...args) => commit(region, ...args),
  };
  return course;
}

function echoes({ words, tales }, graph, i) {
  const mask = graph.paths[i], lines = [];
  if (graph.memories[i]) lines.push(words.arrivals[i]);
  if (i === 2 && graph.memories[3]) lines.push(words.lights);
  for (const step of [1, 2]) {
    if (!(mask & (2 << step))) continue;
    const visitor = (i + step) % 3;
    lines.push(tales[visitor].endings[graph.gifts[visitor] - 1].gift);
  }
  if (graph.album.tune) lines.push(words.tune);
  return lines;
}

function coda({ words, tales }, graph) {
  if (!graph.coda) return [];
  return [
    words.coda[0], ...graph.gifts.map((n, i) => tales[i].endings[n - 1].gift),
    words.rooms[graph.room - 1], words.coda[1], words.coda[graph.coda === 2 ? 2 : 3],
  ];
}

// The active screen owns just an index. The bookmark holds the stable
// prompt, shuffle seed, assistance and an acknowledgement after scoring.
function current(course, state, i) {
  if (state.course !== course.region.id) return null;
  const { tales, bank, harbour, region } = course;
  const d = i < 0 ? state.practice : state.books[i];
  const tier = region.years.indexOf(d?.level);
  if (tier < 0) return null;
  let q;
  if (i < 0) q = d.id >= 800 ? harbour.find(p => p.id === d.id) : bank.find(p => p.id === d.id);
  else {
    const page = tales[i].pages[d.at === 5 ? 4 : d.at];
    if (d.at === 4 || !page) return null;
    q = { ...page.tasks[tier], level: d.level, page,
      id: 1000 + i * 100 + d.at * 10 + d.level, difficulty: 495 + 105 * tier };
  }
  if (!q || q.sources && q.level !== d.level) return null;
  return present({ ...q, course: region.id, goal: course.goal(q.level, q.skillId), grade: d.level, scaffold: d.scaffold }, new Rng(d.seed));
}

function reset(d, at, level, rng, scaffold = 1) {
  Object.assign(d, { at, level, seed: rng.int(1, 0xffffffff), solved: false, help: false, misses: 0, scaffold });
}

function turnPage(course, state, i, at, level, rng) {
  const task = at === 4 ? null : course.tales[i].pages[at === 5 ? 4 : at]?.tasks[course.region.years.indexOf(level)];
  reset(state.books[i], at, level, rng, task ? scaffoldFor(state.skills[task.skillId].r) : 1);
}

function start(course, state, i, grade, rng, now, skill) {
  if (state.course !== course.region.id || !course.region.years.includes(grade)) return false;
  if (i < 0) {
    if (current(course, state, -1) && !state.practice.solved) return false;
    const q = course.nextProblem(state, { grade, skill, rng, now });
    state.practice = { id: q.id, focus: !!skill };
    reset(state.practice, 0, grade, rng, q.scaffold);
  } else {
    const d = state.books[i];
    if (!d || d.level && d.at !== 7) return false;
    turnPage(course, state, i, 0, grade, rng);
  }
  return true;
}

// A deliberate new practice session replaces only the workshop card.
// The separate book bookmarks never move when the child changes subjects.
function practise(course, state, grade, rng, now, skill) {
  if (state.course !== course.region.id || !course.region.years.includes(grade)) return false;
  const q = current(course, state, -1);
  const next = skill === 'next';
  if (next && (!q || !state.practice.solved)) return false;
  if (skill === 'harbour' || (next && q.sources)) {
    if (next && q.step + 1 === (q.total ?? course.harbour.length)) return false;
    const card = next ? course.harbour.find(card => card.id === q.id + 1) : course.sourcesFor(grade);
    if (!card) return false;
    state.practice = { id: card.id, focus: false };
    reset(state.practice, 0, card.level, rng, scaffoldFor(state.skills[card.skillId].r));
    return true;
  }
  const focus = next ? state.practice?.focus && q.skillId : skill;
  state.practice = null;
  return start(course, state, -1, grade, rng, now, focus);
}

function answer(course, state, i, value, now) {
  const d = i < 0 ? state.practice : state.books[i];
  const q = current(course, state, i);
  if (!q || d.solved) return false;
  const result = checkAnswer(q, value);
  if (result.empty) return false;
  if (!result.correct) {
    d.help = true;
    d.misses = Math.min(3, d.misses + 1);
  } else {
    d.solved = true;
    recordResult(state, q, { correct: true, usedHint: d.help || !!d.misses }, { now });
  }
  return result;
}

function advance(course, state, i, action, mask, rng) {
  const d = state.books[i];
  if (state.course !== course.region.id || !d?.level) return false;
  if (action === 'next' && d.solved && current(course, state, i)) {
    // Distinguish a full reread from revisiting the ending menu. Preserve
    // this evidence through the secret page and a reload before choosing.
    if (d.at === 3 && d.last) d.reread = true;
    turnPage(course, state, i, d.at + 1, d.level, rng);
  } else if (action === 'secret' && d.at === 4 && (mask & 3)) {
    turnPage(course, state, i, 5, d.level, rng);
  } else if (action === 'choose' && d.at === 7) {
    reset(d, 4, d.level, rng);
  } else if (/^end[012]$/.test(action) && (d.at === 4 || d.at === 6)) {
    const ending = Number(action.at(-1));
    if (ending && (d.at !== 6 || !door(mask, ending))) return false;
    delete d.reread;
    d.last = ending + 1;
    d.seen |= 1 << ending;
    reset(d, 7, d.level, rng);
  } else return false;
  return true;
}

// Each transaction replaces the whole library. A stale tab cannot overwrite
// another course's recent choice, even when its own bookmark hasn't changed.
function commit(region, profile, source, update, save) {
  if (source !== profile.language) return false;
  const library = readLibrary(source);
  const copy = library.courses[region.id] ?? readLanguage(null, region);
  const before = copy.books.map(b => b.at);
  const result = update(copy, story(profile));
  if (!result || copy.course !== region.id) return false;
  library.courses[region.id] = copy;
  if (region.lang === 'en') library.english = region.id;
  copy.books.forEach((b, i) => {
    if (b.at === 7 && before[i] !== 7) library.gifts[i] = b.last;
  });
  profile.language = library;
  try { if (save()) return result; } catch { /* Restore the exact previous reference below. */ }
  if (source === undefined) delete profile.language;
  else profile.language = source;
  return false;
}
