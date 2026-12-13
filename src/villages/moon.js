import { Rng } from '../rng.js';
import { dealRound } from '../math/trail.js';

export const signals = ['tide', 'beam', 'pilot'];
export function journey(trail) {
  const wins = signals.map((id) => trail?.[id]?.done || 0);
  const trips = Math.min(...wins);
  return { trips, next: signals[wins.indexOf(trips)], found: wins.map((n) => n > trips) };
}

export function timeText(time) {
  return (Math.floor(time / 60) % 12 || 12) + ':' + String(time % 60).padStart(2, '0');
}

function signal(id, level, round) {
  const r = new Rng([id, level, round].join('/'));
  if (id === 'tide') {
    const step = [30, 15, 5][level];
    const start = r.int(0, 720 / step - 1) * step;
    const wait = r.int(1, [5, 6, 19][level]) * step;
    return { id, level, start, wait, step, now: start, goal: (start + wait) % 720 };
  }
  if (id === 'beam') {
    const [n, d, size] = r.pick([
      [[1, 2, 4], [1, 2, 6], [1, 2, 8]],
      [[1, 4, 8], [3, 4, 8], [1, 3, 6], [2, 3, 6], [1, 2, 8]],
      [[2, 3, 9], [1, 3, 9], [3, 4, 8], [3, 8, 8], [5, 8, 8], [5, 6, 6]],
    ][level]);
    return { id, n, d, size, goal: n * size / d, lamps: Array(size).fill(false) };
  }
  const size = level + 3;
  const x = r.int(1, size), y = r.int(1, size);
  // A fixed origin makes the written route meaningful after a detour.
  const dx = (x + r.int(0, size - 2)) % size + 1;
  const dy = (y + r.int(0, size - 2)) % size + 1;
  return { id, level, size, x, y, startX: x, startY: y, dx, dy };
}

export function mission(profile, id, base) {
  return dealRound(profile, id, 0, base, (level, round) => signal(id, level, round),
    (b) => id === 'tide' ? b.level ? [b.start, b.wait] : b.goal
      : id === 'beam' ? [b.size, b.goal] : [b.size, b.dx, b.dy]);
}

export const lit = (b) => b.lamps.filter(Boolean).length;
export function ready(b) {
  if (b.id === 'tide') return b.goal === b.now;
  if (b.id === 'beam') return b.goal === lit(b);
  return b.x === b.dx && b.y === b.dy;
}

const directions = [[-1, 0], [0, 1], [0, -1], [1, 0]];
export function canMove(b, i) {
  if (!Number.isInteger(i) || i < 0) return false;
  if (b.id === 'beam') return i < b.size;
  if (i > 3) return false;
  if (b.id === 'tide') return true;
  const [x, y] = directions[i];
  return b.x + x >= 1 && b.x + x <= b.size && b.y + y >= 1 && b.y + y <= b.size;
}

export function adjust(b, i) {
  if (!canMove(b, i)) return false;
  if (b.id === 'tide') b.now = (b.now + [60, -60, b.step, -b.step][i] + 720) % 720;
  else if (b.id === 'beam') b.lamps[i] = !b.lamps[i];
  else {
    b.x += directions[i][0];
    b.y += directions[i][1];
  }
  return true;
}

// Suggest a single action. Never move or submit on the child's behalf.
export function nudge(b) {
  if (ready(b)) return 'send';
  if (b.id === 'beam') return b.lamps.indexOf(lit(b) > b.goal);
  if (b.id === 'pilot') return b.dx !== b.x ? b.dx > b.x ? 3 : 0 : b.dy > b.y ? 1 : 2;
  const delta = (b.goal - b.now + 1080) % 720 - 360;
  return (Math.abs(delta) >= 60 ? 0 : 2) + (delta < 0 ? 1 : 0);
}
