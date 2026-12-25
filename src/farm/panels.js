// The farm's screens. Every picture shows the field as the child made it. Rules and
// answers live in fields.js.
import { open, heading, button, closeButton } from '../ui.js';
import { mathText, t } from '../i18n.js';
import { money, taskScreen, nudge } from '../screens/business.js';
import { stepper } from '../screens/handmade.js';
import { reader } from '../reader.js';
import { face } from '../town/portrait.js';
import { bedOf, boxesOf, choices, earned, icons, restOf } from './fields.js';
import './farm.css';

const food = id => t('business.ingredient.' + id);
export const shopName = id => t(id === 'grocery' ? 'farm.grocery' : 'business.zone.' + id);
const amount = (ml, big) => mathText(big ? ml / 1000 + ' L' : ml + ' ml');

// Plants in their rows. Before the harvest they are sprouts, afterwards the crop itself.
function field(rows, inRow, icon) {
  const cell = 20, w = inRow * cell, h = rows * cell;
  let art = '';
  for (let r = 0; r < rows; r++) {
    art += `<rect x="2" y="${r * cell + 13}" width="${w - 4}" height="6" rx="3" fill="#6f4327"/>`;
    for (let c = 0; c < inRow; c++) art += `<text x="${c * cell + 10}" y="${r * cell + 15}" font-size="14" text-anchor="middle">${icon}</text>`;
  }
  return `<svg aria-hidden="true" viewBox="-5 -5 ${w + 10} ${h + 10}"><rect x="-4" y="-4" width="${w + 8}" height="${h + 8}" rx="7" fill="#5d351d"/><rect width="${w}" height="${h}" rx="4" fill="#93603b"/>${art}</svg>`;
}
const picture = (html, label) => ['div', { class: 'pizza-board farm-field', role: 'img', 'aria-label': label, innerHTML: html }];
const tiles = (field, values, now, name) => [name && ['p', { class: 'farm-ask' }, name],
  ['div', { class: 'business-choice-grid' }, values.map(n => ['button', {
    type: 'button', class: 'tile pressable' + (now === n ? ' equipped' : ''), ['data-' + field]: n, 'aria-pressed': now === n,
    on: { click: { action: 'pick', with: [field, n] } },
  }, ['div', { class: 't-icon' }, mathText(n)]])]];

// One question with its picture, read-aloud button, hint and a second try.
function ask({ title, prompt, hint, start, view, ready = () => true, actions, onSubmit, onClose, done }) {
  const voice = reader();
  let shown = '';
  taskScreen({
    task: {}, start, doneId: 'farm-done', doneLabel: done, pizza: { hint }, className: 'business-task pizza-task farm-task',
    onClose() { voice?.stop(); onClose(); },
    onSubmit(answer) { voice?.stop(); return onSubmit(answer); },
    view: ({ answer, feedback }) => {
      shown = feedback;
      return {
        above: [['button', { class: 'round-btn pizza-read', 'aria-label': t('pizza.read'), hidden: !voice, on: { click: 'read' } }, '🔊'], heading(title)],
        card: [['p', { class: 'business-prompt' }, prompt], view(answer), nudge(feedback, 'status')],
        ready: ready(answer),
      };
    },
    actions(state) {
      const own = { pick: ([id, n]) => { state.answer[id] = n; }, ...actions?.(state) };
      return { ...Object.fromEntries(Object.entries(own).map(([id, act]) => [id, value => { act(value); Object.assign(state, { feedback: '', wrong: false }); }])),
        read() { voice.read(prompt + (shown ? ' ' + shown : '')); } };
    },
  });
}

export function showChoice({ bed, stock, onPick, onClose }) {
  open(() => [closeButton('←'), heading(bed.face + ' ' + shopName(bed.id)), ['div', { class: 'card' },
    ['p', { class: 'business-prompt' }, t('farm.choose')],
    ['div', { class: 'farm-crops' }, bed.crops.map(id => ['button', { type: 'button', class: 'tile pressable', 'data-crop': id, on: { click: { action: 'pick', with: id } } },
      ['div', { class: 't-icon' }, icons[id]], ['div', { class: 't-name' }, food(id)], pantry(stock[id])])]]],
  { close: onClose, pick: onPick }, { className: 'business-task pizza-task farm-task' });
}
const pantry = s => s && ['div', { class: 'farm-stock' }, ['div', { class: 's-bar' }, ['div', { class: 's-fill', style: `width:${Math.round(s.have / s.most * 100)}%` }]],
  ['small', {}, t('farm.stock', { n: s.have, max: s.most })]];

export function showWork({ bedId, job, onSubmit, onClose }) {
  const icon = icons[job.crop], title = icon + ' ' + food(job.crop), { rows, inRow, level, total, box, drink } = job;
  const common = { title, onSubmit, onClose };
  if (job.step === 0) return ask({ ...common, prompt: t('farm.sow', { n: total }), hint: () => t('business.hint.tray_array'), start: { rows: 2, inRow: 2 },
    view: answer => [picture(field(answer.rows, answer.inRow, '🌱'), `${answer.rows} × ${answer.inRow}`), stepper(answer)],
    actions: ({ answer }) => ({ step([id, by]) { answer[id] = Math.min(10, Math.max(1, answer[id] + by)); } }) });
  const plants = icon => picture(field(rows, inRow, icon), `${rows} × ${inRow}`);
  if (job.step === 1) {
    const kind = level === 0 ? 'drops' : level === 3 ? 'litres' : 'water';
    return ask({ ...common, prompt: t('farm.' + kind, { rows, cols: inRow, d: drink }), start: {},
      hint: () => t(`farm.${kind}_hint`, { rows, cols: inRow, d: drink }),
      view: answer => [plants('🌱'), tiles('water', choices(job, 'water'), answer.water)], ready: a => a.water != null });
  }
  return ask({ ...common, prompt: t('farm.pack', { n: total, k: box }), hint: () => t('farm.pack_hint', { k: box, n: total }), start: {},
    view: answer => [plants(icon), tiles('boxes', choices(job, 'boxes'), answer.boxes, '📦 ' + t('farm.boxes')),
      level > 1 && tiles('rest', choices(job, 'rest'), answer.rest, '🐔 ' + t('farm.rest'))],
    ready: a => a.boxes != null && (level < 2 || a.rest != null) });
}

export function showLoad({ bedId, job, onBring, onClose }) {
  const { face: who } = bedOf(bedId), n = boxesOf(job), rest = restOf(job);
  open(() => [closeButton('←'), heading(who + ' ' + shopName(bedId)), ['div', { class: 'card farm-load' },
    ['p', { class: 'business-prompt' }, t('farm.ready', { shop: shopName(bedId) })],
    ['div', { class: 'farm-boxes', role: 'img', 'aria-label': `${n} × ${job.box}` }, Array.from({ length: n }, () => ['span', {}, icons[job.crop], ['small', {}, job.box]])],
    rest > 0 && ['p', {}, `🐔 ${t('farm.rest')}: ${rest}`],
    button('farm-bring', 'green', 'bring', '🚚 ' + t('farm.bring'))]], { close: onClose, bring: onBring }, { className: 'business-task pizza-task farm-task' });
}

// What the work was worth. The way to the shop is right there, where it will be used.
export function showReceipt({ title, lines, prize, progress, goal, shopId, onShop, onPlant, onClose }) {
  open(() => [closeButton('←'), heading(title), ['div', { class: 'card farm-load', role: 'status' },
    lines.filter(Boolean).map(line => ['p', {}, line]), ['p', { class: 'reward-item' }, prize],
    onPlant ? button('farm-plant', 'gold', 'plant', '🌱 ' + t('result.plant'))
      : ['p', { class: 'farm-goal' }, '✓ ' + progress + ' / ' + goal + ' → 🌱 💧'],
    shopId && button('farm-shop', 'soft', 'shop', bedOf(shopId).face + ' ' + t('farm.visit', { shop: shopName(shopId) })),
    button('farm-on', 'green', 'close', t('farm.back'))]], { close: onClose, plant: onPlant, shop: onShop }, { className: 'business-task pizza-task farm-task' });
}

export function showBarn({ shops, onShop, onClose }) {
  open(() => [closeButton('←'), heading('🚜 ' + t('farm.title')), ['div', { class: 'card' }, ['p', { class: 'business-prompt' }, t('farm.barn_text')],
    shops.map(({ id, stock }) => ['div', { class: 'farm-shop' }, button('farm-to-' + id, 'soft', { action: 'shop', with: id }, bedOf(id).face + ' ' + shopName(id)),
      Object.entries(stock).map(([crop, s]) => ['div', { class: 'farm-line' }, ['span', {}, icons[crop] + ' ' + food(crop)], pantry(s)])])]],
  { close: onClose, shop: onShop }, { className: 'business-task pizza-task farm-task' });
}

function churn(goal, full) {
  const h = Math.min(1.12, full / goal) * 74, over = full > goal;
  return `<svg aria-hidden="true" viewBox="0 0 90 112"><path d="M28 6h34v12l10 14v70q0 6-6 6H24q-6 0-6-6V32l10-14z" fill="#a9bcc4"/><path d="M31 9h28v11l10 14v66q0 5-5 5H26q-5 0-5-5V34l10-14z" fill="#d7e3e8"/>
    <clipPath id="churn"><path d="M31 9h28v11l10 14v66q0 5-5 5H26q-5 0-5-5V34l10-14z"/></clipPath><rect clip-path="url(#churn)" x="18" y="${(104 - h).toFixed(1)}" width="56" height="${h.toFixed(1)}" fill="#fff"/>
    <path d="M18 30h12M60 30h12" stroke="${over ? '#c23b22' : '#0d7a5f'}" stroke-width="3"/><path d="M24 4h42v6H24z" fill="#7e959f"/></svg>`;
}
export function showMilk({ round, level, onSubmit, onClose }) {
  const sum = list => list.reduce((a, b) => a + b, 0), litres = level < 2;
  ask({ title: '🐄 ' + t('business.ingredient.milk'), prompt: t('farm.milk', { goal: amount(round.goal, true) }), onSubmit, onClose,
    hint: () => t(litres ? 'farm.milk_hint' : 'farm.milk_units'), start: { poured: [] }, ready: a => a.poured.length > 0,
    view: ({ poured }) => [picture(churn(round.goal, sum(poured)), t('farm.in_churn') + ' ' + amount(sum(poured), litres)),
      ['div', { class: 'business-price', 'aria-live': 'polite' }, t('farm.in_churn') + ': ', ['span', { id: 'churn-total' }, amount(sum(poured), litres)]],
      ['div', { class: 'business-choice-grid' }, round.jugs.map(n => ['button', { type: 'button', class: 'tile pressable', 'data-jug': n, disabled: sum(poured) + n > round.goal * 1.12 + 1000, on: { click: { action: 'pour', with: n } } },
        ['div', { class: 't-icon' }, '🥛'], ['div', { class: 't-name' }, amount(n, litres || n >= 1000 && level === 3)]])],
      button('churn-back', 'soft', 'back', '↶ ' + t('business.pay.reset'), { type: 'button', disabled: !poured.length })],
    actions: ({ answer }) => ({ pour(n) { answer.poured.push(n); }, back() { answer.poured = []; } }) });
}

export function showStall({ round, onSubmit, onClose }) {
  const { limits, cost, prices, friends } = round, portraits = friends.map(face), tried = [];
  const sum = price => { const { sold } = earned(round, price); return cost ? `${sold} × (${money(price)} − ${money(cost)})` : `${sold} × ${money(price)}`; };
  let lost = false;
  ask({ title: '🧺 ' + t('farm.stall'), prompt: cost ? t('farm.profit', { cost: money(cost) }) : t('farm.price'), done: t('farm.open'), onClose,
    hint: () => (lost ? t('farm.other') + ' ' : '') + t(cost ? 'farm.profit_hint' : 'farm.price_hint'), start: {}, ready: a => a.price != null,
    onSubmit(answer) { lost = true; return onSubmit(answer.price); },
    view: ({ price }) => {
      if (price != null && !tried.includes(price)) tried.push(price);
      return [['div', { class: 'farm-friends' }, limits.map((most, i) => ['div', { class: price == null ? '' : most >= price ? 'buys' : 'walks', role: 'img', 'aria-label': t('farm.pays', { cost: money(most) }) },
        ['span', { innerHTML: portraits[i] }], ['b', {}, '≤ ' + money(most)], ['i', { 'aria-hidden': 'true' }, price == null ? '' : most >= price ? '🧺' : '👋']])],
      ['div', { class: 'business-choice-grid farm-prices' }, prices.map(n => ['button', { type: 'button', class: 'tile pressable' + (price === n ? ' equipped' : ''), 'data-price': n, 'aria-pressed': price === n, on: { click: { action: 'pick', with: ['price', n] } } },
        ['div', { class: 't-icon' }, money(n)]])],
      ['ul', { class: 'farm-sums', 'aria-live': 'polite' }, tried.slice().sort((a, b) => a - b).map(n => ['li', { class: n === price ? 'now' : '' }, sum(n) + (lost ? ' = ' + money(earned(round, n).cash) : '')])]];
    } });
}
export const bestSum = (round, price) => {
  const { sold, cash } = earned(round, price);
  return (round.cost ? `${sold} × (${money(price)} − ${money(round.cost)})` : `${sold} × ${money(price)}`) + ' = ' + money(cash);
};
