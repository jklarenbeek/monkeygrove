// Euro coins and notes to pay with, drawn in the thick, round style of the game. The number is
// the only word on them, so they need no translation. Real sizes are kept: ten cents is smaller
// than five, and the two gold and silver ones cannot be mistaken for each other.
import './coins.css';
import { button } from '../ui.js';
import { t } from '../i18n.js';
import { money } from './business-labels.js';

const copper = ['#c9743f', '#e8a06d', '#7a3d1c'], gold = ['#e0a526', '#ffd766', '#7d5510'], silver = ['#aebbc4', '#e6eef2', '#4d5f6b'];
// Size, rim, heart.
const coins = { 5: [.82, copper, copper], 10: [.77, gold, gold], 20: [.87, gold, gold], 50: [.95, gold, gold], 100: [.91, gold, silver], 200: [1, silver, gold] };
const notes = { 500: ['#8fa39c', '#dfe8dd', '#40564f'], 1000: ['#d9705f', '#ffd9cb', '#7c2a20'], 2000: ['#4f8fd0', '#cfe6fb', '#1c4a7d'], 5000: ['#e59a3c', '#ffe6bd', '#7c4a0c'] };
const kinds = [5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5];

function coin(cents) {
  const [size, [rim, shine, edge], [heart, light, ink]] = coins[cents], r = 28 * size;
  const stars = Array.from({ length: 12 }, (_, i) => {
    const a = i * Math.PI / 6;
    return `<circle cx="${(30 + Math.cos(a) * r * .84).toFixed(1)}" cy="${(29 + Math.sin(a) * r * .84).toFixed(1)}" r="1.300"/>`;
  }).join('');
  return `<svg aria-hidden="true" viewBox="0 0 60 60"><circle cx="30" cy="${29 + r * .1}" r="${r}" fill="${edge}"/><circle cx="30" cy="29" r="${r}" fill="${rim}"/>
    <g fill="${shine}">${stars}</g><circle cx="30" cy="29" r="${r * .7}" fill="${heart}"/><path d="M${30 - r * .5} ${29 - r * .1}a${r * .52} ${r * .52} 0 0 1 ${r * .46} -${r * .42}" fill="none" stroke="${light}" stroke-width="3" stroke-linecap="round"/>
    <text x="30" y="${29 + r * .3}" text-anchor="middle" font-size="${r * (cents < 100 ? .82 : 1)}" fill="${ink}">${cents < 100 ? cents : cents / 100}</text></svg>`;
}
function note(cents) {
  const [paper, light, ink] = notes[cents];
  return `<svg aria-hidden="true" class="note" viewBox="0 0 96 60"><rect x="2" y="9" width="92" height="46" rx="5" fill="${ink}"/><rect x="2" y="5" width="92" height="46" rx="5" fill="${paper}"/>
    <rect x="6" y="9" width="84" height="38" rx="3" fill="${light}"/><path d="M56 43V28a12 12 0 0 1 24 0v15h-6V29a6 6 0 0 0-12 0v14z" fill="${paper}"/><path d="M51 43h34" stroke="${ink}" stroke-width="3"/>
    <text x="30" y="37" text-anchor="middle" font-size="27" fill="${ink}">${cents / 100}</text></svg>`;
}
export const moneyArt = cents => notes[cents] ? note(cents) : coin(cents);

// The fewest notes and coins that make an amount.
export function change(cents) {
  const out = [];
  for (const kind of kinds) for (; cents >= kind; cents -= kind) out.push(kind);
  return out;
}
const art = (cents, tag = 'span', more = {}) => [tag, { class: 'cash', ...more, innerHTML: moneyArt(cents) }];

// What somebody hands over.
export const handful = cents => ['div', { class: 'money-tray', role: 'img', 'aria-label': money(cents) }, change(cents).map(c => art(c))];

// The tray on the counter: tap money to lay it down, tap it again to take it back.
export const tray = laid => ['div', { class: 'money-tray' + (laid.length > 12 ? ' full' : '') },
  [...laid].sort((a, b) => b - a).map(c => art(c, 'button', { type: 'button', 'data-back': c, 'aria-label': '↶ ' + money(c), on: { click: { action: 'back', with: c } } }))];

export const purse = kinds => ['div', { class: 'money-purse' },
  kinds.map(c => ['button', { type: 'button', class: 'pressable', 'data-money': c, 'aria-label': money(c), on: { click: { action: 'add', with: c } } },
    ['span', { class: 'cash', innerHTML: moneyArt(c) }], ['small', null, money(c)]]),
  button('pay-reset', 'soft', 'empty', '↶', { 'aria-label': t('business.pay.reset') })];
