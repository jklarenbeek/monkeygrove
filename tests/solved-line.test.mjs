import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createMathState } from '../src/mathengine.js';
import { SKILLS } from '../src/math/config.js';
import { nextProblem, skillSupportsKind } from '../src/math/selection.js';
import { ArrayVerb } from '../src/verbs/ArrayVerb.js';
import { Rng } from '../src/rng.js';

// What stands above the lesson once the answer is right, as chamberflow.js writes it.
const solved = (p, bed) => bed
  ? ArrayVerb.prototype.solvedEquation.call({ ctx: { problem: p }, solved: bed })
  : p.equation.replace(/[?⬚]/, String(p.answer));

// One side of a line as a number: 3/6 is a half, 4 2/5 is 4.4, 25% × 16 is 4.
const side = (text) => {
  const js = text.replace(/ cm$/, '').replace(/,/g, '.')
    .replace(/(\d+) (\d+)\/(\d+)/g, '($1+$2/$3)').replace(/(\d+)\/(\d+)/g, '($1/$2)')
    .replace(/%/g, '/100').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  assert.match(js, /^[\d\s.()+*/-]+$/, `cannot be worked out: ${text}`);
  return Function(`return ${js}`)();
};

test('the sum a child has solved is true, in every skill and every kind of lesson', () => {
  const math = createMathState(3), seen = { fetch: 0, array: 0 }, asked = new Set();
  for (const skill of Object.keys(SKILLS)) for (const kind of ['fetch', 'array']) {
    if (!skillSupportsKind(skill, kind)) continue;
    for (let i = 0; i < 60; i++) {
      const p = nextProblem(math, { skill, kind, rng: new Rng(skill + kind + i), now: 1e12 });
      if (!p.equation.includes(' = ')) continue; // an order, a route or a chart
      const { rows, cols, given } = p.model?.params || {};
      const line = solved(p, p.kind === 'array' && [rows, cols]);
      assert.doesNotMatch(line, /[?⬚]/, `${p.equation} became ${line}`);
      const [left, right] = line.split(' = ').map(side);
      assert.ok(Math.abs(left - right) < 1e-9, `${p.equation} became ${line}`);
      seen[p.kind]++;
      if (p.kind === 'array') asked.add(given);
    }
  }
  assert.ok(seen.fetch > 1000 && seen.array > 150, JSON.stringify(seen));
  assert.deepEqual([...asked].sort(), ['both', 'rows', 'total']);
});

test('a bed the child laid another way round stands in the sum as they laid it', () => {
  const p = { equation: '? × ? = 24', answer: 24, model: { params: { rows: 4, cols: 6, total: 24, given: 'total' } } };
  assert.equal(solved(p, [3, 8]), '3 × 8 = 24');
  // A bed too deep for the island is turned. The sum keeps the order in which it was asked.
  const deep = { equation: '9 × 4 = ?', answer: 36, model: { params: { rows: 4, cols: 9, total: 36, given: 'both' } } };
  assert.equal(solved(deep, [4, 9]), '9 × 4 = 36');
});
