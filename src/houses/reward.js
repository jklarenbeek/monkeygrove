import { gardenPrize } from '../atlas/grove.js';
import { BALANCE } from '../config.js';
import { keep, played, readClub } from './ledger.js';

// One banana per solution. Only the last solution carries the extra three,
// a seed, water, an egg point and a completed game on the house record.
export function saveBeachRound(profile, index, game, attempt, persist) {
  if (attempt.finished) return null;
  const { done, rhythm } = attempt;
  const draft = { bananas: profile.bananas, groveLand: profile.groveLand };
  const prize = gardenPrize(draft, done ? 4 : 1, done);
  let plays;
  if (done || rhythm) draft.beach = profile.beach;
  if (done) {
    plays = played(draft, index);
    const egg = profile.egg || { points: 0, goal: BALANCE.eggGoal };
    draft.egg = { ...egg, points: egg.points + 1 };
  }
  if (rhythm || (done && game != null)) {
    const club = readClub(draft);
    if (rhythm) club.rhythms |= rhythm;
    if (done) club.games[game]++;
    keep(draft, club);
  }

  const before = { ...profile };
  Object.assign(profile, draft);
  if (!persist()) {
    for (const key of Object.keys(draft)) {
      if (Object.hasOwn(before, key)) profile[key] = before[key];
      else delete profile[key];
    }
    return null;
  }
  attempt.finished = true;
  return { prize, plays };
}
