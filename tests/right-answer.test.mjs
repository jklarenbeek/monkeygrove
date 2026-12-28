// A second calculator, which shares nothing with the makers of the sums: is the answer right, and
// is it the only right one among the stones? In every skill, and in every year of every school.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createMathState } from '../src/mathengine.js';
import { SKILLS } from '../src/math/config.js';
import { nextProblem, skillSupportsKind } from '../src/math/selection.js';
import { ensureHostable } from '../src/chamber/board.js';
import { listPacks } from '../src/curriculum/index.js';
import { createCurriculumState, setCurriculumGroep, eligibleSkillIds } from '../src/curriculum/placement.js';
import { Rng } from '../src/rng.js';

// Numbers are exact fractions: [top, bottom], as small as they can be.
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const frac = (n, d = 1) => { const k = (gcd(n, d) || 1) * Math.sign(d); return [n / k, d / k]; };
const same = (p, q) => p[0] === q[0] && p[1] === q[1];
const OPS = { '+': ([a, b], [c, d]) => frac(a * d + c * b, b * d), '−': ([a, b], [c, d]) => frac(a * d - c * b, b * d),
  '×': ([a, b], [c, d]) => frac(a * c, b * d), '÷': ([a, b], [c, d]) => frac(a * d, b * c) };
function read(text) {
  const s = String(text).trim().replace('−', '-').replace(',', '.');
  if (s.endsWith('%')) return OPS['÷'](read(s.slice(0, -1)), [100, 1]);
  const [, whole, top, bottom] = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(s) || [];
  if (bottom) return frac((whole || 0) * bottom + +top, +bottom);
  const [, digits, tail = ''] = /^(-?\d+)(?:\.(\d+))?$/.exec(s) || assert.fail('no number: ' + text);
  return frac(Number(digits + tail), 10 ** tail.length);
}
function calculate(side) {
  const [first, ...rest] = side.split(/ ([+−×÷]) /);
  let total = [0, 1], sign = '+', term = read(first);
  for (let i = 0; i < rest.length; i += 2) {
    if ('×÷'.includes(rest[i])) term = OPS[rest[i]](term, read(rest[i + 1]));
    else { total = OPS[sign](total, term); sign = rest[i]; term = read(rest[i + 1]); }
  }
  return OPS[sign](total, term);
}

// The one number that belongs in the open place. The words of these questions say what is asked.
const tens = (n) => Math.round(n / 10) * 10;
const WORDS = {
  counting: ([a, b]) => b + 1, estimate: ([a, b]) => tens(a) + tens(b), perimeter: ([a, b, c, d]) => a + b + c + d,
  area: ([a, b]) => a * b, volume: ([a, b, c]) => a * b * c, average: ([a, b, c]) => (a + b + c) / 3,
  chart: (n) => Math.max(...n) - Math.min(...n), scale: ([, s, cm]) => s * cm,
  coordinates: ([x, y, right, up], p) => p.equation.includes('(?') ? x + right : y + up,
  frac_terms: ([a, b], p) => p.prompt.key === 'q.numerator' ? a : b,
};
function isRight(p) {
  const { equation: e, skillId } = p, numbers = (e.match(/\d+/g) || []).map(Number);
  if (WORDS[skillId]) return (v) => same(v, frac(WORDS[skillId](numbers, p)));
  if (/compare|order/.test(skillId)) {
    const all = e.split('→')[0].split('·').map(read);
    return (v) => all.some((o) => same(o, v)) && all.every((o) => OPS['−'](v, o)[0] >= 0);
  }
  const [left, right] = e.split(' = ');
  return (v) => {
    const side = (s) => /^[?⬚]$/.test(s) ? v : s === '⬚%' ? OPS['÷'](v, [100, 1]) : /[?⬚]/.test(s) ? v[1] === 1 && calculate(s.replace(/[?⬚]/, v[0])) : calculate(s);
    const [a, b] = [side(left), side(right)];
    return a && b && same(a, b);
  };
}

function check(p) {
  const at = `${p.skillId}: ${p.equation} (${p.answer})`, values = p.choices.map((c) => String(c.value)), right = isRight(p);
  assert.ok(right(read(p.answer)), at + ' is wrong');
  assert.equal(new Set(values).size, values.length, at + ' offers a stone twice');
  assert.deepEqual(values.filter((v) => right(read(v))), [String(p.answer)], at + ' has another right stone');
}

test('every sum has one right stone, in every skill from easy to hard', () => {
  for (const skill of Object.keys(SKILLS)) if (skillSupportsKind(skill, 'fetch')) for (let i = 0; i < 250; i++) {
    const math = createMathState(3), opts = { skill, kind: 'fetch', rng: new Rng(skill + i), now: 1e12 };
    Object.assign(math.skills[skill], { r: 200 + i * 5, n: 20 });
    check(ensureHostable(nextProblem(math, opts), math, opts));
  }
});

for (const pack of listPacks()) test(pack.id + ': every sum of every year has one right stone', () => {
  for (const { order } of pack.stages) {
    const curriculum = { ...setCurriculumGroep(createCurriculumState({ packId: pack.id }), order), strictness: 'strict' };
    for (const skill of eligibleSkillIds(curriculum)) if (skillSupportsKind(skill, 'fetch')) for (let i = 0; i < 25; i++) {
      const math = createMathState(3), opts = { skill, kind: 'fetch', curriculum, rng: new Rng(pack.id + order + skill + i), now: 1e12 };
      Object.assign(math.skills[skill], { r: 250 + i * 40, n: 20 });
      check(ensureHostable(nextProblem(math, opts), math, opts));
    }
  }
});
