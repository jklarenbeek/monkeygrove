import { spread } from '../math/spread.js';
import { Rng } from '../rng.js';
import { letter, step, operators } from './letters.js';
import { meaning } from './reading.js';
import { riddle } from './riddles.js';

function choices(rng, answer, candidates) {
  const unique = [...new Set(candidates)].filter((value) => value !== answer);
  return rng.shuffle([answer, ...unique.slice(0, 2)]);
}

function plans(rng, item, level) {
  const { a, b, op, answer } = item;
  const pool = (level && (op === '×' || op === '÷') ? ['+', '−', '×', '÷'] : ['+', '−']).map((sign) => step(a, sign, b));
  // A second plausible reading uses the same quantity twice. Avoid a
  // giant product distractor in a small compare-or-combine problem.
  pool.push(step(b, '+', b), step(a, '+', a), step(a, op, b + 1), step(a + 1, op, b));
  return choices(rng, item.expression, pool.filter((s) => s.answer !== answer
    && Number.isInteger(s.answer) && s.answer >= 0 && s.answer < 1000).map((s) => s.expression));
}

// A riddle can name its two wrong answers, or say how far apart they lie.
const numbers = (rng, n, wrong) => Array.isArray(wrong) ? choices(rng, n, wrong)
  : spread(rng, n, { step: n >= 100 ? 10 : 1, ...wrong });

export function quiz(kind, town, level, round) {
  // Two letters in Bloom Vale use identical numbers. The position of
  // “more” changes the relationship, so the two stories need different sums.
  const twin = kind === 'letter' && town === 'bloom' && level === 1 && round % 3 === 1;
  const rng = new Rng([kind, town, level, twin ? round - 1 : round].join('/'));
  if (kind === 'riddle') {
    const { id, vars, hint, answer, wrong } = riddle(town, level, round, rng);
    return { id, vars, index: 0, stages: [{ hint, answer, options: numbers(rng, answer, wrong) }] };
  }
  const { id, vars, steps } = letter(town, level, round, rng);
  const stages = steps.flatMap((item) => [
    { plan: true, hint: item.hint, answer: item.expression, options: plans(rng, item, level) },
    { expression: item.expression, hint: operators[item.op].tip, answer: item.answer, options: numbers(rng, item.answer) },
  ]);
  return { id, vars, index: 0, steps, stages: [meaning(id, rng), ...stages] };
}

// Move on only after first choosing a model and then solving it. The question
// and intermediate result stay visible through mistakes and requests for help.
export function choose(q, i) {
  const stage = q.stages[q.index];
  if (!stage || !Number.isInteger(i) || stage.options[i] !== stage.answer) return false;
  q.index++;
  return true;
}

// A bar model keeps the unknown blank. The short plans never use more
// than eight equal groups, so each segment remains legible on a phone.
export function barModel({ a, op, b }) {
  switch (op) {
    case '+': return { total: '?', parts: [a, b], sizes: [a, b] };
    case '−': return { total: a, parts: [b, '?'], sizes: [b, a - b] };
    case '×': return { total: '?', parts: Array(a).fill(b), sizes: Array(a).fill(1) };
    case '÷': return { total: a, parts: Array(b).fill('?'), sizes: Array(b).fill(1) };
  }
}
