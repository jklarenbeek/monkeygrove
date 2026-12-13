import { Rng } from '../rng.js';

// Seven pads. Start, size of one space and direction change as the child
// replays. A jump is always an exact number of spaces on this number line.
export function river(level, round) {
  const scale = level === 0 ? 1 : level === 1 ? [1, 2, 1][round % 3] : [5, 10, 4][round % 3];
  const base = level === 0 ? round % 4 : level === 1 ? (round * 3) % 12 : 10 + round % 28;
  const back = level > 0 && round % 2 === 1;
  const start = back ? 6 : 0;
  const distance = [5, 4, 6, 5][Math.floor(round / 2) % 4];
  const target = back ? 6 - distance : distance;
  const steps = level === 0 ? [-1, 1, 2] : level === 1 ? [-1, 2, 3] : [-2, 3, 4];
  return { type: 'river', pads: Array.from({ length: 7 }, (_, i) => base + i * scale),
    steps: steps.map((n) => back ? -n : n), scale, pos: start, target, start };
}

export function scales(level, round) {
  const rng = new Rng('weigh/' + level + '/' + round);
  const a = level === 0 ? 1 : rng.int(2, 4), b = a + rng.int(1, 2);
  const weights = [a, b, b + 1, b + 3].map((n) => level === 2 ? 5 * n : n);
  const goal = weights[0] + weights[2] + (level === 2 || round % 3 === 2 ? weights[1] : 0);
  return { type: 'scales', weights: rng.shuffle(weights), goal, selected: 0 };
}

export function mirror(level, round) {
  const rng = new Rng('stars/' + level + '/' + round);
  const bits = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  const left = bits.slice(0, 2 + level + (round % 2)).reduce((set, i) => set | (1 << i), 0);
  let goal = 0;
  for (let i = 0; i < 9; i++) if (left & (1 << i)) goal |= 1 << opposite(i);
  // A harder sky already contains one star out of place.
  const selected = level === 2 ? 1 << opposite(bits.at(-1)) : 0;
  return { type: 'mirror', left, goal, selected };
}

export const opposite = (i) => i + 2 - 2 * (i % 3);
export const weight = (b) => b.weights.reduce((n, w, i) => n + (b.selected & (1 << i) ? w : 0), 0);

export function solved(b) {
  if (b.type === 'river') return b.pos === b.target;
  if (b.type === 'scales') return weight(b) === b.goal;
  return b.selected === b.goal;
}

export function legal(b, i) {
  if (!Number.isInteger(i) || i < 0 || solved(b)) return false;
  if (b.type === 'river') return i < b.steps.length && b.pads[b.pos + b.steps[i]] !== undefined;
  return i < (b.type === 'mirror' ? 9 : 4);
}

export function move(b, i) {
  if (!legal(b, i)) return false;
  if (b.type === 'river') b.pos += b.steps[i];
  else b.selected ^= 1 << i;
  return true;
}

// The hint is the first step of a shortest route, even after an overshoot
// or when a different subset of the baskets can also balance the beam.
export function suggest(board) {
  if (board.type === 'mirror') {
    for (let i = 0; i < 9; i++) if ((board.goal ^ board.selected) & (1 << i)) return i;
    return null;
  }
  const queue = [{ board, first: null }];
  const seen = new Set();
  for (const { board: b, first } of queue) {
    if (solved(b)) return first;
    const key = b.pos ?? b.selected;
    if (seen.has(key)) continue;
    seen.add(key);
    for (let i = 0; i < 4; i++) {
      const next = { ...b };
      if (move(next, i)) queue.push({ board: next, first: first ?? i });
    }
  }
  return null;
}

export const games = { mill: river, bloom: scales, cape: mirror };
