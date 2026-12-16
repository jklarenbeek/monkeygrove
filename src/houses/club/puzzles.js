// The puzzles of the Crab Club, without any screen or sound. `level` runs from 0, the youngest groups,
// to 3, the oldest. Every one is won by what you lay, set or choose and never by how fast you are.
import { bits, steps } from '../../music/beach/floor.js';
import { families, rhythms } from './rhythms.js';

export const rounds = 4;

// ---- Floor Band: lay one row of eight steps. `drum` is the row that was laid first.
// A task is [kind, numbers, goal]. Level 0 only uses the four beats, which are the even steps.
const beats = list => bits(list.map(n => (n - 1) * 2));
const every = (from, by) => bits([0, 1, 2, 3, 4, 5, 6, 7].filter(x => x >= from - 1 && (x - from + 1) % by === 0));
const ear = (rng, count, even) => {
  const free = even ? [2, 4, 6] : [1, 2, 3, 4, 5, 6, 7];
  return ['ear', [], bits([0, ...rng.shuffle(free).slice(0, count - 1)])];
};
const shift = (mask, by) => ((mask << by) | (mask >> (8 - by))) & 255;
const back = mask => bits(steps(mask).map(x => 7 - x));
const tasks = {
  one: rng => {
    const n = rng.int(1, 4);
    return ['one', [n], beats([n])];
  },
  two: rng => {
    const [a, b] = rng.shuffle([1, 2, 3, 4]).slice(0, 2).sort();
    return ['two', [a, b], beats([a, b])];
  },
  all: () => ['all', [], 0b01010101],
  between: () => ['between', [], 0b10101010],
  echo4: rng => ear(rng, rng.int(2, 3), true),
  echo: rng => ear(rng, 3),
  echo5: rng => ear(rng, rng.int(4, 5)),
  jump: rng => {
    const from = rng.int(1, 3),
      by = rng.int(from === 1 ? 2 : 3, 4);
    return ['jump', [from, by], every(from, by)];
  },
  rest: (rng, drum) => ['rest', [], 255 ^ drum],
  slide: (rng, drum) => {
    const by = rng.int(1, 3);
    return ['slide', [by], shift(drum, by)];
  },
  back: (rng, drum) => ['back', [], back(drum)],
  fill: rng => {
    const parts = rng.shuffle(rng.pick([[3, 3, 2], [4, 2, 2], [4, 3, 1], [2, 3, 2, 1], [1, 2, 1, 4]]));
    let at = 0;
    return ['fill', parts, bits(parts.map(n => (at += n) - n))];
  },
};
const menu = [
  [['one', 'all'], ['two'], ['echo4'], ['two', 'echo4']],
  [['all', 'two'], ['between'], ['echo'], ['two', 'echo']],
  [['jump', 'fill'], ['rest', 'jump'], ['echo'], ['jump', 'echo5']],
  [['fill', 'jump'], ['slide', 'back'], ['rest', 'echo5'], ['fill', 'back', 'slide']],
];
export function beat(rng, level, round, drum = 0) {
  for (;;) {
    const [kind, numbers, goal] = tasks[rng.pick(menu[level][round])](rng, drum);
    // Never ask for silence, for a full row or for the same row as the drum.
    if (goal && goal !== 255 && goal !== drum) return { row: round, kind, numbers, goal, four: level === 0 };
  }
}

// ---- Party Night: four sliders, 0 silent, 1 soft, 2 loud, and from level 2 the tempo: 0 slower, 1, 2 faster.
// A wish lists per slider what is fine. `rule` is for wishes about the whole band.
export const groups = ['drum', 'bass', 'guitar', 'tune'];
const count = (set, n) => groups.filter(g => set[g] === n).length;
const any = '012',
  on = '12';
export const wishes = [
  { id: 'drums', levels: [0, 1], fine: [on, '0', '0', '0'] },
  { id: 'hush', levels: [0, 1], fine: [on, on, '0', on] },
  { id: 'sing', levels: [0, 1], fine: ['0', '0', on, on] },
  { id: 'baby', levels: [0, 1], fine: ['0', on, on, on] },
  { id: 'boom', levels: [0], fine: ['0', on, '0', '0'] },
  { id: 'all', levels: [0], fine: [on, on, on, on] },
  { id: 'belly', levels: [1, 2], fine: ['1', '2', '1', '1'] },
  { id: 'bird', levels: [1, 2], fine: ['1', '0', '1', '2'] },
  { id: 'feet', levels: [1, 2], fine: ['2', '2', '0', '0'] },
  { id: 'night', levels: [1], fine: ['1', '1', '1', '1'] },
  { id: 'boss', levels: [1, 2], fine: ['0', '1', '2', '1'] },
  { id: 'turtle', levels: [2], fine: [on, on, on, on], pace: 0 },
  { id: 'rabbit', levels: [2], fine: [on, on, '0', on], pace: 2 },
  { id: 'moon', levels: [2], fine: ['1', '1', '1', '2'], pace: 0 },
  { id: 'race', levels: [2], fine: ['2', '2', '0', '0'], pace: 2 },
  { id: 'half', levels: [3], fine: [any, '2', any, any], rule: s => count(s, 2) === 2 && count(s, 0) === 2, goal: [2, 2, 0, 0] },
  { id: 'mixed', levels: [3], fine: ['2', any, any, any], rule: s => count(s, 2) === 1 && count(s, 1) === 2 && count(s, 0) === 1, goal: [2, 1, 1, 0] },
  { id: 'more', levels: [3], fine: [on, on, on, '1'], rule: s => count(s, 2) > count(s, 1), goal: [2, 2, 2, 1] },
  { id: 'quarter', levels: [3], fine: [any, any, any, on], pace: 2 },
  { id: 'slower', levels: [3], fine: [any, any, any, on], pace: 0 },
];
export const speeds = [0.75, 1, 1.25];
export const granted = (wish, set) => groups.every((g, i) => wish.fine[i].includes(set[g])) && (wish.pace ?? set.pace) === set.pace && (!wish.rule || wish.rule(set));
// What to change first: [slider, value]. Follow it long enough and every wish is granted.
export function advice(wish, set) {
  if (granted(wish, set)) return null;
  const i = groups.findIndex((g, k) => (wish.goal ? wish.goal[k] !== set[g] : !wish.fine[k].includes(set[g])));
  if (i >= 0) return [groups[i], wish.goal ? wish.goal[i] : Number(wish.fine[i].at(-1))];
  return ['pace', wish.pace];
}
export function wish(rng, level, set, used = []) {
  const fits = wishes.filter(w => w.levels.includes(level) && !used.includes(w.id) && !granted(w, set));
  return rng.pick(fits);
}
// A song whose tempo can be divided by four, so that a quarter more or less is a whole number.
export const quarters = song => song.bpm % 4 === 0;

// ---- Chord Dance: eight tiles of the scale, or thirteen tiles of half a step at level 3.
export const scale = [60, 62, 64, 65, 67, 69, 71, 72];
export const pitch = (tile, half) => (half ? 60 + tile : scale[tile]);
export const triad = root => [root, root + 2, root + 4];
export const moods = { happy: [0, 4, 7], sad: [0, 3, 7] };
export const mood = tiles => {
  const [a, b, c] = [...tiles].sort((x, y) => x - y);
  return c - a !== 7 ? null : b - a === 4 ? 'happy' : b - a === 3 ? 'sad' : null;
};
const scaleMood = root => mood(triad(root).map(t => scale[t]));
const same = (a, b) => a.length === b.length && [...a].sort((x, y) => x - y).every((n, i) => n === [...b].sort((x, y) => x - y)[i]);
const dances = {
  // Which of two friends sings higher, or lower? They stand on their tiles.
  high(rng, level) {
    const gap = level ? rng.int(1, 3) : rng.int(3, 6),
      low = rng.int(0, 7 - gap),
      flip = rng.chance(0.5),
      tiles = flip ? [low + gap, low] : [low, low + gap];
    const up = rng.chance(0.5);
    return { kind: up ? 'higher' : 'lower', tiles, options: [0, 1], answer: tiles.indexOf(up ? low + gap : low) };
  },
  // Walk a little tune. It begins or ends at home, on the first tile.
  walk(rng, level) {
    const long = level ? 4 : 3,
      tune = [rng.int(0, 4)];
    while (tune.length < long - 1) {
      const next = tune.at(-1) + rng.pick(level ? [-2, -1, 1, 2, 4] : [-1, 1, 2]);
      if (next >= 0 && next < 8) tune.push(next);
    }
    if (tune.at(-1) === 0) tune[tune.length - 1] = tune.at(-2) === 2 ? 1 : 2;
    return { kind: 'walk', tune: [...tune, 0] };
  },
  skip(rng) {
    const root = rng.int(0, 3);
    return { kind: 'skip', root, goals: [triad(root)], given: [root] };
  },
  mood(rng) {
    const root = rng.int(0, 3);
    return { kind: 'mood', tiles: triad(root), options: ['happy', 'sad'], answer: scaleMood(root) };
  },
  make(rng) {
    const want = rng.pick(['happy', 'sad']);
    return { kind: 'make', want, goals: [0, 1, 2, 3].filter(r => scaleMood(r) === want).map(triad), given: [] };
  },
  half(rng, level, round) {
    const want = round ? 'sad' : 'happy',
      root = rng.int(0, 5);
    return { kind: 'half', half: true, want, root, goals: [moods[want].map(n => n + root)], given: [root] };
  },
  change(rng) {
    const want = rng.pick(['happy', 'sad']),
      root = rng.int(0, 5),
      was = want === 'happy' ? 'sad' : 'happy';
    return { kind: 'change', half: true, want, root, goals: [moods[want].map(n => n + root)], given: [], start: moods[was].map(n => n + root) };
  },
  // Three chords of a song in C. Only the chord on the first tile sounds finished.
  home(rng) {
    const road = rng.pick([[0, 5, 7], [0, 9, 7], [9, 5, 7]]).map(n => [n, n + (n === 9 ? 3 : 4), n + 7]);
    const options = rng.shuffle([[0, 4, 7], [5, 9, 12], [2, 5, 9]]);
    return { kind: 'home', half: true, road, options, answer: options.findIndex(o => o[0] === 0) };
  },
};
const programme = [['high', 'walk', 'high', 'walk'], ['skip', 'walk', 'skip', 'high'], ['mood', 'make', 'mood', 'make'], ['half', 'change', 'half', 'home']];
export const chord = (rng, level, round) => dances[programme[level][round]](rng, level, round);
export const built = (q, tiles) => q.goals.some(goal => same(goal, tiles));

// ---- Which rhythm? Rhythms you have not named yet come first.
export function rhythm(rng, level, known = 0, used = []) {
  const fresh = rhythms.filter(r => !used.includes(r.id)),
    unknown = fresh.filter(r => !((known >> rhythms.indexOf(r)) & 1));
  const answer = rng.pick(unknown.length ? unknown : fresh).id,
    family = families.find(f => f.includes(answer));
  // Young children choose between very different rhythms, the oldest between relatives.
  const others = level === 3 ? family : level === 2 ? families.flat() : families.filter(f => f !== family).flat();
  return { answer, options: rng.shuffle([answer, ...rng.shuffle(others.filter(id => id !== answer)).slice(0, [1, 2, 3, 3][level])]) };
}
