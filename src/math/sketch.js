// The hint of a sum that has no blocks or number line of its own: a drawing without words, so
// it speaks every language. It shows how to look at the sum, and leaves the answer open.
import { mathText } from '../i18n.js';

const INK = '#173451', LINE = '#467690', FULL = '#138f91', SOFT = '#dcebe6', WARM = '#dc612e';
const svg = (content, high = 126) => `<svg viewBox="0 0 280 ${high}" aria-hidden="true">${content}</svg>`;
const say = (x, y, what, { size = 15, fill = INK, at = 'middle' } = {}) =>
  `<text x="${x}" y="${y}" fill="${fill}" text-anchor="${at}" font-size="${size}" font-weight="800">${mathText(what)}</text>`;
const box = (x, y, w, h, fill, edge = LINE) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}" stroke="${edge}" stroke-width="1.5"/>`;
const line = (x, y, a, b, ink = LINE, wide = 2) => `<path stroke="${ink}" stroke-width="${wide}" fill="none" d="M${x} ${y}L${a} ${b}"/>`;
const arrow = (x, y, a, b) => {
  const long = Math.hypot(a - x, b - y), u = (a - x) / long, v = (b - y) / long;
  return line(x, y, a, b, WARM, 2.5) + `<path fill="${WARM}" d="M${a + u * 3} ${b + v * 3}L${a - u * 6 - v * 5} ${b - v * 6 + u * 5}L${a - u * 6 + v * 5} ${b - v * 6 - u * 5}Z"/>`;
};
const round = (n) => Math.round(n * 1000) / 1000;
const LEFT = 26, WIDE = 228; // where a bar or a line begins, and how long it is

// One step up for every number.
const stairs = ({ a }) => svg([a, a + 1, '?'].map((n, i) => {
  const x = 52 + i * 62, y = 88 - i * 22;
  return box(x, y, 58, 122 - y, i === 2 ? '#fff2d6' : SOFT) + say(x + 29, y + 22, n, { size: 18, fill: i === 2 ? WARM : INK }) +
    (i ? `<path stroke="${WARM}" stroke-width="2.5" fill="none" d="M${x - 33} ${y + 14}Q${x - 24} ${y - 20} ${x + 14} ${y - 6}"/>` + say(x - 22, y - 11, '+1', { fill: WARM }) : '');
}).join(''));

// Every number as a bar on the same ruler of tenths.
function bars(values) {
  const most = Math.max(1, Math.ceil(Math.max(...values))), row = 23, long = 200, x = 60;
  return svg(values.map((v, i) => {
    const y = 4 + i * row;
    return say(x - 8, y + 14, v, { at: 'end' }) + box(x, y, long, 17, SOFT) + box(x, y, long * v / most, 17, FULL, FULL) +
      Array.from({ length: 9 }, (_, k) => line(x + long * (k + 1) / 10, y, x + long * (k + 1) / 10, y + 17, '#ffffffaa', 1.5)).join('');
  }).join(''), 8 + row * values.length);
}

// Below zero is to the left, and further to the right is more. A long way without a number is
// folded, so -91 and -92 stand beside each other and not on each other.
function axis(values) {
  const all = [...new Set([...values, 0])].sort((p, q) => p - q), far = (gap) => gap > 5;
  const steps = all.map((n, i) => !i ? 1 : far(n - all[i - 1]) ? 3 : n - all[i - 1]);
  const unit = 236 / (steps.reduce((p, q) => p + q) + 1), marks = [];
  let x = 14, last = -99, up = false;
  all.forEach((n, i) => {
    const from = x, gap = i ? n - all[i - 1] : 1;
    x += steps[i] * unit;
    if (far(gap)) marks.push(`<path d="M${(from + x) / 2 - 7} 82l5 -16l5 16l5 -16" stroke="#fff8ec" stroke-width="8" fill="none"/><path d="M${(from + x) / 2 - 7} 82l5 -16l5 16l5 -16" stroke="${LINE}" stroke-width="2" fill="none"/>`);
    else for (let k = 1; k < gap; k++) marks.push(line(from + k * unit, 68, from + k * unit, 80));
    if (!n) return void marks.push(line(x, 58, x, 86, WARM, 3), say(x, 106, 0, { fill: WARM }));
    up = x - last < 34 && !up;
    last = x;
    marks.push(line(x, up ? 28 : 48, x, 74), `<circle cx="${x}" cy="74" r="6" fill="${FULL}"/>`, say(x, up ? 22 : 44, n));
  });
  return svg(line(6, 74, 262, 74) + arrow(255, 74, 268, 74) + marks.join(''), 112);
}

// Point below point, and a pale nought where nothing was written.
function columns({ a, b }, op) {
  const part = (n) => String(round(n)).split('.')[1] || '', deep = Math.max(part(a).length, part(b).length, 1);
  const row = (n, y) => {
    const whole = String(Math.trunc(n)), tail = part(n);
    return [...whole].map((d, i) => say(132 - 26 * (whole.length - 1 - i), y, d, { size: 26 })).join('') +
      say(148, y, point(), { size: 26, fill: WARM }) +
      Array.from({ length: deep }, (_, i) => say(164 + 26 * i, y, tail[i] ?? 0, { size: 26, fill: tail[i] ? INK : '#a9b9bd' })).join('');
  };
  return svg(row(a, 30) + row(b, 64) + say(76, 64, op, { size: 26 }) + line(66, 76, 188 + 26 * (deep - 1), 76, INK, 3) +
    say(132, 108, '?', { size: 26, fill: WARM }) + say(148, 108, point(), { size: 26, fill: WARM }) + Array.from({ length: deep }, (_, i) => say(164 + 26 * i, 108, '?', { size: 26, fill: WARM })).join(''), 116);
}
const point = () => mathText('0.0')[1];

// The digits move, the point stays where it is.
function places({ base, pow }, up) {
  const move = Math.round(Math.log10(pow)) * (up ? 1 : -1), digits = [];
  const [whole, tail = ''] = String(round(base)).split('.');
  [...whole].forEach((d, i) => { if (whole !== '0') digits.push([whole.length - 1 - i, d]); });
  [...tail].forEach((d, i) => { if (digits.length || d !== '0') digits.push([-1 - i, d]); });
  const all = digits.flatMap(([p]) => [p, p + move]), top = Math.max(0, ...all), low = Math.min(-1, ...all);
  const step = Math.min(44, 250 / (top - low + 1)), x = (p) => 140 + step * ((top + low) / 2 - p);
  const cells = (y) => Array.from({ length: top - low + 1 }, (_, i) => box(x(low + i) - step / 2 + 2, y, step - 4, 32, '#fff')).join('');
  return svg(cells(6) + cells(84) + digits.map(([p, d]) => say(x(p), 30, d, { size: 21 }) + arrow(x(p), 42, x(p + move), 78) + say(x(p + move), 108, '?', { size: 21, fill: WARM })).join('') +
    [6, 84].map((y) => `<circle cx="${x(-.5)}" cy="${y + 31}" r="4.5" fill="${INK}"/>`).join(''), 122);
}

// The fraction as a bar, and under it the ruler on which its other name can be read.
function ruler({ n, d }, percent) {
  const end = LEFT + WIDE * n / d, name = (k) => percent ? k * 10 + '%' : k / 10;
  return svg(Array.from({ length: d }, (_, i) => box(LEFT + WIDE * i / d, 8, WIDE / d, 34, i < n ? FULL : SOFT, '#fff')).join('') +
    `<path stroke="${WARM}" stroke-width="2.5" stroke-dasharray="5 4" d="M${end} 4V84"/>` + line(LEFT, 74, LEFT + WIDE, 74, LINE, 3) +
    Array.from({ length: 11 }, (_, k) => line(LEFT + WIDE * k / 10, k % 5 ? 69 : 64, LEFT + WIDE * k / 10, k % 5 ? 79 : 84)).join('') +
    [0, 5, 10].map((k) => say(LEFT + WIDE * k / 10, 104, name(k))).join('') + say(end + (n / d > .9 ? -12 : 12), 61, '?', { size: 18, fill: WARM }), 110);
}

// Ten to a row, five and five. What is there is filled, and the empty places are the question.
function places10({ a, c }) {
  const rows = Math.ceil(c / 10), size = rows > 2 ? 12 : 22, x = 126 - size * 5;
  return svg(Array.from({ length: c }, (_, i) =>
    box(x + size * (i % 10) + (i % 10 > 4 ? 6 : 0), 6 + size * Math.floor(i / 10), size - 2, size - 2, i < a ? FULL : '#fff', i < a ? FULL : WARM)).join('') +
    say(x + size * 10 + 26, 6 + size * (Math.floor(a / 10) + rows) / 2 + 6, '?', { size: 20, fill: WARM }), 10 + size * rows);
}

// Row after row until the number is reached. How many rows were that?
function rowsTo({ a, b }) {
  const high = Math.min(18, 132 / a), wide = Math.min(20, 170 / b), x = 140 - wide * b / 2, dot = Math.min(wide, high) * .4;
  return svg(Array.from({ length: a }, (_, i) => Array.from({ length: b }, (_, k) =>
    `<circle cx="${(x + wide * (k + .5)).toFixed(1)}" cy="${(5 + high * (i + .5)).toFixed(1)}" r="${dot.toFixed(1)}" fill="${i % 2 ? '#0b6b6d' : FULL}"/>`).join('') +
    say(x + wide * b + 20, 5 + high * (i + .5) + 4, b * (i + 1), { size: Math.min(14, high) })).join('') +
    `<path stroke="${WARM}" stroke-width="2.5" fill="none" d="M${x - 6} 6h-5V${4 + high * a}h5"/>` + say(x - 26, 12 + high * a / 2, '?', { size: 20, fill: WARM }), 10 + high * a);
}

// A bar in d pieces of which n are lit. `fine` draws smaller pieces over them.
const strip = (y, n, d, { x = 52, long = 214, high = 22, fill = FULL, from = 0, fine = 0, open = false } = {}) => box(x, y, long, high, open ? '#fff' : SOFT) +
  `<rect x="${x + long * from / d}" y="${y}" width="${long * n / d}" height="${high}" fill="${fill}"/>` +
  Array.from({ length: Math.max(0, fine - 1) }, (_, i) => line(x + long * (i + 1) / fine, y + high * .55, x + long * (i + 1) / fine, y + high, open ? LINE : '#0d3a5277', 1)).join('') +
  Array.from({ length: d - 1 }, (_, i) => line(x + long * (i + 1) / d, y, x + long * (i + 1) / d, y + high, open ? LINE : '#fff', 2)).join('');
const written = (y, n, d) => say(26, y + 9, n, { size: 13 }) + line(16, y + 12, 36, y + 12, INK) + say(26, y + 25, d, { size: 13 });

// Which is the largest? Bars of the same length tell.
const beside = (fractions) => svg(fractions.map((f, i) => {
  const [n, d] = f.split('/').map(Number), y = 3 + i * 32;
  return written(y, n, d) + strip(y + 1, n, d);
}).join(''), 2 + 32 * fractions.length);

// The same length again, in smaller pieces. How many of those are in it?
function finer({ n, d, k }) {
  const end = 52 + 214 * n / d;
  return svg(written(5, n, d) + strip(6, n, d) + strip(62, 0, d, { fine: d * k, open: true }) +
    `<path stroke="${WARM}" stroke-width="2.5" stroke-dasharray="5 4" d="M${end} 2V88"/>` + say(26, 79, '?', { size: 19, fill: WARM }), 92);
}

// Pieces of one size can be put together or taken away. Others are cut until they are.
function pieces({ a, b, c, d, minus }) {
  if (b === d && (minus || a + c <= d)) {
    const at = minus ? a - c : a, cross = (i) => { const w = 248 / d, x = 16 + w * (at + i + .5); return line(x - 6, 24, x + 6, 36, '#fff', 3) + line(x + 6, 24, x - 6, 36, '#fff', 3); };
    return svg(strip(12, a, d, { x: 16, long: 248, high: 36 }) + strip(12, c, d, { x: 16, long: 248, high: 36, from: at, fill: WARM }).replace(/^<rect[^>]*>/, '') +
      (minus ? Array.from({ length: c }, (_, i) => cross(i)).join('') : ''), 60);
  }
  let small = Math.max(b, d);
  while (small % b || small % d) small += Math.max(b, d);
  return svg(written(5, a, b) + strip(6, a, b, { fine: small }) + say(8, 47, minus ? '−' : '+', { size: 17 }) + written(51, c, d) + strip(52, c, d, { fine: small, fill: WARM }), 80);
}

// A hundred squares, filled ten by ten.
const hundred = ({ n }) => svg(Array.from({ length: 100 }, (_, i) =>
  box(80 + 12 * Math.floor(i / 10), 4 + 12 * (i % 10), 12, 12, i < n ? FULL : SOFT, '#fff')).join(''), 128);

// Two rulers for one bar: hundredths above, the amount itself below. With `part` given, the
// question is the whole.
function share({ pct, base, part }) {
  const whole = part ? '?' : base, asked = part || '?';
  const most = Math.max(100, pct), at = (p) => LEFT + WIDE * p / most, step = pct % 10 ? pct % 25 ? 5 : 25 : 10;
  const far = (p) => Math.abs(at(p) - at(pct)) > 40;
  return svg(box(LEFT, 34, WIDE, 34, SOFT) + box(LEFT, 34, at(pct) - LEFT, 34, FULL, FULL) +
    Array.from({ length: Math.round(most / step) - 1 }, (_, i) => line(at(step * (i + 1)), 34, at(step * (i + 1)), 68, '#ffffffcc', 1.5)).join('') +
    (pct > 100 ? line(at(100), 26, at(100), 76, INK, 3) : '') +
    [0, 100].filter(far).map((p) => say(at(p), 22, p + '%') + say(at(p), 92, p ? whole : 0, p && part ? { size: 19, fill: WARM } : {})).join('') +
    (pct > 100 && !far(100) ? say(at(100) - 4, 22, '100%', { at: 'end' }) + say(at(100) + 3, 92, whole, { at: 'end' }) : '') +
    say(at(pct), 22, pct + '%', { fill: WARM }) + say(at(pct), 92, asked, part ? {} : { size: 19, fill: WARM }), 98);
}

// Every centimetre on the map, and what it is outside.
function map({ s, map: n }) {
  const wide = Math.min(64, 256 / n), x = 140 - wide * n / 2, size = Math.min(15, wide / String(s).length * 1.5);
  return svg(Array.from({ length: n }, (_, i) => box(x + wide * i, 30, wide, 24, i % 2 ? '#a2e8d8' : SOFT) + say(x + wide * (i + .5), 47, 1) +
    arrow(x + wide * (i + .5), 58, x + wide * (i + .5), 74) + say(x + wide * (i + .5), 96, s, { size })).join('') + say(140, 20, n + ' cm'), 104);
}

// The coconuts are dealt in rounds: one row is one for every basket, so the height of a pile is what
// each basket gets. Whoever is left over lies in a round that is not full, and the dashed line is how high
// all piles would be with those shared as well. Of a fraction, only the
// baskets that count are lit, a gap after every five helps counting, and the question is how many those hold together.
function deal({ total, baskets, quotient, remainder }, take = 0) {
  const rows = Math.ceil(total / baskets), wide = Math.min(34, 216 / baskets), fives = (n) => 4 * Math.floor(n / 5);
  const high = Math.min(18, (98 - fives(rows - 1)) / rows), dot = Math.min(wide * .36, high * .43), up = (n) => n * high + fives(n - .5);
  const left = 134 - wide * baskets / 2, foot = 8 + up(rows), lit = (i) => !take || i % baskets < take;
  const x = (i) => left + wide * (i % baskets + .5), right = left + wide * baskets;
  const fair = foot - up(quotient) - (remainder ? (up(quotient + 1) - up(quotient)) * remainder / baskets : 0);
  return svg(Array.from({ length: total }, (_, i) =>
    `<circle cx="${x(i).toFixed(1)}" cy="${(foot - up(Math.floor(i / baskets) + 1) + high / 2).toFixed(1)}" r="${dot.toFixed(1)}" fill="${i >= quotient * baskets ? '#e0669c' : lit(i) ? '#8d5a35' : '#d9c8b4'}"/>`).join('') +
    Array.from({ length: baskets }, (_, i) => `<path fill="${lit(i) ? '#e2a13d' : '#eadfc9'}" d="M${x(i) - wide * .44} ${foot + 1}h${wide * .88}l-${wide * .14} 13h-${wide * .6}Z"/>`).join('') +
    (take ? `<path stroke="${WARM}" stroke-width="2.5" fill="none" d="M${left + 2} ${foot + 17}v5H${left + wide * take - 2}v-5"/>` + say(left + wide * take / 2, foot + 40, '?', { size: 19, fill: WARM })
      : `<path stroke="${WARM}" stroke-width="2.5" fill="none" d="M${right + 5} ${fair + 1}h5V${foot - 1}h-5"/>` + (remainder ? `<path stroke="${WARM}" stroke-width="2" stroke-dasharray="5 4" d="M${left} ${fair + 1}H${right + 5}"/>` : '') + say(right + 21, (foot + fair) / 2 + 7, '?', { size: 19, fill: WARM })),
  foot + (take ? 44 : 18));
}

// A field too wide to count, cut where the tens end. Two sums a child knows make the one asked for.
function field({ a, b }) {
  const ones = b % 10, tens = b - ones, x = 40, wide = 226, cut = ones ? Math.max(120, Math.min(158, wide * tens / b)) : wide;
  const part = (at, long, n, fill) => box(at, 28, long, 56, fill) + say(at + long / 2, 20, n) + say(at + long / 2, 62, `${a} × ${n}`, { size: 16 });
  return svg(say(24, 62, a) + part(x, cut, tens, '#a2e8d8') + (ones ? part(x + cut, wide - cut, ones, '#f9d9a0') : ''), 92);
}

// → SVG, or '' for a sum with a model of its own (hint-art.js draws those).
export function sketch(problem) {
  const { skillId, meta, equation, model } = problem;
  const drawn = {
    counting: () => stairs(meta),
    number_bonds: () => places10(meta),
    missing_addend: () => places10(meta),
    missing_factor: () => rowsTo(meta),
    dec_compare: () => bars(equation.split('→')[0].split('·').map((n) => Number(n.replace(',', '.')))),
    signed_order: () => axis(meta.values),
    dec_addsub: () => columns(meta, equation.includes('−') ? '−' : '+'),
    dec_muldiv: () => places(meta, equation.includes('×')),
    frac_dec_pct: () => ruler(meta, equation.includes('%')),
    frac_decimal: () => meta.d === 100 ? hundred(meta) : ruler(meta, false),
    frac_compare: () => beside(equation.split('→')[0].split('·').map((f) => f.trim())),
    frac_equiv: () => finer(meta),
    mult_2digit: () => field(meta),
    frac_addsub: () => pieces(meta),
    percent_of: () => share(meta),
    percent_adv: () => share(meta),
    scale: () => map(meta),
  }[skillId] || (model?.kind === 'baskets' && (() => deal(model.params, skillId === 'frac_of_n' ? meta.n : 0)));
  return drawn ? drawn() : '';
}
