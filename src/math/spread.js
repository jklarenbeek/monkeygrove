// The buttons of a village sum or of the beats (chorus/games.js): two wrong answers beside the right one,
// which is as often the smallest, the middle and the largest number. One wrong answer is always a single
// step away: that is the usual slip, and Mimi has a hint for it (villages/guide.js). The gaps say nothing.
const SHAPES = [[[0, 1, 3]], [[-1, 0, 2], [-2, 0, 1]], [[-3, -1, 0]]];

// `slip` is -1 or 1 when a known mistake lies there and has to stay. Nothing goes below `least` or over `most`.
export function spread(rng, answer, { step = 1, least = 0, most = Infinity, slip = 0 } = {}) {
  const fits = SHAPES.map(place => place.filter(shape => shape.includes(slip)
    && shape.every(n => answer + n * step >= least && answer + n * step <= most))).filter(place => place.length);
  return rng.shuffle(rng.pick(rng.pick(fits)).map(n => answer + n * step));
}
