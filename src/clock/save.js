// Read with every save, so this file stays small: the stories and their graph load with the map.
export const total = 64;
const whole = n => Number.isInteger(n) && n >= 0;

// Only two things are saved: which hours the explorer has seen light up and which stars they reached.
export function readClock(raw) {
  const ok = raw?.v === 1;
  return {
    v: 1,
    seen: ok && whole(raw.seen) ? raw.seen & 8191 : 0,
    stars: ok && Array.isArray(raw.stars) ? [...new Set(raw.stars)].filter(n => whole(n) && n < total).sort((a, b) => a - b) : [],
  };
}
