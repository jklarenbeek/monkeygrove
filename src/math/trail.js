// An explorer's small activity ledger. Only completed rounds reach this module.
// Keep the earned stamps, saved designs and calibrated chamber ratings separate.
import { hashString } from '../rng.js';

export const routes = ['sharing', 'lanterns', 'flight',
  'millgame', 'millletter', 'millriddle', 'bloomgame', 'bloomletter', 'bloomriddle',
  'capegame', 'capeletter', 'caperiddle', 'tide', 'beam', 'pilot', 'buds', 'pool', 'market', 'mittens', 'groceries', 'counter', 'weigh'];
const max = 99999;
const valid = (n, limit) => Number.isInteger(n) && n >= 0 && n <= limit;

export function readTrail(value) {
  const clean = {};
  for (const id of routes) {
    const row = value?.[id];
    if (!row) continue;
    const { done, solo, level, run, round, recent } = row;
    if (!valid(done, max) || !done || !valid(solo, done) || !valid(level, 2)
      || ![-1, 0, 1].includes(run) || !valid(round, max - 1)
      || !Array.isArray(recent) || !recent.length || recent.length > 6
      || !Array.from(recent).every((n) => valid(n, 0xffffffff))) continue;
    clean[id] = { done, solo, level, run, round, recent: [...recent] };
  }
  return clean;
}

// Village difficulty is a starting point. A child can always change it again.
// A manual choice retains history and starts a fresh run at the chosen level.
export function setLevel(profile, level) {
  for (const id of routes.slice(2)) {
    const row = profile.trail?.[id];
    if (row) Object.assign(row, { level, run: 0 });
  }
}

export function finishRound(profile, attempt) {
  const { id, round, key, level, helped } = attempt;
  if (!routes.includes(id) || attempt.finished) return;
  attempt.finished = true;
  const trail = profile.trail ??= {};
  const old = trail[id] || { done: 0, solo: 0, run: 0, recent: [] };
  const repeats = old.recent[0] === key;
  let run = old.level === level ? old.run : 0;
  // No penalty for exploring or listening. A correction or explicit hint
  // keeps this win out of the independent streak, even if later hidden.
  run = helped ? Math.min(0, run) - 1 : repeats ? 0 : Math.max(0, run) + 1;
  if (attempt.keepLevel) run = 0;
  const change = Math.trunc(run / 2);
  const next = Math.max(0, Math.min(2, level + change));
  trail[id] = {
    done: Math.min(max, old.done + 1), solo: Math.min(max, old.solo + (helped ? 0 : 1)),
    level: next, run: change ? 0 : run, round,
    recent: [key, ...old.recent.filter((n) => n !== key)].slice(0, 6),
  };
  return next - level;
}

// The same question with shuffled buttons is still the same question.
// Try fresh variants, falling back to the least recent in small pools.
export function dealRound(profile, id, start, base, generate, signature) {
  const row = profile.trail?.[id];
  const level = row?.level ?? base;
  const recent = row?.recent || [];
  const first = row ? (row.round + 1) % max : start;
  let best, age = -2;
  for (let i = 0; i < 32; i++) {
    const round = (first + i) % max;
    const value = generate(level, round);
    const key = hashString(JSON.stringify(signature(value)));
    const index = recent.indexOf(key);
    if (index < 0 || index > age) {
      best = { value, attempt: { id, level, round, key, helped: false } };
      if (index < 0) break;
      age = index;
    }
  }
  return best;
}
