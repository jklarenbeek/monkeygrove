// @vitest-environment happy-dom
// What stands on the board of a lesson after the right answer, read as text in every language, is a true sum.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { Rng } from '../src/rng.js';
import { GEN } from '../src/math/generators/index.js';
import { formatEquation } from '../src/hud.js';
import { settings } from '../src/state.js';

const number = text => { const [n, d = 1] = text.replace(',', '.').split('/').map(Number); return n / d; };
const does = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b };

test('every finished sum is true as it is read', () => {
  const before = settings.lang, page = document.createElement('div'), seen = new Set();
  for (const lang of ['nl', 'en', 'en-US', 'de', 'ru', 'es', 'pt', 'fr']) {
    settings.lang = lang;
    for (const [skill, make] of Object.entries(GEN)) for (let i = 1; i <= 120; i++) {
      const p = make(350 + (i * 37) % 700, new Rng(i * 104729));
      if (!p.equation) continue;
      page.innerHTML = formatEquation(p.equation.replace(/[?⬚]/, String(p.answer)));
      const text = page.textContent.replaceAll('\u00a0', ' '), sum = text.match(/^(-?[\d.,/]+) ([+−×÷]) (-?[\d.,/]+) = (-?[\d.,/]+)$/);
      if (!sum) continue;
      seen.add(skill);
      assert.ok(Math.abs(does[sum[2]](number(sum[1]), number(sum[3])) - number(sum[4])) < 1e-9, `${lang} ${skill}: ${text}`);
    }
  }
  settings.lang = before;
  for (const skill of ['add_100', 'sub_100', 'tables_mix', 'div_facts', 'frac_addsub', 'frac_of_n', 'dec_addsub']) assert.ok(seen.has(skill), skill);
});
