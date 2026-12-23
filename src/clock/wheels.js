// The star wheels: every wheel turns the light half as far as the one before it. With n wheels on or
// off, the light reaches each of 2ⁿ stars in exactly one way. Nobody has to call that binary.
import { timesPerDay, total } from './save.js';

export const step = k => total >> (k + 1); // Wheel 0 makes half a turn, wheel 5 one star of the 64.
export const where = on => on.reduce((n, v, k) => v ? n + step(k) : n, 0);
export const way = star => [0, 1, 2, 3, 4, 5].map(k => !!(star & step(k)));
export const within = turning => Array.from({ length: 2 ** turning }, (_, i) => i * (total >> turning));

// A star that is still dark comes first. Never the one that the light already touches.
export function next(stars, turning, here, random = Math.random) {
  const reach = within(turning).filter(n => n !== here), dark = reach.filter(n => !stars.includes(n));
  const pool = dark.length ? dark : reach;
  return pool[Math.floor(random() * pool.length)];
}

// The biggest wheel that is still wrong.
export const advice = (on, star) => way(star).findIndex((v, k) => v !== !!on[k]);

const shorten = n => {
  let below = total;
  while (n && n % 2 === 0) { n /= 2; below /= 2; }
  return n ? n + '/' + below : '0';
};
// For example 1/2 + 1/8 = 5/8.
export function sum(on) {
  const parts = on.flatMap((v, k) => v ? ['1/' + 2 ** (k + 1)] : []);
  return parts.length > 1 ? parts.join(' + ') + ' = ' + shorten(where(on)) : parts[0] || '0';
}

// Reading the hands. Round down, so that the drawing and the answer agree.
export function reading(date) {
  return atTime(date.getHours() * 12 + Math.floor(date.getMinutes() / 5));
}

// Further practice is available immediately, even for a time that would
// otherwise only appear at night. No local daylight-saving conversion.
export function nextReading(times, here, random = Math.random) {
  const all = Array.from({ length: timesPerDay }, (_, i) => i).filter(i => i !== here);
  const known = new Set(times), fresh = all.filter(i => !known.has(i));
  const options = fresh.length ? fresh : all;
  return atTime(options[Math.floor(random() * options.length)]);
}

function atTime(slot) {
  const h = Math.floor(slot / 12), m = slot % 12 * 5;
  const write = (a, b) => String(a).padStart(2, '0') + ':' + String(b).padStart(2, '0');
  const swapped = write((Math.floor(m / 5) || 12) + (h >= 12 && m / 5 && m / 5 < 12 ? 12 : 0), h % 12 * 5);
  const answer = write(h, m), wrong = [swapped, write((h + 1) % 24, m), write(h, (m + 30) % 60)].filter((v, i, all) => v !== answer && all.indexOf(v) === i);
  const options = [answer, ...wrong.slice(0, 2)].sort();
  return { h, m, slot, answer, options };
}
