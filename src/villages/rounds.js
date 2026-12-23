import { gardenPrize } from '../atlas/grove.js';
import { dealRound, finishRound } from '../math/trail.js';
import { activities, complete, readPost, stopIndex } from './atlas.js';
import { games } from './boards.js';
import { route } from './airmail.js';
import { quiz } from './quiz.js';

function puzzleKey(b) {
  if (b.type === 'scales') return [b.goal, [...b.weights].sort((a, c) => a - c)];
  if (b.type === 'river') return [b.pads, b.start, b.target, b.steps];
  if (b.type === 'mirror') return b.left;
  return [b.id, b.vars];
}

export function villageRound(profile, post, town, kind, pair = null) {
  if (kind === 'flight') return dealRound(profile, 'flight', post.flights, post.level, route,
    (flight) => flight.legs.map((leg) => [leg.id, leg.vars, leg.answer]));
  const id = town + kind;
  const count = post.plays[stopIndex(town, kind)];
  const generate = kind === 'game' ? games[town] : (level, round) => quiz(kind, town, level, round);
  // Asking for the paired story is intentional. Keep the two numbers even
  // if the first letter just earned a higher difficulty.
  if (pair) {
    const next = dealRound({}, id, pair.round + 1, pair.level, generate, puzzleKey);
    next.attempt.level = profile.trail[id].level;
    next.attempt.keepLevel = pair.level !== next.attempt.level;
    return next;
  }
  return dealRound(profile, id, count, post.level, generate, puzzleKey);
}

// Keep the solved attempt available until its stamp, skill and garden all save.
export function saveVillageWin(profile, post, town, kind, attempt, persist) {
  if (!activities.includes(kind) || attempt?.id !== town + kind || attempt.finished) return null;
  const draft = { post: readPost(post), trail: { ...profile.trail },
    bananas: profile.bananas, groveLand: profile.groveLand };
  const change = finishRound(draft, { ...attempt });
  if (change === undefined) return null;
  const first = complete(draft.post, town, kind);
  const prize = gardenPrize(draft, 2);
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
  return { change, first, prize };
}
