import { hashString } from '../rng.js';

// Use the maths on the board, never the generated id, button order or
// presentation. For + and × treat both factor orders as one exercise.
export function exerciseKey(equation) {
  if (typeof equation !== 'string' || !equation) return null;
  const pair = equation.match(/^(\d+) ([+×]) (\d+) = \?$/);
  if (pair) return hashString(pair[1] < pair[3] ? equation : pair[3] + ' ' + pair[2] + ' ' + pair[1] + ' = ?');
  if (!equation.includes(' · ')) return hashString(equation.endsWith(' = ?') ? equation.slice(0, -4) : equation);
  return hashString(equation.replace(/ = \?$/, '').split(' · ').sort().join(' · '));
}

// Earlier saves include the printed chamber prompt in the observation.
// Keep that evidence without guessing an item from just an answer.
const keyOf = (item) => item.exercise ?? exerciseKey(item.observation?.prompt);

export function readyForStretch(log, skill) {
  const wins = new Set();
  for (let i = log.length - 1; i >= Math.max(0, log.length - 10); i--) {
    const item = log[i];
    if (item.skill !== skill) continue;
    if (!item.ok || item.hint) break;
    const key = keyOf(item);
    if (Number.isInteger(key)) wins.add(key);
    if (wins.size >= 3) return true;
  }
  return false;
}

export function freshProblem(log, initial, draw) {
  const recent = [];
  for (let i = log.length - 1; i >= 0 && recent.length < 5; i--) {
    const item = log[i];
    if (!item.ok) continue;
    const key = keyOf(item);
    if (Number.isInteger(key)) recent.push(key);
  }
  if (!recent.length) return initial;
  let best = initial, age = -1;
  for (let i = 0; i < 12; i++) {
    const candidate = i ? draw() : initial;
    const index = recent.indexOf(exerciseKey(candidate.equation));
    if (index === -1) return candidate;
    if (index > age) { age = index; best = candidate; }
  }
  return best;
}
