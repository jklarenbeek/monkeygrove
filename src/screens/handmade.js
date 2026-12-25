// Food a child makes by hand: a pizza topped slice by slice and a baking tray filled in
// rows. The picture is the child's own answer, never the solution. Grading lives in
// src/business/engine.js (topping_fractions and tray_array).
import { t } from '../i18n.js';
import { pie } from './pizza.js';

const icons = { tomato: '🍅', mushroom: '🍄', cheese: '🧀' };
const foods = Object.keys(icons);
const foodName = id => t('business.ingredient.' + id);
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const part = (n, of) => { const d = gcd(n, of); return [n / d, of / d]; };

// The order slip. Older children read percentages, the others fractions.
function slip({ slices, parts, percent }) {
  return ['div', { class: 'hand-slip' }, foods.filter(id => parts[id]).map(id => {
    const [num, den] = part(parts[id], slices);
    return ['span', { class: 'hand-part', role: 'img', 'aria-label': (percent ? 100 * num / den + '%' : den === 1 ? '1' : num + '/' + den) + ' ' + foodName(id) },
      percent ? ['b', {}, 100 * num / den + '%'] : den === 1 ? ['b', {}, '1'] : ['b', { class: 'hand-frac' }, ['i', {}, num], ['i', {}, den]],
      ['span', { 'aria-hidden': 'true' }, icons[id]]];
  })];
}

const pizza = {
  start: e => ({ brush: 'tomato', layout: Array(e.slices).fill(null) }),
  prompt: () => t('pizza.mix'),
  ready: ({ layout }) => layout.every(Boolean),
  hint({ slices, parts }, { layout }) {
    const id = foods.find(f => layout.filter(x => x === f).length !== parts[f]) || 'tomato';
    if (!parts[id]) return t('business.hint.topping_fractions');
    const [num, den] = part(parts[id], slices);
    return `${icons[id]} ${t('pizza.mixTip', { part: den === 1 ? '1' : num + '/' + den, n: slices, den, num })}`;
  },
  view: (e, { layout, brush }) => [
    slip(e),
    ['div', { class: 'hand-pie' },
      ['div', { class: 'pizza-board', innerHTML: pie(e.slices, null, 0, null, null, layout) }],
      layout.map((food, i) => {
        const turn = (i + .5) * 2 * Math.PI / e.slices;
        return ['button', {
          type: 'button', class: 'hand-piece', 'data-piece': i,
          'aria-label': t('pizza.piece', { n: i + 1, food: food ? foodName(food) : '–' }),
          style: `left:${(50 + 30 * Math.sin(turn)).toFixed(1)}%;top:${(49 - 30 * Math.cos(turn)).toFixed(1)}%`,
          on: { click: { action: 'put', with: i } },
        }];
      })],
    ['div', { class: 'business-choice-grid' }, foods.map(id => ['button', {
      type: 'button', class: 'tile pressable' + (brush === id ? ' equipped' : ''), 'data-brush': id,
      'aria-pressed': brush === id, on: { click: { action: 'brush', with: id } },
    }, ['div', { class: 't-icon' }, icons[id]], ['div', { class: 't-name' }, foodName(id)]])],
  ],
  actions: ({ answer }) => ({
    brush(id) { answer.brush = id; },
    put(i) { answer.layout[i] = answer.brush; },
  }),
};

const most = 10;
export function rolls(rows, inRow, lit = Infinity) {
  const cell = 20, w = inRow * cell + 12, h = rows * cell + 12;
  let art = '';
  for (let r = 0; r < rows; r++) for (let c = 0; c < inRow; c++) {
    const on = r * inRow + c < lit;
    art += `<g transform="translate(${6 + c * cell} ${6 + r * cell})" opacity="${on ? 1 : .28}"><rect x="2" y="3" width="16" height="14" rx="6" fill="#9c5722"/>
      <rect x="2" y="2" width="16" height="13" rx="6" fill="#e2a04c"/><path d="M6 6h5M9 9h5" stroke="#fbdca0" stroke-width="2" stroke-linecap="round"/></g>`;
  }
  return `<svg aria-hidden="true" viewBox="-3 -3 ${w + 6} ${h + 9}"><rect x="-1" y="2" width="${w + 2}" height="${h + 2}" rx="7" fill="#29424d"/>
    <rect width="${w}" height="${h}" rx="6" fill="#5d7f8c"/><rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="4" fill="#7fa1ad"/>${art}</svg>`;
}

// Rows and how many in each row, for a tray and for a field.
export const stepper = ({ rows, inRow }) => ['div', { class: 'hand-steps' }, [['rows', rows, t('business.prep.rows')], ['inRow', inRow, t('business.prep.in_row')]].map(([field, n, name]) =>
  ['div', { class: 'hand-step' }, ['span', {}, name],
    ['button', { type: 'button', class: 'btn soft', id: 'hand-' + field + '-less', disabled: n <= 1, 'aria-label': t('business.prep.less', { name }), on: { click: { action: 'step', with: [field, -1] } } }, '−'],
    ['b', { 'aria-live': 'polite', 'data-count': field }, n],
    ['button', { type: 'button', class: 'btn soft', id: 'hand-' + field + '-more', disabled: n >= most, 'aria-label': t('business.prep.more', { name }), on: { click: { action: 'step', with: [field, 1] } } }, '+']])];

const tray = {
  start: () => ({ rows: 2, inRow: 2 }),
  prompt: e => t('business.prep.tray', { n: e.total }),
  ready: () => true,
  hint: () => t('business.hint.tray_array'),
  view: (e, { rows, inRow }) => [
    ['div', { class: 'pizza-board hand-tray', role: 'img', 'aria-label': `${rows} × ${inRow}`, innerHTML: rolls(rows, inRow) }],
    stepper({ rows, inRow }),
  ],
  actions: ({ answer }) => ({
    step([field, by]) { answer[field] = Math.min(most, Math.max(1, answer[field] + by)); },
  }),
};

export const handmade = { topping_fractions: pizza, tray_array: tray };

// Mo's other tasks get a picture of the question as well.
const cup = '<svg aria-hidden="true" viewBox="0 0 34 34"><path d="M5 6h20l-2 23H7z" fill="#cfe6ea"/><path d="M6 12h18l-1.500 16H7.500z" fill="#fff3d6"/><path d="M25 11h6v10h-7" fill="none" stroke="#7fa1ad" stroke-width="3"/><path d="M9 17h5M9 22h5" stroke="#d9a35a" stroke-width="2"/></svg>';
export function bakerArt({ mode, expected: e }, answer) {
  if (mode === 'repeated_addition_orders') return Array.from({ length: e.trays }, () => rolls(1, e.perTray)).join('');
  if (mode === 'recipe_measure_whole') return Array.from({ length: e.amount / 2 }, () => `<span class="hand-batch">${cup}${cup}</span>`).join('');
  if (mode === 'fraction_of_quantity_recipe') return rolls(Math.ceil(e.of / 8), 8, answer.amount ?? Infinity);
  if (mode === 'portion_halves_quarters') return pie(answer.slices || 0, e.topping === 'berries' ? 'berries' : null);
  return null;
}
