import { yijing_center, yijing_isCosmic, yijing_isKarmic, yijing_toWen } from '../yijing/yijing.js';

// The sea holds sixty-four islands: four main ones, three seats around each of them, and four islands
// of your own around every seat. The number of an island is its six lines, and its middle is the
// island it belongs to. None of this is ever named to a child.
const all = Array.from({ length: 64 }, (_, i) => i);
const byOrder = (a, b) => yijing_toWen(a) - yijing_toWen(b);
export const mains = all.filter(yijing_isCosmic).sort(byOrder);
const ring = (middle, kind) => all.filter(i => kind(i) && yijing_center(i) === middle).sort(byOrder);
const outer = i => !yijing_isCosmic(i) && !yijing_isKarmic(i);
// Neighbouring seats lie at different main islands, so two children on one device see more of the sea.
const around = mains.map(m => ring(m, yijing_isKarmic));
export const seats = [0, 1, 2].flatMap(n => around.map(list => list[n]));
export const mainOf = seat => yijing_center(seat);
export const ownOf = seat => ring(seat, outer);

// Six lines, two at a time: the coast, the height and the green of an island. All sixty-four differ.
// This is only how an island looks. It never decides which land a child has, so a build fits any seat.
export const coasts = ['round', 'bay', 'cape', 'rocks'];
export const heights = ['flat', 'dunes', 'hills', 'peak'];
export const greens = ['palms', 'meadow', 'orchard', 'forest'];
export const character = i => ({ coast: coasts[i & 3], height: heights[i >> 2 & 3], green: greens[i >> 4 & 3] });

// Explorers on one device keep the seat they have. A newcomer, or the second one on the same seat,
// takes the first free one. The seats left over are for the animals of the story.
export function seating(profiles) {
  const taken = new Map();
  for (const p of profiles) {
    const seat = p.sea?.seat;
    if (seats.includes(seat) && ![...taken.values()].includes(seat)) taken.set(p, seat);
  }
  for (const p of profiles) {
    if (taken.has(p)) continue;
    const free = seats.find(seat => ![...taken.values()].includes(seat));
    if (free !== undefined) taken.set(p, free);
  }
  return taken;
}
