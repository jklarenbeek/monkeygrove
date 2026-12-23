import { investigation } from '../atlas/investigation.js';

// Each response is a choice of explanation. Keep the first attempt even if
// the player leaves immediately after a clue or an incorrect answer.
export const cases = [
  ['equal', 'match', 'alone', 'alone', '⛵ 3 · ⛵ 3'],
  ['dock', 'bear', 'crews', 'bear', '🐻 🔑 · ⛵⛵'],
  ['entry', 'paint', 'open', 'open', '⛵ 🔒 🚤'],
  ['rider', 'mimi', 'tuk', 'mimi', '🎟️ 5 · 🐒 3 · 🐢 6'],
  ['deal', 'pact', 'alone', 'pact', '✉️ · ⛵ 5 · 🚤 5'],
  ['choice', 'four', 'free', 'free', '⛵ 5 · 🚤 ❔'],
];

export const fares = investigation('fares', cases);
export const { start: startFares, answer: answerFare } = fares;
