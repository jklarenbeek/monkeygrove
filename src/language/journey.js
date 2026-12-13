import { Rng } from '../rng.js';
import { scaffoldFor } from '../math/rating.js';
import { story } from '../chorus/book.js';
import { readLanguage, present, nextProblem, checkAnswer, recordResult } from '../languageengine.js';
import { bank } from './bank.js';
import { harbour } from './harbour.js';
import { ink } from './ink.js';
import { deep } from './deep.js';
import { dawn } from './dawn.js';

export const tales = [ink, deep, dawn];
export const names = ['Mies', 'Brom', 'Uil'];
export const relics = ['Inktvleugel', 'Zeedruppel', 'Klokslag'];
export const door = (mask, i) => i === 0 || (i === 1 && !!(mask & 1)) || (i === 2 && !!(mask & 2));

const arrivals = [
  'De achterkant van je dorpsbrief wordt doorzichtig. Een pad loopt dwars door het papier.',
  'Dot herkent de verdeling op je veerboot. Twee even zware golven houden een doorgang open.',
  'De drie seinen uit Maanbaai knipperen in de wijzerplaat. Er schuift een laatje open.',
];

export function echoes(graph, i) {
  const mask = graph.paths[i], lines = [];
  if (graph.memories[i]) lines.push(arrivals[i]);
  if (i === 2 && graph.memories[3]) lines.push('Je lampionnen vormen een brug tussen de wijzers.');
  for (const step of [1, 2]) {
    if (!(mask & (2 << step))) continue;
    const visitor = (i + step) % 3;
    lines.push(tales[visitor].endings[graph.gifts[visitor] - 1].gift);
  }
  if (graph.album.tune) lines.push('Je lied uit De zevende stem laat het slot meetrillen.');
  return lines;
}

export function coda(graph) {
  if (!graph.coda) return [];
  const rooms = [
    'De wijzer stopt bij een veer. In de kamer regent het post. Iedere brief begint met “Lieve…” en wacht geduldig tot jij er iemand bij bedenkt. Knoop bezorgt er eentje aan zichzelf. Voor het eerst krijgt hij antwoord.',
    'De wijzer stopt bij een golf. De kamer is een strand bij eb. In elk schelpje hoor je de stem van iemand die je mist. Brom herkent zijn oma. “Muts op”, zegt ze. Hij trekt hem tot over zijn neus.',
    'De wijzer stopt bij een ster. Aan het plafond hangt de nacht van morgen. Je ziet jezelf met je vrienden aan tafel. Je schaduw schuift nu al een stoel voor je uit. Ze wil er geen seconde van missen.',
  ];
  return [
    'De achtste tik komt uit je eigen zak. Op een piepkleine deur draaien drie tandwieltjes, één voor elk gekozen einde. Je vrienden komen een handje helpen.',
    ...graph.gifts.map((n, i) => tales[i].endings[n - 1].gift),
    rooms[graph.room - 1],
    'Onder de wortels, achter de golven en in de klok zat steeds dezelfde kamer. Het krabje sjouwde haar huis mee omdat ze haar vrienden zo miste. Nu heeft ze drie voordeuren. “En één wc”, zegt Knoop bezorgd.',
    graph.coda === 2 ? 'Je orkestlied klinkt door de brievenbus. De Krabbenkoning schuift een achtste stoel bij voor Knoop. Deze keer staat er wél zijn naam op.' :
      'Er is nog één stoel leeg. Op de zitting ligt een stille schelp. Wat zou er gebeuren als je in De zevende stem een eigen lied bewaart?',
  ];
}

// The active screen owns just an index. The bookmark holds the stable
// prompt, shuffle seed, assistance and an acknowledgement after scoring.
export function current(state, i) {
  const d = i < 0 ? state.practice : state.books[i];
  if (!d?.level) return null;
  let q;
  if (i < 0) q = d.id >= 800 ? harbour[d.id - 800] : bank.find(p => p.id === d.id);
  else {
    const page = tales[i].pages[d.at === 5 ? 4 : d.at];
    if (d.at === 4 || !page) return null;
    q = { ...page.tasks[d.level - 6], level: d.level, page,
      id: 1000 + i * 100 + d.at * 10 + d.level, difficulty: 495 + 105 * (d.level - 6) };
  }
  return q ? present({ ...q, grade: d.level, scaffold: d.scaffold }, new Rng(d.seed)) : null;
}

function reset(d, at, level, rng, scaffold = 1) {
  Object.assign(d, { at, level, seed: rng.int(1, 0xffffffff), solved: false, help: false, misses: 0, scaffold });
}

function turnPage(state, i, at, level, rng) {
  const task = at === 4 ? null : tales[i].pages[at === 5 ? 4 : at]?.tasks[level - 6];
  reset(state.books[i], at, level, rng, task ? scaffoldFor(state.skills[task.skillId].r) : 1);
}

export function start(state, i, grade, rng, now, skill) {
  if (![6, 7, 8].includes(grade)) return false;
  if (i < 0) {
    if (current(state, -1) && !state.practice.solved) return false;
    const q = nextProblem(state, { grade, skill, rng, now });
    state.practice = { id: q.id, focus: !!skill };
    reset(state.practice, 0, grade, rng, q.scaffold);
  } else {
    const d = state.books[i];
    if (!d || d.level && d.at !== 7) return false;
    turnPage(state, i, 0, grade, rng);
  }
  return true;
}

// A deliberate new practice session replaces only the workshop card.
// The separate book bookmarks never move when the child changes subjects.
export function practise(state, grade, rng, now, skill) {
  const q = current(state, -1);
  const next = skill === 'next';
  if (next && (!q || !state.practice.solved)) return false;
  if (skill === 'harbour' || (next && q.sources)) {
    const card = harbour[next ? q.step + 1 : 0];
    if (!card) return false;
    state.practice = { id: card.id, focus: false };
    reset(state.practice, 0, 8, rng, scaffoldFor(state.skills[card.skillId].r));
    return true;
  }
  const focus = next ? state.practice?.focus && q.skillId : skill;
  state.practice = null;
  return start(state, -1, grade, rng, now, focus);
}

export function answer(state, i, value, now) {
  const d = i < 0 ? state.practice : state.books[i];
  const q = current(state, i);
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

export function advance(state, i, action, mask, rng) {
  const d = state.books[i];
  if (!d?.level) return false;
  if (action === 'next' && d.solved && current(state, i)) {
    turnPage(state, i, d.at + 1, d.level, rng);
  } else if (action === 'secret' && d.at === 4 && (mask & 3)) {
    turnPage(state, i, 5, d.level, rng);
  } else if (action === 'choose' && d.at === 7) {
    reset(d, 4, d.level, rng);
  } else if (/^end[012]$/.test(action) && (d.at === 4 || d.at === 6)) {
    const ending = Number(action.at(-1));
    if (ending && (d.at !== 6 || !door(mask, ending))) return false;
    d.last = ending + 1;
    d.seen |= 1 << ending;
    reset(d, 7, d.level, rng);
  } else return false;
  return true;
}

// One atomic edit per gesture. Old views cannot award progress twice,
// and a storage failure cannot publish an ending to another story.
export function commit(profile, source, update, save) {
  if (source !== profile.language) return false;
  const copy = readLanguage(source);
  const result = update(copy, story(profile));
  if (!result) return false;
  profile.language = copy;
  try { if (save()) return result; } catch { /* Restore the exact previous reference below. */ }
  if (source === undefined) delete profile.language;
  else profile.language = source;
  return false;
}
