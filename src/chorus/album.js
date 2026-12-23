import { recordings } from '../music/recordings.js';

// The profile stores a composition, never synthesized audio, free text,
// the graph frontier or derived rewards. Negative lengths are rests.
export function readAlbum(raw) {
  const valid = raw?.v === 1;
  const plays = Array.from({ length: 7 }, (_, i) => {
    const n = valid && raw.plays?.[i];
    return Number.isInteger(n) && n > 0 && n <= 999 ? n : 0;
  });
  const solo = plays.slice(0, 6).map((count, i) => {
    const n = raw?.solo?.[i];
    return Number.isInteger(n) && n > 0 && n <= count ? n : 0;
  });
  const result = { v: 1, plays, solo };
  if (plays[1] && Array.isArray(raw.bar) && raw.bar.length <= 8 && raw.bar.some(n => n > 0)
    && Array.from(raw.bar).every(n => [1, 2, 4, -2].includes(n))
    && raw.bar.reduce((sum, n) => sum + Math.abs(n), 0) === 8) result.bar = [...raw.bar];
  if (plays[6] && plays.every(Boolean) && Array.isArray(raw.tune) && raw.tune.length === 8
    && Array.from(raw.tune).every(n => Number.isInteger(n) && n >= -1 && n <= 4)
    && raw.tune.some(n => n >= 0)) result.tune = [...raw.tune];
  else plays[6] = 0;
  if (result.tune && raw.recordings) result.recordings = recordings(raw.recordings, 6 ** 8);
  return result;
}
