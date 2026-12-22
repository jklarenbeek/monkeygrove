import { buildChoices } from '../choices.js';
import { reasoning } from '../field-art.js';

// Every field trip also works as a stone question. The drawing is an extra
// representation of the same quantities, never necessary to interpret a prompt.
function field(skill) {
  return (target, rng) => {
    const tier = target < 650 ? 0 : target < 850 ? 1 : 2;
    const max = [5, 8, 12][tier];
    let a = rng.int(2, max), b = rng.int(2, max);
    const c = rng.int(2, 4 + tier), flip = rng.chance(0.5);
    let equation, answer, wrong, high, low, values, question = skill;
    if (skill === 'estimate') {
      a = rng.int(1, [5, 10, 30][tier]) * 10 + rng.int(1, 9);
      b = rng.int(1, [5, 10, 30][tier]) * 10 + rng.int(1, 9);
      answer = 10 * (Math.round(a / 10) + Math.round(b / 10));
      equation = `${a} + ${b} ≈ ?`;
      wrong = a + b;
    } else if (skill === 'frac_terms') {
      b = rng.int(3, max + 1);
      a = rng.int(1, b - 1);
      question = flip ? 'numerator' : 'denominator';
      equation = `${a}/${b} → ?`;
      answer = flip ? a : b;
      wrong = flip ? b : a;
    } else if (skill === 'coordinates') {
      if (a === b) b--;
      const x = rng.int(0, tier * 2), y = rng.int(0, tier * 2);
      equation = `(${x}, ${y}) →${a} ↑${b} (${flip ? '?' : x + a}, ${flip ? y + b : '?'})`;
      answer = flip ? x + a : y + b;
      wrong = flip ? x + b : y + a;
      values = [x, y];
    } else if (skill === 'chart' || skill === 'average') {
      const mean = max + rng.int(1, max);
      values = rng.shuffle([mean - a, mean + b, mean + a - b]);
      high = 'ABC'[values.indexOf(Math.max(...values))];
      low = 'ABC'[values.indexOf(Math.min(...values))];
      answer = skill === 'average' ? mean : Math.max(...values) - Math.min(...values);
      wrong = Math.max(...values);
      equation = values.map((n, i) => 'ABC'[i] + '=' + n).join(' ') + ' → ?';
    } else {
      const box = skill === 'volume', edge = skill === 'perimeter';
      answer = box ? a * b * c : edge ? 2 * (a + b) : a * b;
      wrong = edge ? a + b : box ? a * b : 2 * (a + b);
      equation = edge ? `${a} + ${b} + ${a} + ${b} = ? cm`
        : `${a} cm × ${b} cm${box ? ' × ' + c + ' cm' : ''} → ? cm${box ? '³' : '²'}`;
    }
    const distractors = [wrong];
    if (skill === 'estimate') distractors.push(...[-10, 10, -20, 20, 30].map(n => n + answer));
    const meta = { a, b, c, flip, values };
    const work = reasoning({ skillId: skill, answer, meta });
    const solution = skill === 'frac_terms' ? work : `${work} = ${answer}`;
    return {
      kind: 'fetch', equation, answer,
      prompt: { key: 'q.' + question, vars: { high, low } },
      choices: buildChoices(rng, answer, distractors.map(value => ({ value, tag: 'near_miss' }))),
      model: { kind: 'field', params: { skillId: skill, meta, work } },
      explain: { key: 'ex.field', vars: { work: solution } },
      difficulty: 550 + tier * 200,
      meta,
    };
  };
}

export const FIELD = Object.fromEntries(
  'estimate frac_terms coordinates perimeter area volume chart average'.split(' ').map(id => [id, field(id)]),
);
