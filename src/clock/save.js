// Every save loads this reader. The stories and their graph load with the map.
export const total = 64;
export const timesPerDay = 24 * 12;
const whole = n => Number.isInteger(n) && n >= 0;
const unique = (list, limit) => Array.isArray(list)
  ? [...new Set(list)].filter(n => whole(n) && n < limit).sort((a, b) => a - b) : [];

// Older explorers keep their lit hours and wheel stars. Times are five-minute
// positions on a 24-hour clock, with no dates, timers or daily reset.
export function readClock(raw) {
  const ok = raw?.v === 1;
  return {
    v: 1,
    seen: ok && whole(raw.seen) ? raw.seen & 8191 : 0,
    stars: unique(ok && raw.stars, total),
    times: unique(ok && raw.times, timesPerDay),
  };
}
