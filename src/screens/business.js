// Bakery/pizzeria business overlays: the order card, the prep + payment panels
// (one small view per task mode), stock + upgrades, and the end-of-day summary
// with its shopkeeper-review questions. The view tables here only build prompts +
// choices; grading lives in src/business/engine.js — keep the names of the answers
// in sync with applyPrepAction / applyPaymentAction / applyReviewAction there.
import { behind } from './kitchen.js';
import { open, heading, button, closeButton } from '../ui.js';
import { t } from '../i18n.js';
import { hashString } from '../rng.js';
import { BUSINESS_CUSTOMERS, INGREDIENTS, RECIPES, UPGRADES, shopById } from '../business/data.js';
import { stockPlan } from '../business/engine.js';
import { money } from './business-labels.js';
import { pizzaPrep, pizzaDish } from './pizza.js';
import { reader } from '../reader.js';
import { bakerArt, handmade } from './handmade.js';
import { picture, shown } from './figures.js';
import { gear } from './gear-art.js';
import { shelf } from './pantry.js';
import { handful, purse, tray } from './coins.js';

export { money, businessModeLabel } from './business-labels.js';

export function showBusinessOrder({
  order, customerName, activeTask, bakeStatus = 'raw', onPrep, onPay, onServe, onExit,
  refill, onRefill, onStock, onWalk, onBake,
}) {
  const recipe = RECIPES[order.recipeId];
  const pizza = recipe.kind === 'pizza';
  const discount = order.tasks.find(x => x.mode === 'percentage_discount' && x.businessDone);
  const task = activeTask || order.tasks[0] || { kind: 'done' };
  const canBake = task.kind !== 'prep' && bakeStatus === 'raw';
  // Every step keeps its place on the card. Only the one that is next can be seen and tapped.
  const step = (id, can, action, label) => button('business-' + id, 'green', action, label, { disabled: !can, hidden: !can });
  open(() => [['div', { class: 'business-panel' },
    ['div', { class: 'business-head' },
      heading(t(pizza ? 'business.zone.pizzeria' : 'business.zone.bakery')),
      ['button', { class: 'round-btn', id: 'business-close', 'aria-label': t('nav.close'), on: { click: 'exit' } }, '×']],
    ['div', { class: 'card business-order-card' },
      pizza && ['div', { class: 'pizza-dish', innerHTML: pizzaDish(order) }],
      ['div', { class: 'chip' }, customerName],
      ['h3', {}, `${order.quantity} × ${t(recipe.titleKey)} · ${money(discount?.expected.finalCents ?? order.priceCents)}`],
      giftLine(order), grownLine(order),
      ['div', { class: 'business-bake business-bake-' + bakeStatus, role: 'status' },
        t(task.kind === 'prep' ? 'business.bake.prep_first' : 'business.bake.' + bakeStatus)],
      ['div', { class: 'business-steps' },
        step('restock', refill, 'refill', `📦 ${t('business.refill')} · ${money(refill)}`),
        step('prep', task.kind === 'prep' && !refill, 'prep', `🥣 ${t('business.prep')}`),
        step('bake', canBake, 'bake', `🔥 ${t('business.oven')}`),
        step('pay', task.kind === 'payment' && !canBake, 'pay', `🪙 ${t('business.pay')}`),
        step('serve', task.kind === 'done' && ['ready', 'cooled'].includes(bakeStatus), 'serve', `🛎️ ${t('business.serve')}`),
        button('business-stock', 'soft', 'stock', t('business.stock')),
        button('business-walk', 'soft', 'walk', t('business.walk'))]]]], {
    refill: onRefill, bake: onBake, serve: onServe, stock: onStock, walk: onWalk, exit: onExit,
    prep: () => onPrep?.(task),
    pay: () => onPay?.(task),
  }, { className: 'business-screen' });
}

// Keep number choices in order, but vary where the correct answer sits.
// The same saved question keeps its choices when a child returns.
function choiceValues(answer, id, count = 5, step = 1, limit = Infinity) {
  const offset = Math.min(Math.floor(answer / step), hashString(String(id)) % count);
  const start = Math.min(answer - step * offset, limit - step * (count - 1));
  return Array.from({ length: count }, (_, i) => start + i * step);
}

const uniq = values => [...new Set(values.filter(Boolean))];

// Prep panels — one small view per task mode. `groups` are the choices its math needs:
// the player taps one tile in each group, and that value becomes `field` in the answer.
const PREP_VIEWS = {
  // Halves & quarters: how many equal pieces, and which topping.
  portion_halves_quarters: {
    prompt: ({ expected: e }) => t('business.prep.portion', { n: e.slices, food: t('business.ingredient.' + e.topping).toLowerCase() }),
    groups: (e) => [
      { field: 'slices', tiles: uniq([2, 4, 6, 8, Number(e.slices)]).sort((a, b) => a - b).map(n => [n, n, t('business.prep.pieces')]) },
      { field: 'topping', tiles: uniq(['cheese', 'tomato', e.topping])
        .map(top => [top, { tomato: '🍅', berries: '🫐' }[top] || '🧀', t('business.ingredient.' + top)]) },
    ],
  },

  // Repeated addition: trays × per-tray → total.
  repeated_addition_orders: {
    prompt: ({ expected: e }) => t('business.prep.repeat', { trays: e?.trays ?? 0, perTray: e?.perTray ?? 0 }),
    groups: (e, id) => [{ field: 'total', tiles: choiceValues(e.trays * e.perTray, id).map(n => [n, n, t('business.prep.total')]) }],
  },

  // Measurement: pick the right ingredient and the whole amount to measure.
  recipe_measure_whole: {
    prompt: ({ expected: e }) => t('business.prep.measure', { n: e.amount / 2, food: t('business.ingredient.' + e.ingredient).toLowerCase() }),
    start: e => ({ unit: e.unit }),
    groups: (e, id) => [
      { field: 'ingredient', tiles: (e.ingredient === 'sauce' ? ['cheese', 'sauce', 'tomato'] : uniq(['flour', 'dough', 'milk', e.ingredient]))
        .map(food => [food, { cheese: '🧀', sauce: '🥫', tomato: '🍅' }[food] || '🥣', t('business.ingredient.' + food)]) },
      { field: 'amount', tiles: choiceValues(e.amount, id).map(n => [n, n, t('business.unit.' + (e.unit || 'amount'))]) },
    ],
  },

  // Fraction of a quantity: how many is num/den of the order amount.
  fraction_of_quantity_recipe: {
    prompt: ({ expected: e }) => t('business.prep.fraction', { num: e?.numerator ?? 1, den: e?.denominator ?? 1, of: e?.of ?? 0 }),
    groups: (e, id) => [{ field: 'amount', tiles: choiceValues((e.of || 0) * (e.numerator || 0) / (e.denominator || 1), id, 5, 1, e.of)
      .map(n => [n, n, t('business.prep.total')]) }],
  },

  // Scale the recipe: set each ingredient to base × factor.
  scale_recipe: {
    prompt: ({ expected: e }) => t('business.prep.scale', { factor: e?.factor ?? 1 }),
    start: () => ({ ingredients: {} }),
    groups: ({ base = {}, factor = 1 }, id) => Object.entries(base).map(([food, n]) => ({
      field: food, into: 'ingredients',
      above: ['div', { class: 'business-base' }, t('business.ingredient.' + food) + ' ', ['span', {}, `${n} × ${factor}`]],
      tiles: choiceValues(n * factor, id + food, 3).map(amount => [amount, amount]),
    })),
  },
};

// One task: its own content, then the 💡 hint and the done button. A wrong answer keeps
// the panel open and shows a nudge for this task, so the child can try again in place
// (onSubmit returns { correct }). `view` draws from the answer so far and the nudge.
export function taskScreen({ task, start, view, actions, doneId, doneLabel, onSubmit, onClose, pizza, className = 'business-task', land }) {
  const state = { answer: { ...start }, feedback: '', wrong: false };
  const hint = () => pizza?.hint?.(state.answer) || t('business.hint.' + task.mode);
  open(() => {
    const { above, card, ready = true } = view(state);
    return [land?.(), closeButton('←'), above, ['div', { class: 'card' }, card,
      ['div', { class: 'menu-row' },
        button('business-hint', 'soft', 'hint', '💡', { 'aria-label': t('hud.hint') }),
        button(doneId, 'green', 'done', doneLabel || t('business.done'), { disabled: !ready })]]];
  }, {
    ...actions(state),
    close: onClose,
    hint() { state.feedback = hint(); },
    done() {
      const result = onSubmit?.({ ...state.answer });
      if (!result || result.correct !== false || result.handled) return;
      state.feedback = pizza ? hint() : `${t('business.almost')} ${hint()}`;
      state.wrong = true;
    },
  }, { className });
}

export const nudge = (feedback, role) => ['div', { class: 'business-feedback', role, id: 'business-feedback', hidden: !feedback }, feedback];

// A pizza topped slice by slice, or a tray filled in rows. The answer is the thing they made.
function showHandmade(make, { task, order, onSubmit, onClose }) {
  const pizza = RECIPES[order?.recipeId]?.kind === 'pizza', voice = reader(), e = task.expected;
  let latest = {};
  taskScreen({
    task, start: make.start(e), doneId: 'business-prep-done', pizza: { hint: answer => make.hint(e, answer) },
    land: pizza ? behind.pizzeria : behind.bakery,
    className: 'business-task pizza-task hand-task' + (pizza ? '' : ' baker-task'),
    onClose() { voice?.stop(); onClose(); },
    onSubmit(answer) { voice?.stop(); return onSubmit?.(answer); },
    view: ({ answer, feedback }) => {
      latest = feedback;
      return {
        above: [['button', { class: 'round-btn pizza-read', 'aria-label': t('pizza.read'), hidden: !voice, on: { click: 'read' } }, '🔊'],
          heading(t(RECIPES[order.recipeId].titleKey))],
        card: [['p', { class: 'business-prompt' }, make.prompt(e)], make.view(e, answer), nudge(feedback, 'status')],
        ready: make.ready(answer),
      };
    },
    actions(state) {
      const own = make.actions(state);
      return {
        ...Object.fromEntries(Object.entries(own).map(([id, act]) => [id, value => { act(value); Object.assign(state, { feedback: '', wrong: false }); }])),
        read() { voice.read(make.prompt(e) + (latest ? ' ' + latest : '')); },
      };
    },
  });
}

export function showBusinessPrep({ task, order, onSubmit, onClose }) {
  if (handmade[task?.mode]) return showHandmade(handmade[task.mode], { task, order, onSubmit, onClose });
  const pizza = RECIPES[order?.recipeId]?.kind === 'pizza' && pizzaPrep(task);
  const { prompt, start, groups: choices } = PREP_VIEWS[task?.mode] || PREP_VIEWS.portion_halves_quarters;
  const expected = task.expected || {};
  const groups = choices(expected, task.id);
  const voice = pizza ? reader() : null;
  const part = (answer, { into }) => into ? answer[into] : answer;
  const tile = (answer, group, [value, icon, name]) => {
    const on = part(answer, group)[group.field] === value;
    return ['button', {
      class: on ? 'tile pressable equipped' : 'tile pressable',
      ...group.into ? { 'data-scale-ingredient': group.field, 'data-scale-amount': value } : { ['data-' + group.field]: value },
      'aria-label': name && (typeof icon === 'number' ? `${icon} ${name}` : name),
      'aria-pressed': pizza ? on : undefined,
      on: { click: { action: 'pick', with: [group, value] } },
    }, ['div', { class: 't-icon' }, icon], name && ['div', { class: 't-name' }, name]];
  };
  taskScreen({
    task, start: start?.(expected), doneId: 'business-prep-done', pizza,
    land: pizza ? behind.pizzeria : behind.bakery, className: 'business-task pizza-task' + (pizza ? '' : ' baker-task'),
    onClose() { voice?.stop(); onClose(); },
    onSubmit(answer) { voice?.stop(); return onSubmit?.(answer); },
    view: ({ answer, feedback, wrong }) => ({
      above: [
        pizza && ['button', { class: 'round-btn pizza-read', 'aria-label': t('pizza.read'), hidden: !voice, on: { click: 'read' } }, '🔊'],
        heading(t(pizza ? 'business.zone.pizzeria' : 'business.prep'))],
      card: [
        ['p', { class: 'business-prompt' }, pizza ? pizza.prompt : prompt(task)],
        ['div', { class: 'business-model' },
          pizza?.draw && [pizza.cut ? 'button' : 'div', {
            class: 'pizza-board', innerHTML: pizza.draw(answer),
            ...pizza.cut && { type: 'button', 'aria-label': t('pizza.slice'), on: { click: 'cut' } },
          }],
          !pizza && bakerArt(task, answer) && ['div', { class: 'pizza-board baker-board', innerHTML: bakerArt(task, answer) }],
          nudge(feedback, 'status')],
        ['div', { class: 'business-choices' }, groups.map(group => [group.above,
          ['div', { class: 'business-choice-grid' }, group.tiles.map(choice => tile(answer, group, choice))]])]],
      ready: !pizza || !wrong && groups.every(group => part(answer, group)[group.field] != null),
    }),
    actions(state) {
      const pick = ([group, value]) => {
        part(state.answer, group)[group.field] = value;
        if (pizza) Object.assign(state, { feedback: '', wrong: false });
      };
      return {
        pick,
        // Tapping the pizza itself cuts it into the next number of slices.
        cut() {
          const [slices] = groups, now = slices.tiles.findIndex(([n]) => n === state.answer.slices);
          pick([slices, slices.tiles[(now + 1) % slices.tiles.length][0]]);
        },
        read() { voice.read(pizza.prompt + (state.feedback && ' ' + state.feedback)); },
      };
    },
  });
}

// Payment panels — one small view per task mode, mirroring PREP_VIEWS.
// Euro coins/notes (in cents); any multiple of 5 is composable, which covers every
// recipe price. Used by the make-the-amount panel.
const PAY_COINS = [500, 200, 100, 50, 20, 10, 5];
const prompt = text => ['p', { class: 'business-prompt' }, text];
const amounts = (answer, field, name, values) => ['div', { class: 'business-money-row' }, values.map(cents =>
  button(undefined, answer[field] === cents ? 'soft equipped' : 'soft', { action: 'choose', with: [field, cents] }, money(cents), { [name]: cents }))];

const PAYMENT_VIEWS = {
  // Make the amount: tap coins to build up to the price, with a live running total.
  money_make_amounts: {
    start: () => ({ amountCents: 0 }),
    card: ({ amountCents = 0 }, id, answer, laid) => [
      prompt(t('business.pay.make', { amount: money(amountCents) })),
      ['div', { class: 'business-price' }, t('business.pay.total') + ': ',
        ['span', { id: 'pay-total' }, money(answer.amountCents)], ' / ' + money(amountCents)],
      tray(laid),
      purse(PAY_COINS)],
  },

  // Make change: the customer pays a given amount — how much change comes back?
  decimal_money_change: {
    start: e => ({ paidCents: e.paidCents }),
    card: (e, id, answer) => [
      ['div', { class: 'business-price' }, `${t('business.order')}: ${money((e.paidCents ?? 0) - (e.changeCents ?? 0))}`],
      prompt(t('business.pay.change', { paid: money(e.paidCents ?? 0) })),
      handful(e.paidCents ?? 0),
      amounts(answer, 'changeCents', 'data-change', choiceValues(e.changeCents, id, 5, 50))],
  },

  // Percentage discount: take the percent off and pick the new price.
  percentage_discount: {
    card: (e, id, answer) => [
      prompt(t('business.pay.discount', { percent: e.percent ?? 10, was: money(e.originalCents ?? 0) })),
      amounts(answer, 'finalCents', 'data-final', choiceValues(e.finalCents, id, 5, 50))],
  },
};

export function showBusinessPayment({ task, order, onSubmit, onClose }) {
  const { start, card } = PAYMENT_VIEWS[task?.mode] || PAYMENT_VIEWS.money_make_amounts;
  const customer = BUSINESS_CUSTOMERS[order?.customerId]?.petId, baker = RECIPES[order?.recipeId]?.kind !== 'pizza';
  const expected = task.expected || {}, laid = []; // the coins on the tray; the answer is their sum
  taskScreen({
    task, start: start?.(expected), doneId: 'business-payment-done', land: baker ? behind.bakery : behind.pizzeria, className: 'business-task pizza-task pay-task' + (baker ? ' baker-task' : ''), onSubmit, onClose,
    view: ({ answer, feedback }) => ({
      above: [heading(t('business.pay')), customer && shown(picture(customer), 'pay-guest')],
      card: [card(expected, task.id, answer, laid), nudge(feedback)],
    }),
    actions: ({ answer }) => ({
      add(cents) { laid.push(cents); answer.amountCents += cents; },
      back(cents) { laid.splice(laid.indexOf(cents), 1); answer.amountCents -= cents; },
      empty() { laid.length = 0; answer.amountCents = 0; },
      choose([field, cents]) { answer[field] = cents; },
    }),
  });
}

const giftLine = order => order?.giftCents && ['div', { class: 'shop-gift' },
  '🎁 ' + t('business.gift', { cost: money(order.giftCents) })];
const grownLine = order => order?.grownCents && ['div', { class: 'shop-gift' }, '🚜 ' + t('farm.saved', { cost: money(order.grownCents) })];

const supply = (title, business, rows, actions, toggle) => open(() => [
  behind[business.id === 'pizzeria' ? 'pizzeria' : 'bakery'](),
  closeButton(),
  heading(title),
  ['div', { class: 'shop-switch' },
    ['div', { class: 'chip', role: 'status' }, `${t('business.balance')} · ${money(business.shopCoins)}`],
    toggle],
  ['div', { class: 'card' }, giftLine(business.activeOrder), rows()],
], actions, { className: 'business-supply' + (business.id === 'pizzeria' ? '' : ' bakery') });

// `business` is the live shop. The rows and the balance are read again after each tap.
export function showBusinessStock({ business, shopId, onRestock, onClose, onUpgrades, onFarm }) {
  // Show only THIS shop's (disjoint) ingredient set — the bakery never lists dough.
  const ingredients = shopById(shopId || business.id).ingredientIds.map((id) => INGREDIENTS[id]);
  supply(t('business.stock'), business, () => ingredients.map(({ id, titleKey, unitCostCents }) => {
    const limit = Math.max(1, business.stockLimit || 1), count = business.stock[id] || 0;
    return ['div', { class: 'skill-row pantry' },
      ['div', { class: 's-name' }, t(titleKey), ['br'], ' ' + money(unitCostCents)],
      ['div', { class: 'curriculum-count' }, `${count}/${limit}`, business.farmed?.[id] > 0 && ['span', { role: 'img', 'aria-label': ' ' + t('farm.grown', { n: business.farmed[id] }) }, ` 🌱${business.farmed[id]}`]],
      button(undefined, 'soft', { action: 'restock', with: id }, t('business.restock'), { 'data-restock': id }), shelf(id, count, limit, ingredients.length > 3)];
  }).concat(onFarm ? [button('business-farm', 'soft', 'farm', '🚜 ' + t('farm.title'))] : []), { close: onClose, restock: id => onRestock?.(id), tools: onUpgrades, farm: onFarm },
  onUpgrades && button('business-tools', 'green', 'tools', '🛠️ ' + t('business.upgrades')));
}

function investments(business) {
  const plan = stockPlan(business), order = business.activeOrder;
  const rows = Object.values(UPGRADES).map(({ id, titleKey, priceCents }) => {
    const owned = business.upgrades.includes(id), left = business.shopCoins - priceCents;
    const short = left >= 0 && plan && left < plan.cost;
    return ['div', { class: 'shop-tool' }, shown(gear(id), 'shop-gear' + (owned ? ' owned' : '')),
      ['div', {}, ['strong', {}, t(titleKey)],
        ['div', {}, t('business.effect.' + id)],
        !owned && ['b', { class: short ? 'shop-short' : '' }, left < 0
          ? t('business.need', { cost: money(-left) })
          : t('business.left', { cost: money(left) }) + (short ? ' · ' + t('business.stock_short') : '')]],
      owned ? ['strong', {}, '✓ ' + t('business.owned')]
        : button(undefined, left < 0 ? 'soft' : 'green', { action: 'buy', with: id },
          t('business.buy') + ' ' + money(priceCents), { 'data-upgrade': id, disabled: left < 0 })];
  });
  return [plan && ['div', { class: 'shop-plan' },
    t(plan.repeat ? 'business.repeat' : 'business.order') + ' · ' + order.quantity + ' × ' + t(RECIPES[order.recipeId].titleKey),
    ['div', {}, t('business.refill') + ' · ' + money(plan.cost)]], ...rows];
}

export function showBusinessUpgrades({ business, onBuy, onClose, onStock }) {
  supply(t('business.upgrades'), business, () => investments(business),
    { close: onClose, buy: id => onBuy?.(id), stock: onStock },
    onStock && button('business-shelves', 'soft', 'stock', '📦 ' + t('business.stock')));
}
