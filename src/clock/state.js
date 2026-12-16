// The island clock stands still. Every one of the twelve stories lights an hour, and the story graph
// (scripts/clock.dag.json) decides which wheels below the clock turn along.
import { story } from '../chorus/book.js';
import { quarters, wheels } from '../grove/vendor/clock.js';
import { readClock, total } from './save.js';

export { quarters, readClock, total };
// `bits` has one bit for every hour that shines, from one o'clock up. `turning` counts the wheels that
// a child can use below: three to begin with, and one more for every quarter that is complete.
export function clock(profile) {
  const { sea, gifts, album } = story(profile);
  const told = [...sea.islands.map(i => !!i.last), ...gifts.map(Boolean), !!album.tune];
  const bits = told.reduce((n, on, i) => on ? n | (1 << i) : n, 0);
  const row = wheels[quarters.reduce((n, list, q) => list.every(i => told[i]) ? n | (1 << q) : n, 0)];
  const ring = [0, 1, 2, 3].map(q => !!(row & (1 << q)));
  const struck = !!(row & 64);
  return {
    told, bits: bits | (struck ? 4096 : 0), lit: told.filter(Boolean).length, struck,
    ring, sun: !!(row & 16), moon: !!(row & 32),
    turning: Math.min(6, 3 + ring.filter(Boolean).length),
    ...readClock(profile.clock),
  };
}
