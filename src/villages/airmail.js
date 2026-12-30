import { spread } from '../math/spread.js';
import { Rng } from '../rng.js';

// Five short legs, with the same set of rings after a miss. The player
// decides when to fly. Advancing a leg never depends on reaction speed.
export function route(level, round) {
  const rng = new Rng('post/' + level + '/' + round);
  const max = [10, 20, 100][level];
  const legs = [];
  const leg = (id, hint, vars, answer, numbers) => {
    legs.push({ id, hint, vars, answer, options: rng.shuffle(numbers) });
  };
  const largest = round % 2 === 0;
  const n = rng.int(3, max - 3);
  const first = [n - rng.int(1, 3), n, n + rng.int(1, 3)];
  if (largest) leg('highGate', 'highHint', {}, first[2], first);
  else leg('lowGate', 'lowHint', {}, first[0], first);
  const next = rng.int(2, max - 1);
  const adjacent = [next - 1, next, next + 1];
  if (largest) leg('afterGate', 'afterHint', { n: next }, next + 1, adjacent);
  else leg('beforeGate', 'beforeHint', { n: next }, next - 1, adjacent);
  const pair = rng.int(2, max / 2);
  leg('pairGate', 'pairHelp', { n: pair }, 2 * pair, [pair, pair * 2 - 1, pair * 2]);
  const gap = rng.int(2, max - 2);
  leg('fillGate', 'fillHint', { n: max - gap, goal: max }, gap,
    spread(new Rng('fill/' + level + '/' + round), gap, { most: max })); // its own dice: the last ring stays as it was
  const centre = rng.int(4, max - 4), sign = rng.pick([-1, 1]);
  leg('nearGate', 'nearHint', { n: centre }, centre + sign,
    [centre + sign, centre - 2 * sign, centre + rng.int(3, 4) * sign]);
  return { legs, index: 0, pass: null };
}

export function steer(flight, lane) {
  const target = flight.legs[flight.index];
  if (!target || flight.pass || !Number.isInteger(lane) || target.options[lane] !== target.answer) return false;
  flight.pass = { lane, progress: 0 };
  return true;
}

export function glide(flight, seconds, calm) {
  const pass = flight.pass;
  if (!pass) return false;
  pass.progress = calm ? 1 : Math.min(1, pass.progress + seconds / .74);
  if (pass.progress < 1) return false;
  flight.index++;
  flight.pass = null;
  return true;
}
