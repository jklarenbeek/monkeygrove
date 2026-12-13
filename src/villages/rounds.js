import { dealRound } from '../math/trail.js';
import { stopIndex } from './atlas.js';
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
