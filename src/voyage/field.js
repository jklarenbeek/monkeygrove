import { writtenPrompt } from '../screens/written-prompt.js';
import { mathText, t } from '../i18n.js';
import { nextProblem, recordResult } from '../mathengine.js';
import { FIELD } from '../math/generators/field.js';
import { card, ask, commit, button, panel, grid, esc } from './ui.js';
import { trips, walk } from './walk.js';

export const topics = [...Object.keys(FIELD), 'scale'];
const svg = content => `<svg viewBox="0 0 280 126" aria-hidden="true">${content}</svg>`;
const line = (x, y, a, b) => `<path stroke="#467690" stroke-width="2" d="M${x} ${y}L${a} ${b}"/>`;
const text = (x, y, n) => `<text x="${x}" y="${y}" fill="#173451" text-anchor="middle" font-size="13">${n}</text>`;

export function drawing({ skillId, meta: { a, b, c, values, s, map } }) {
  if (skillId === 'chart' || skillId === 'average') {
    const bars = values.map((n, i) => {
      const x = 68 + 72 * i, h = 76 * n / Math.max(...values);
      return `<rect fill="${['#00928d', '#df7043', '#6163bc'][i]}" x="${x - 20}" y="${98 - h}" width="40" height="${h}" rx="5"/>` +
        text(x, 91 - h, n) + text(x, 116, 'ABC'[i]);
    });
    return svg(bars.join('') + line(22, 98, 258, 98)) + '<table><tbody><tr>' +
      values.map((_, i) => '<th>' + 'ABC'[i] + '</th>').join('') + '</tr><tr>' +
      values.map(v => '<td>' + v + '</td>').join('') + '</tr></tbody></table>';
  }
  if (skillId === 'coordinates') {
    const [x, y] = values, u = 40 + x * 12, v = 108 - y * 5;
    const marks = Array.from({ length: 17 }, (_, i) =>
      line(40 + i * 12, 108, 40 + i * 12, 111) + line(37, 108 - 5 * i, 40, 108 - 5 * i)).join('');
    return svg(marks + line(40, 12, 40, 108) + line(40, 108, 253, 108) + text(20, 17, 'y') + text(265, 112, 'x') +
      text(29, 119, 0) + `<path d="M${u} ${v}h${12 * a}v-${5 * b}" stroke="#c75138" stroke-width="3" fill="none"/>
      <circle cx="${u}" cy="${v}" r="4" fill="#006655"/>` + text(u + 6 * a, v + 15, a) +
      text(u + 12 * a + 12, v - 2 * b, b) + text(u + 12 * a, v - 5 * b - 6, '★'));
  }
  if (skillId === 'frac_terms') {
    return svg(Array.from({ length: b }, (_, i) =>
      `<rect x="${18 + 244 * i / b}" y="44" width="${244 / b - 1}" height="31" rx="3" fill="${i < a ? '#138f91' : '#dbd6bc'}"/>`).join('') +
      text(18, 99, 0) + text(262, 99, 1));
  }
  if (skillId === 'estimate' || skillId === 'scale') {
    const axis = (value, y, lo, hi, label) => line(28, y, 252, y) + text(28, y + 22, lo) + text(252, y + 22, hi) +
      Array.from({ length: 11 }, (_, i) => line(28 + i * 22.4, y - 5, 28 + i * 22.4, y + 5)).join('') +
      text(28 + 224 * (value - lo) / (hi - lo), y - 10, label);
    if (skillId === 'scale') return svg(axis(map * s, 62, 0, s * 10, '★'));
    return svg([a, b].map((n, i) => {
      const lo = Math.floor(n / 10) * 10;
      return axis(n, 30 + 64 * i, lo, lo + 10, n);
    }).join(''));
  }
  const box = skillId === 'volume', z = box ? 4 * c : 0;
  const scale = Math.min(196 / a, (90 - z) / b);
  const width = scale * a, height = scale * b, x = 140 - (width + z) / 2, y = 58 - (height - z) / 2;
  const depth = box ? `<path fill="#f3b551" d="M${x} ${y}l${z} -${z}h${width}l-${z} ${z}Z"/>
    <path fill="#297993" d="M${x + width} ${y}l${z} -${z}v${height}l-${z} ${z}Z"/>` +
    text(x + width + z + 10, y - z + 7, c) : '';
  return svg(depth + `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="#a2e8d8"
    stroke="${skillId === 'perimeter' ? '#dc612e' : '#13757b'}" stroke-width="3"/>` +
    text(x - 15, y + height / 2 + 5, b) + text(x + width / 2, y + height + 18, a));
}

export function reasoning({ skillId, answer, meta: { a, b, c, flip, values, map, s } }) {
  switch (skillId) {
    case 'scale': return map + ' × ' + s;
    case 'coordinates': return flip ? values[0] + ' + ' + a : values[1] + ' + ' + b;
    case 'frac_terms': return flip ? '▲ ' + a : '▼ ' + b;
    case 'estimate': return Math.round(a / 10) * 10 + ' + ' + Math.round(b / 10) * 10;
    case 'perimeter': return [a, b, a, b].join(' + ');
    case 'area': return a + ' × ' + b;
    case 'volume': return [a, b, c].join(' × ');
    case 'chart': return Math.max(...values) + ' − ' + Math.min(...values);
    case 'average': return '(' + values.join(' + ') + ') ÷ 3';
    default: return String(answer);
  }
}

function markLine(root, denominator) {
  const row = root.querySelector('.vz-options');
  row.classList.add('vz-line');
  row.querySelectorAll('button').forEach((el, i) => { el.ariaLabel = i + '/' + denominator; });
}

export function maths(ctx, skill, next, back, lead = '') {
  const { p, rng } = ctx;
  const q = nextProblem(p.math, { rng, now: Date.now(), skill, kind: 'fetch', curriculum: p.curriculum });
  const primary = topics.includes(skill);
  const title = t('skill.' + skill);
  const hint = mathText(reasoning(q));
  const numberline = q.kind === 'numberline';
  const start = Date.now();
  const options = numberline ? Array.from({ length: q.model.params.ticks + 1 }, (_, i) => i) : null;
  const root = ask(ctx, {
    title, body: lead + card(`<h3>${esc(numberline ? ctx.w.line : writtenPrompt(q))}</h3>
      ${primary ? drawing(q) : ''}<strong>${esc(mathText(q.equation))}</strong>`),
    answer: numberline ? q.meta.n : q.answer, narrow: true,
    solution: numberline ? q.equation : mathText(q.answer),
    options: numberline ? options : q.choices.map(c => c.value), format: mathText,
    sorted: numberline, labels: options?.map(n => n % q.meta.d === 0 ? n / q.meta.d : '●'),
    hint: numberline ? '0 → ' + q.meta.n + ' × 1/' + q.meta.d : hint,
    why: primary && skill !== 'frac_terms' ? hint + ' = ' + q.answer : mathText(q.equation.replace(/[?⬚]/u, q.answer)),
    score(help, tries) {
      const math = structuredClone(p.math);
      recordResult(math, q, { correct: tries === 0, usedHint: help, ms: Date.now() - start }, { now: Date.now() });
      return commit(ctx, { math });
    },
  }, next, back);
  if (numberline) markLine(root, q.meta.d);
}

function exercise(ctx, skill, back) {
  const { rng, w } = ctx;
  const repeat = () => exercise(ctx, skill, back);
  if (skill === 'estimate') {
    const n = rng.int(2, 8), a = rng.int(1, 8) * 10 + rng.int(1, 4), near = Math.round(a / 10) * 10;
    const correct = rng.chance(.5);
    ask(ctx, { title: w.reality, body: card(`<h3>${n} × ${a} ≈ ${near * n * (correct ? 1 : 10)}</h3>`),
      options: [w.yes, w.no], answer: correct ? w.yes : w.no, hint: a + ' ≈ ' + near,
      why: n + ' × ' + near + ' = ' + n * near }, () => maths(ctx, skill, repeat, back), back);
  } else if (skill === 'frac_terms') {
    const d = rng.int(3, 5), n = rng.int(1, d - 1);
    const options = Array.from({ length: d + 1 }, (_, i) => i);
    const root = ask(ctx, { title: w.line, solution: n + '/' + d, body: card(`<h3>${n}/${d}</h3>`), options, sorted: true,
      labels: options.map(i => i === d ? '1' : i ? '●' : '0'), answer: n, hint: '0 → ' + n + ' × 1/' + d,
      why: n + ' × 1/' + d + ' = ' + n + '/' + d }, () => maths(ctx, skill, repeat, back), back);
    markLine(root, d);
  } else maths(ctx, skill, repeat, back);
}

export function studio(ctx, back) {
  const { w } = ctx, home = () => studio(ctx, back);
  const actions = {};
  panel(w.math, grid(topics.map(id => {
    actions[id] = () => exercise(ctx, id, home);
    return button(id, t('skill.' + id));
  }).join('')) + card('👣 ' + w.walk + '<p>' + w.stops + '</p>') + grid(trips.map(id => {
    actions[id] = () => walk(ctx, id, home);
    return button(id, w[id], 'at-gold');
  }).join('')), actions, back);
}
