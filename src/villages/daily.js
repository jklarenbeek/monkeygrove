import { Rng } from '../rng.js';
import { dealRound } from '../math/trail.js';

export const jobs = { spring: 'buds', summer: 'pool', autumn: 'market', winter: 'mittens' };
const visitors = ['duckling', 'redpanda', 'kitten', 'turtle', 'dragon', 'piglet', 'owl', 'bunny'];
const total = (a) => a.reduce((n, v) => n + v, 0);

// Story chapters advance with play. One visitor brings a star on each
// distinct island day, even when children try several seasons.
export function invitation(profile, { season, day, phase, weather }) {
  const id = jobs[season];
  const chapter = (profile.trail?.[id]?.done || 0) % 3;
  const guest = visitors[(day % visitors.length + visitors.length) % visitors.length];
  return { id, day, phase, season, chapter, guest, weather };
}

export function awardStar(profile, day) {
  if (day <= (profile.starTree?.last ?? -1)) return false;
  profile.starTree = { last: day, stars: Math.min(99999, (profile.starTree?.stars || 0) + 1) };
  return true;
}

function puzzle(id, level, rng) {
  if (id === 'buds') {
    const [a, b, c] = rng.shuffle([1, 2, 3, 4]);
    const unit = level === 0 ? [a, b] : level === 1 ? rng.pick([[a, a, b], [a, b, c], [a, b, b]])
      : rng.pick([[a, b, a, c], [a, b, c, b], [a, a, b, c], [a, b, b, c]]);
    return { unit, options: [1, 2, 3, 4] };
  }
  if (id === 'pool') {
    const options = rng.pick([[[1, 2, 3], [1, 2, 4], [1, 3, 4]],
      [[2, 3, 5], [2, 4, 5], [3, 4, 6]], [[4, 7, 9], [5, 8, 11], [6, 9, 13]]][level]);
    // Start from a real combination. The largest jug alone never suffices.
    const goal = options[2] + rng.pick(options.slice(0, 2)) + (level + rng.int(0, 1)) * options[0];
    return { goal, options };
  }
  if (id === 'market') {
    const coins = [[1, 2, 5], [1, 2, 5, 10], [2, 5, 10, 20, 50]][level];
    const purse = rng.shuffle([...coins, rng.pick(coins)]);
    const goal = total(purse.slice(0, level + 2));
    // Older children first have to combine two prices in a short story.
    return { goal, price: level === 2 ? rng.int(2, goal - 2) : null, options: rng.shuffle(purse) };
  }
  const goal = rng.int(...[[5, 10], [11, 20], [21, 50]][level]);
  const first = rng.shuffle(Array.from({ length: Math.floor((goal - 1) / 2) }, (_, i) => i + 1));
  const options = rng.shuffle(first.slice(0, level + 2).flatMap((n) => [n, goal - n]));
  return { goal, options };
}

export function dailyRound(profile, visit, base) {
  const { id, day } = visit;
  return dealRound(profile, id, 0, base, (level, turn) => ({
    id, picks: [], pairs: [], ...puzzle(id, level, new Rng(`${id}/${day}/${turn}/${level}`)),
  }), (b) => b.unit || [b.goal, [...b.options].sort((a, c) => a - c)]);
}

export function amount(b) {
  return total(b.picks.map((i) => b.options[i]));
}

export function completeTask(b) {
  if (b.id === 'mittens') return b.pairs.length === b.options.length;
  if (b.unit) return b.picks.length === 2 && b.picks.every((i, j) => b.options[i] === b.unit[j]);
  return amount(b) === b.goal;
}

// A coin or an unpaired mitten can be taken back. A mismatch leaves the first
// mitten on the line so the child can look for its partner.
export function tryPiece(b, i) {
  if (!Number.isInteger(i) || !b.options[i] || b.pairs.includes(i)) return;
  if (b.id === 'mittens' || b.id === 'market') {
    const at = b.picks.indexOf(i);
    if (at >= 0) {
      b.picks.splice(at, 1);
      return 'move';
    }
    if (b.id === 'mittens' && b.picks.length) {
      if (amount(b) + b.options[i] !== b.goal) return 'miss';
      b.pairs.push(b.picks.pop(), i);
      return 'pair';
    }
  }
  if (b.unit && b.picks.length === 2) return;
  if (b.id === 'pool' && amount(b) >= b.goal) return;
  b.picks.push(i);
  return 'move';
}

// Give one useful move, including a way out of a dead end. The purse
// has at most six coins. Water can reuse a jug, always reducing the gap.
function fill(options, remaining, chosen, once, start = 0) {
  if (!remaining) return 'check';
  for (let i = start; i < options.length; i++) {
    if (chosen.includes(i) || options[i] > remaining) continue;
    if (fill(options, remaining - options[i], chosen, once, i + Number(once)) !== undefined) return i;
  }
}

export function nextPiece(b) {
  if (completeTask(b)) return 'check';
  const { picks, options, unit } = b;
  if (unit) {
    if (picks.some((i, j) => options[i] !== unit[j])) return 'undo';
    return options.indexOf(unit[picks.length]);
  }
  if (b.id === 'mittens') {
    return options.findIndex((n, i) => !b.pairs.includes(i) && (!picks.length || n + amount(b) === b.goal));
  }
  const once = b.id === 'market';
  return fill(options, b.goal - amount(b), once ? picks : [], once) ?? (once ? picks.at(-1) : 'undo');
}
