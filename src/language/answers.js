import { curricula, NL, BY, RU } from './curricula.js';
import { hint as accents } from './accents.js';
import { hint as dutch } from './nl/rules.js';
import { hint as russian, matches } from './ru/rules.js';
import { hint as german } from './de/rules.js';
import { hint as english } from './en/rules.js';

export function present(item, rng) {
  const q = { ...item };
  if (q.options) q.options = rng.shuffle(q.options);
  if (q.parts) {
    q.parts = rng.shuffle(q.parts);
    if (q.parts.join(' ') === item.answer) q.parts.push(q.parts.shift());
  }
  return q;
}

const normalize = s => String(s ?? '').normalize('NFC').trim().replace(/\s+/gu, ' ').replace(/[’‘]/gu, "'");

const feedback = new Map([['nl', dutch], ['en', english], ['de', german], ['ru', russian],
  ['es', accents], ['pt', accents], ['fr', accents]]);
export function checkAnswer(q, value) {
  const region = curricula.find(c => c.id === (q.course ?? NL.id));
  const hint = feedback.get(region?.lang);
  if (!hint) throw new RangeError('Unknown course');
  const actual = normalize(value), expected = normalize(q.answer);
  if (!actual) return { empty: true, correct: false };
  const fold = region !== BY && q.skillId === 'syntax' && !q.options;
  const correct = region === RU ? matches(q, actual, expected) : expected === actual || (fold && expected.toLowerCase() === actual.toLowerCase());
  return { correct, message: correct ? q.why : hint(q, actual, expected, region) };
}
