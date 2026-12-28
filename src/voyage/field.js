import { writtenPrompt } from '../screens/written-prompt.js';
import { mathText, t } from '../i18n.js';
import { nextProblem, recordResult } from '../mathengine.js';
import { FIELD } from '../math/generators/field.js';
import { card, cards, picture, ask, panel, esc } from './ui.js';
import { stacked } from '../math/stacked.js';
import { trips, walk } from './walk.js';

export const topics = [...Object.keys(FIELD), 'scale'];
import { cue, drawing, reasoning } from '../math/field-art.js';
import { hintArt } from '../math/hint-art.js';
import { ensureHostable } from '../chamber/board.js';
export { drawing, reasoning };

function markLine(root, denominator) {
  const row = root.querySelector('.vz-options');
  row.classList.add('vz-line');
  row.querySelectorAll('button').forEach((el, i) => { el.ariaLabel = i + '/' + denominator; });
}

export function maths(ctx, skill, next, back, lead = '') {
  const { p, rng } = ctx;
  const opts = { rng, now: Date.now(), skill, kind: 'fetch', curriculum: p.curriculum };
  const q = ensureHostable(nextProblem(p.math, opts), p.math, opts);
  const primary = topics.includes(skill);
  const title = t('skill.' + skill);
  const hint = mathText(cue(q));
  const numberline = q.kind === 'numberline';
  const start = Date.now();
  const options = numberline ? Array.from({ length: q.model.params.ticks + 1 }, (_, i) => i) : null;
  const root = ask(ctx, {
    title, body: lead + card(`<h3>${esc(numberline ? ctx.w.line : writtenPrompt(q))}</h3>
      ${primary ? drawing(q) : ''}<strong>${stacked(esc(mathText(q.equation)))}</strong>`), math: true,
    answer: numberline ? q.meta.n : q.answer, narrow: true,
    solution: numberline ? q.equation : mathText(q.answer),
    options: numberline ? options : q.choices.map(c => c.value), format: mathText,
    sorted: numberline, labels: options?.map(n => n % q.meta.d === 0 ? n / q.meta.d : '●'),
    // Its own picture stands above it already. Only a fraction has to stand upright to have a top.
    art: numberline ? '' : skill === 'frac_terms' ? `<strong>${stacked(hint)}</strong>` : primary ? '' : hintArt(q),
    hint: numberline ? '0 → ' + q.meta.n + ' × 1/' + q.meta.d : hint,
    why: primary && skill !== 'frac_terms' ? hint + ' = ' + q.answer : mathText(q.equation.replace(/[?⬚]/u, q.answer)),
    score(help, tries) {
      const math = structuredClone(p.math);
      recordResult(math, q, { correct: tries === 0, usedHint: help, ms: Date.now() - start }, { now: Date.now() });
      return { math };
    },
  }, next, back);
  if (numberline) markLine(root, q.meta.d);
}

function exercise(ctx, skill, back) {
  const { rng, w } = ctx;
  const repeat = () => exercise(ctx, skill, back);
  const finish = () => maths({ ...ctx, complete: true }, skill, repeat, back);
  if (skill === 'estimate') {
    const n = rng.int(2, 8), a = rng.int(1, 8) * 10 + rng.int(1, 4), near = Math.round(a / 10) * 10;
    const correct = rng.chance(.5);
    ask(ctx, { title: w.reality, body: card(`<h3>${n} × ${a} ≈ ${near * n * (correct ? 1 : 10)}</h3>`),
      options: [w.yes, w.no], answer: correct ? w.yes : w.no, hint: a + ' ≈ ' + near,
      why: n + ' × ' + near + ' = ' + n * near }, finish, back);
  } else if (skill === 'frac_terms') {
    const d = rng.int(3, 5), n = rng.int(1, d - 1);
    const options = Array.from({ length: d + 1 }, (_, i) => i);
    const root = ask(ctx, { title: w.line, solution: n + '/' + d, body: card(`<h3>${stacked(n + '/' + d)}</h3>`), math: true, options, sorted: true,
      labels: options.map(i => i === d ? '1' : i ? '●' : '0'), answer: n, hint: '0 → ' + n + ' × 1/' + d,
      why: n + ' × 1/' + d + ' = ' + n + '/' + d }, finish, back);
    markLine(root, d);
  } else finish();
}

const icons = { estimate: '🎯', frac_terms: '🍕', coordinates: '🗺️', perimeter: '🚧', area: '🟩', volume: '🧊',
  chart: '📊', average: '⚖️', scale: '📏', sum: '➕', difference: '➖', product: '✖️', quotient: '➗', share: '🍪' };

export function studio(ctx, back) {
  const { w } = ctx, home = () => studio(ctx, back);
  const actions = {};
  panel(w.math, cards(topics.map(id => {
    actions[id] = () => exercise(ctx, id, home);
    return picture(id, icons[id], t('skill.' + id));
  }).join('')) + card('👣 ' + w.walk + '<p>' + w.stops + '</p>') + cards(trips.map(id => {
    actions[id] = () => walk(ctx, id, home);
    return picture(id, icons[id], w[id], 'at-gold');
  }).join('')), actions, back);
}
