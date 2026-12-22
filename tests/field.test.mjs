import { test } from 'vitest';
import assert from 'node:assert/strict';
import { writtenPrompt } from '../src/screens/written-prompt.js';
import { mathText, t } from '../src/i18n.js';
import { settings } from '../src/state.js';
import { languages } from '../src/locales.js';
import { Rng } from '../src/rng.js';
import { createMathState, nextProblem } from '../src/mathengine.js';
import { FIELD } from '../src/math/generators/field.js';
import { steps, trips } from '../src/voyage/walk.js';
import { drawing } from '../src/voyage/field.js';
import { listPacks } from '../src/curriculum/index.js';

test('field questions are unambiguous in every course, scaffold and drawing', () => {
  const rng = new Rng('field');
  const math = createMathState();
  for (const skill of Object.keys(FIELD)) {
    for (const pack of listPacks()) assert(pack.objectives.some(o => o.gameSkills.includes(skill) && o.status === 'playable'));
    for (let i = 0; i < 300; i++) {
      math.skills[skill].r = 450 + 3 * i;
      const q = nextProblem(math, { skill, rng });
      const { a, b, c, flip, values: v } = q.meta;
      const expected = {
        estimate: () => 10 * (Math.floor((a + 5) / 10) + Math.floor((b + 5) / 10)),
        frac_terms: () => flip ? a : b,
        coordinates: () => flip ? a + v[0] : b + v[1],
        average: () => v.reduce((x, y) => x + y) / v.length,
        chart: () => v['ABC'.indexOf(q.prompt.vars.high)] - v['ABC'.indexOf(q.prompt.vars.low)],
        perimeter: () => a + b + a + b, area: () => a * b, volume: () => c * a * b,
      };
      assert.equal(q.answer, expected[skill]());
      assert.equal(new Set(q.choices.map(x => x.value)).size, 6);
      assert.equal(q.choices.filter(x => x.value === q.answer).length, 1);
      assert.doesNotMatch(drawing(q), /undefined|NaN|Infinity/);
    }
  }
});

test('memory walks reconstruct the original problem including internal zeros', () => {
  const rng = new Rng('walk');
  for (const trip of trips) for (let i = 0; i < 500; i++) {
    const { layout, result } = steps(trip, rng);
    const [a, b, c, d] = layout.match(/\d+/g).map(Number);
    assert(result.length >= 3 && result.length <= 10);
    assert(result.every(s => Number.isInteger(s.answer) && s.answer >= 0));
    const expected = { sum: a + b, difference: a - b, product: a * b, quotient: a / b, share: a * d / b + c };
    assert.equal(result.at(-1).answer, expected[trip]);
    if (trip === 'quotient') assert.equal(result.filter(s => s.hint === 'fit').map(s => s.answer).join(''), String(a / b));
  }
});

test('every paper exercise has a local prompt, one reachable answer and local decimal marks', () => {
  const rng = new Rng('written'), math = createMathState();
  const old = settings().lang;
  try {
    for (const lang of Object.keys(languages)) {
      settings().lang = lang;
      const local = lang.startsWith('en') ? '2.5' : '2,5';
      assert.equal(mathText('2,5'), local);
      assert.equal(mathText(2.5), local);
      for (const skill of Object.keys(math.skills)) {
        const q = nextProblem(math, { skill, kind: 'fetch', rng });
        if (q.kind === 'numberline') {
          assert(q.meta.n <= q.model.params.ticks);
          continue;
        }
        assert.equal(q.choices.filter(c => c.value === q.answer).length, 1, skill);
        assert.doesNotMatch(writtenPrompt(q), /^(?:warmup\.)?q\.|\{|undefined|NaN|altaar|altar/i);
        if (FIELD[skill]) assert.notEqual(writtenPrompt(q), t('warmup.q.fetch'));
      }
    }
  } finally { settings().lang = old; }
});

test('geometry shows consistent dimensions, operations and worked explanations', () => {
  for (const skill of ['perimeter', 'area', 'volume']) {
    for (const target of [500, 700, 950]) {
      const rng = new Rng('geometry');
      const original = rng.int.bind(rng), dimensions = [2, 3, 4];
      rng.int = (...bounds) => dimensions.shift() ?? original(...bounds);
      const q = FIELD[skill](target, rng);
      const { a, b, c } = q.meta;
      assert.deepEqual([a, b, c], [2, 3, 4]);
      const expected = skill === 'perimeter' ? 2 * (a + b) : skill === 'area' ? a * b : a * b * c;
      assert.equal(q.answer, expected, target);
      assert.equal(q.model.kind, 'field');
      assert(q.explain.vars.work.endsWith(' = ' + expected));
      if (skill === 'perimeter') assert.equal(q.equation, `${a} + ${b} + ${a} + ${b} = ? cm`);
      else assert(q.equation.endsWith(skill === 'area' ? '? cm²' : '? cm³'));
    }
  }
});
