import { gardenPrize } from '../atlas/grove.js';
import { dealRound, finishRound } from '../math/trail.js';
import { activities, complete, readPost, stopIndex } from './atlas.js';
import { awardStar, jobs } from './daily.js';
import { signals } from './moon.js';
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

export function resultMode(kind) {
  if (activities.includes(kind)) return 'won';
  if (kind === 'flight') return 'delivered';
  if (signals.includes(kind)) return 'discovery';
  if (Object.values(jobs).includes(kind)) return 'gift';
  if (kind === 'counter' || kind === 'groceries' || kind === 'weigh') return 'receipt';
}

// Keep the solved attempt available until progress, wallet and garden all save.
export function saveVillageWin(profile, post, town, kind, attempt, persist, visit) {
  const mode = resultMode(kind);
  if (!mode || attempt?.id !== (mode === 'won' ? town + kind : kind) || attempt.finished) return null;
  if (mode === 'gift' && (visit?.id !== kind || !Number.isSafeInteger(visit.day))) return null;
  const draft = { post: readPost(post), trail: { ...profile.trail },
    bananas: profile.bananas, groveLand: profile.groveLand };
  // The carrots that Rin weighs come off the shelf that the farm filled.
  if (kind === 'weigh' && profile.farm?.shelf > 0) draft.farm = { ...profile.farm, shelf: profile.farm.shelf - 1 };
  const change = finishRound(draft, { ...attempt });
  if (change === undefined) return null;
  const first = mode === 'won' && complete(draft.post, town, kind);
  if (mode === 'delivered') draft.post.flights = draft.post.flights % 999 + 1;
  // A retry across 05:00 belongs to the original invitation. Another job
  // on the same island day still pays for the work, without a second star.
  if (mode === 'gift') draft.starTree = profile.starTree;
  const newStar = mode === 'gift' && awardStar(draft, visit.day);
  const prize = gardenPrize(draft, 2, mode !== 'gift' || newStar);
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
  return { change, first, prize, newStar };
}
