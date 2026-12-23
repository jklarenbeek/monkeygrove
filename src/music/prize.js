import { gardenPrize } from '../atlas/grove.js';
import { keep, readClub } from '../houses/ledger.js';
import { original } from './recordings.js';

// The caller stages a replacement album or beach record and restores it
// on failure. Never play a success cue before the single durable write.
export function saveMusic(profile, earn, persist) {
  const before = { bananas: profile.bananas, groveLand: profile.groveLand };
  const prize = earn ? gardenPrize(profile, 1) : null;
  try {
    if (persist()) return { prize };
  } catch { /* Treat unavailable storage like a rejected write. */ }
  for (const [key, value] of Object.entries(before)) {
    if (value === undefined) delete profile[key];
    else profile[key] = value;
  }
  return null;
}

export function saveBeat(profile, beat, composed, persist) {
  const before = profile.beach;
  const club = readClub(profile);
  if (beat.length !== 4 || !Array.from(beat).every(n => Number.isInteger(n) && n >= 0 && n < 256)) return null;
  if (!beat.some(Boolean) || beat.join() === club.beat?.join()) return null;
  const fresh = original(club, club.beat, beat, 256);
  keep(profile, { ...club, beat: [...beat] });
  const result = saveMusic(profile, fresh && composed, persist);
  if (!result) {
    if (before === undefined) delete profile.beach;
    else profile.beach = before;
  }
  return result;
}
