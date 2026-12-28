import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createMathState } from '../src/mathengine.js';
import { SKILLS } from '../src/math/config.js';
import { nextProblem, skillSupportsKind } from '../src/math/selection.js';
import { ensureHostable } from '../src/chamber/board.js';
import { sketch } from '../src/math/sketch.js';
import { cue } from '../src/math/field-art.js';
import { hintArt } from '../src/math/hint-art.js';
import { Rng } from '../src/rng.js';
import { listPacks } from '../src/curriculum/index.js';
import { createCurriculumState, setCurriculumGroep, eligibleSkillIds } from '../src/curriculum/placement.js';

// Easy and hard sums of every skill that asks for an answer stone, and the forms that only some schools use.
function* sums() {
  for (const skill of Object.keys(SKILLS)) if (skillSupportsKind(skill, 'fetch')) {
    for (let i = 0; i < 120; i++) {
      const math = createMathState(3), opts = { skill, kind: 'fetch', rng: new Rng(skill + i), now: 1e12 };
      Object.assign(math.skills[skill], { r: 300 + i * 10, n: 20 });
      yield ensureHostable(nextProblem(math, opts), math, opts);
    }
  }
  for (const pack of listPacks()) for (const { order } of pack.stages) {
    const curriculum = { ...setCurriculumGroep(createCurriculumState({ packId: pack.id }), order), strictness: 'strict' };
    for (const skill of eligibleSkillIds(curriculum)) if (skillSupportsKind(skill, 'fetch')) for (let i = 0; i < 12; i++) {
      const math = createMathState(3), opts = { skill, kind: 'fetch', curriculum, rng: new Rng(pack.id + order + skill + i), now: 1e12 };
      yield ensureHostable(nextProblem(math, opts), math, opts);
    }
  }
}

test('whoever asks for a hint gets something to look at, in every skill', () => {
  for (const p of sums()) {
    assert.match(hintArt(p), /<(svg|div class="mp-(grid|pv))/, p.skillId);
    if (!sketch(p) && p.model.kind === 'array') assert.ok(p.model.params.cols <= 12, `${p.equation}: squares wider than a phone`);
  }
});

test('the drawings stay inside their frame, and no number stands on another', () => {
  const drawn = new Set();
  for (const p of sums()) {
    const art = sketch(p);
    if (!art) continue;
    drawn.add(p.skillId);
    assert.doesNotMatch(art, /NaN|undefined|null|Infinity/, p.equation);
    const high = Number(/viewBox="0 0 280 ([\d.]+)"/.exec(art)[1]);
    const words = [...art.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)" fill="[^"]+" text-anchor="(\w+)" font-size="([\d.]+)"[^>]*>([^<]*)</g)].map(([, x, y, at, size, what]) => {
      const wide = [...what].reduce((n, c) => n + (c === '%' ? .95 : /[.,-]/.test(c) ? .32 : .6), 0) * size, left = at === 'end' ? x - wide : x - wide / 2;
      return { what, y: +y, size: +size, left, right: left + wide };
    });
    assert.equal(words.length, art.split('<text').length - 1);
    for (const w of words) {
      assert.ok(w.left >= -2 && w.right <= 282 && w.y - w.size * .8 >= -1 && w.y <= high, `${p.equation}: ${w.what} runs out`);
      assert.ok(w.size >= 10, `${p.equation}: ${w.what} is too small to read`);
      for (const o of words) if (o !== w && Math.abs(o.y - w.y) < Math.min(o.size, w.size) * .7) {
        assert.ok(w.right <= o.left + 1 || o.right <= w.left + 1, `${p.equation}: ${w.what} on ${o.what}`);
      }
    }
    // To compare, all numbers must be there. Everywhere else the answer stays open.
    if (!/compare|order/.test(p.skillId)) {
      assert.ok(words.some((w) => w.what === '?') || /scale|frac_decimal|frac_addsub|mult_2digit/.test(p.skillId), p.skillId);
      if (!/scale|percent|dec_addsub|dec_muldiv|missing_factor/.test(p.skillId)) assert.ok(!words.some((w) => w.what === String(p.answer)) || [0.5, 50].includes(p.answer), `${p.equation} gives ${p.answer} away`);
    }
  }
  assert.equal(drawn.size, 21);
});

test('coconuts are dealt in rounds: as many as there are, and the rest in a round that is not full', () => {
  const colours = (p) => { const n = {}; for (const [, c] of sketch(p).matchAll(/<circle[^>]*fill="([^"]+)"/g)) n[c] = (n[c] || 0) + 1; return n; };
  for (const p of sums()) if (p.model?.kind === 'baskets') {
    const { total, baskets, quotient, remainder } = p.model.params, n = colours(p);
    assert.equal(Object.values(n).reduce((a, b) => a + b), total, p.equation);
    assert.equal(sketch(p).split('<path fill=').length - 1, baskets);
    if (p.skillId === 'frac_of_n') assert.equal(n['#8d5a35'], p.answer, p.equation);
    else assert.deepEqual([n['#8d5a35'], n['#e0669c'] || 0], [quotient * baskets, remainder], p.equation);
  }
});

test('a hint about fractions shows the bars and never the answer itself', () => {
  for (const p of sums()) if (/^frac_(addsub|equiv|compare)$/.test(p.skillId)) {
    const art = sketch(p), names = [...art.matchAll(/font-size="13"[^>]*>(\d+)</g)].map(([, n]) => n);
    const shown = names.filter((_, i) => i % 2 === 0).map((n, i) => n + '/' + names[i * 2 + 1]);
    const asked = p.equation.match(/\d+\/\d+/g);
    assert.ok(shown.every((f) => asked.includes(f)), `${p.equation}: ${shown}`);
  }
});

test('of a percentage the drawing asks for what the sum asks for, the part or the whole', () => {
  let whole = 0;
  for (const p of sums()) if (/^percent/.test(p.skillId)) {
    const below = [...sketch(p).matchAll(/<text x="([\d.]+)" y="92"[^>]*>([^<]*)</g)].map(([, x, what]) => [+x, what]).sort((a, b) => a[0] - b[0]);
    const { pct, base, part } = p.meta, given = below.map(([, what]) => what).filter((what) => what !== '0');
    if (part) whole++;
    assert.deepEqual(given, part ? [String(part), '?'] : pct > 100 ? [String(base), '?'] : ['?', String(base)], p.equation);
  }
  assert.ok(whole > 10, 'some schools ask for the whole');
});

test('a field trip shows the way in its hint and keeps the answer for afterwards', () => {
  for (const p of sums()) if (p.model?.kind === 'field') {
    const line = cue(p);
    if (p.skillId === 'frac_terms') assert.equal(line, p.equation.replace(' → ?', p.prompt.key === 'q.numerator' ? ' ▲' : ' ▼'));
    else assert.match(line, / [+×−÷] /, p.equation);
  }
});
