import { gardenPrize } from '../atlas/grove.js';
import { readClock, timesPerDay, total } from './save.js';

// One receipt per new discovery. A repeat is still a solved puzzle.
// No visible progress, payout or new target until the write succeeds.
export function saveDiscovery(profile, kind, value, persist) {
  const limit = kind === 'times' ? timesPerDay : kind === 'stars' ? total : 0;
  if (!Number.isInteger(value) || value < 0 || value >= limit) return null;
  const clock = readClock(profile.clock);
  if (clock[kind].includes(value)) return { clock, prize: null };
  clock[kind].push(value);
  clock[kind].sort((a, b) => a - b);
  const draft = { clock, bananas: profile.bananas, groveLand: profile.groveLand };
  const prize = gardenPrize(draft, 2);
  const before = { ...profile };
  Object.assign(profile, draft);
  if (persist()) return { clock, prize };
  for (const key of Object.keys(draft)) {
    if (Object.hasOwn(before, key)) profile[key] = before[key];
    else delete profile[key];
  }
  return null;
}
