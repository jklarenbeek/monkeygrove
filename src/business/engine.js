import { Rng } from '../rng.js';
import { BALANCE } from '../config.js';
import { getPack } from '../curriculum/index.js';
import { curriculumStage } from '../curriculum/placement.js';
import {
  BUSINESS_MODES,
  CUSTOMER_IDS,
  INGREDIENTS,
  RECIPES,
  SHOP_IDS,
  UPGRADES,
  recipesForShop,
  shopById,
} from './data.js';

const STAGE_ORDER = {
  grade_1: 1,
  grade_2: 2,
  grade_3: 3,
  grade_4: 4,
  grade_5: 5,
  grade_6: 6,
  grade_7: 7,
  grade_8: 8,
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

// One shop's independent economy: coins, stock, upgrades, day, and progress. `id`
// tells the order/recipe logic which shop this is (which recipes it sells, which
// ingredients it stocks). Starting stock is that shop's disjoint ingredient set.
export function createShopState(shopId = 'bakery') {
  const shop = shopById(shopId);
  return {
    id: shop.id,
    level: 1,
    shopCoins: 0,
    stock: { ...shop.startingStock },
    stockLimit: 12,
    upgrades: [],
    currentDay: 1,
    activeOrder: null,
    queue: [],
    progress: {},
    day: freshBusinessDay(),
    history: [],
  };
}

// The whole business is now a container of independent shops, one per SHOP_IDS.
export function createBusinessState() {
  const shops = {};
  for (const id of SHOP_IDS) shops[id] = createShopState(id);
  return shops;
}

export function freshBusinessDay() {
  return {
    ordersServed: 0,
    revenueCents: 0,
    costCents: 0,
    profitCents: 0,
    wasteCents: 0,
    demand: {},
  };
}

// Heal one shop's state additively against a fresh shop of the same id.
function ensureShopState(shop, shopId) {
  const ref = createShopState(shopId);
  if (!shop || typeof shop !== 'object') return ref;
  shop.id = shopId;
  for (const [key, value] of Object.entries(ref)) {
    if (shop[key] === undefined) shop[key] = clone(value);
  }
  if (!shop.stock || typeof shop.stock !== 'object') shop.stock = { ...ref.stock };
  for (const [key, value] of Object.entries(ref.stock)) {
    if (shop.stock[key] === undefined) shop.stock[key] = value;
  }
  if (!shop.day || typeof shop.day !== 'object') shop.day = freshBusinessDay();
  const dayRef = freshBusinessDay();
  for (const [key, value] of Object.entries(dayRef)) {
    if (shop.day[key] === undefined) shop.day[key] = clone(value);
  }
  if (!shop.day.demand || typeof shop.day.demand !== 'object' || Array.isArray(shop.day.demand)) {
    shop.day.demand = {};
  }
  if (!shop.progress || typeof shop.progress !== 'object') shop.progress = {};
  if (!Array.isArray(shop.upgrades)) shop.upgrades = [];
  if (!Array.isArray(shop.queue)) shop.queue = [];
  if (!Array.isArray(shop.history)) shop.history = [];
  // Never more home-grown packs than there are on the shelf.
  if (shop.farmed) shop.farmed = Object.fromEntries(Object.entries(shop.farmed)
    .filter(([id, n]) => ref.stock[id] !== undefined && Number.isSafeInteger(n) && n > 0)
    .map(([id, n]) => [id, Math.min(n, shop.stock[id])]));
  return shop;
}

// Ensure the whole business container exists and both shops are healed. Returns the
// { bakery, pizzeria } container. A pre-split flat save is wrapped by migrate() (v2->v3)
// before this runs, so here we only ever see the container shape.
export function ensureBusinessState(profile) {
  if (!profile.business || typeof profile.business !== 'object' || Array.isArray(profile.business)) {
    profile.business = createBusinessState();
  }
  for (const id of SHOP_IDS) {
    profile.business[id] = ensureShopState(profile.business[id], id);
  }
  return profile.business;
}

// One shop's healed state by id — the everyday accessor the controller uses.
export function ensureShop(profile, shopId = 'bakery') {
  return ensureBusinessState(profile)[shopId] || ensureBusinessState(profile).bakery;
}

function stageOrder(stageId) {
  return STAGE_ORDER[stageId] ?? 4;
}

function allowedRecipes(curriculum, shopId) {
  const order = stageOrder(curriculumStage(curriculum));
  return recipesForShop(shopId).filter((recipe) => recipe.stages.some((stage) => stageOrder(stage) <= order));
}

function allowedModes(curriculum) {
  const order = stageOrder(curriculumStage(curriculum));
  const pack = getPack(curriculum?.packId);
  return Object.values(BUSINESS_MODES).filter(mode => {
    if (!pack.locale) return stageOrder(mode.minStage) <= order;
    const objective = pack.objectives.find(o => o.businessModes?.includes(mode.id));
    return objective && stageOrder(objective.stage) <= order;
  });
}

function recipeCostCents(recipe, quantity = 1) {
  return Object.entries(recipe.ingredients)
    .reduce((sum, [id, n]) => sum + (INGREDIENTS[id].unitCostCents * n * quantity), 0);
}

function hasStock(state, recipe, quantity = 1) {
  return Object.entries(recipe.ingredients)
    .every(([id, n]) => (state.stock[id] ?? 0) >= n * quantity);
}

// A restock is paid for at the shelf. Reimburse that part of the recipe
// on sale so it doesn't come out of the till twice.
// What Tuk's farm brought is used first and costs nothing.
function consumeStock(state, recipe, quantity = 1, gifts = {}) {
  let prepaid = 0, grown = 0;
  for (const [id, n] of Object.entries(recipe.ingredients)) {
    const used = n * quantity;
    // The crate belongs to this order. A later paid pack stays on the shelf.
    const own = Math.min(used - (gifts[id] || 0), state.farmed?.[id] || 0);
    if (own) {
      state.farmed[id] -= own;
      grown += own * INGREDIENTS[id].unitCostCents;
    }
    const paid = Math.min(used - own - (gifts[id] || 0), state.bought?.[id] || 0);
    state.stock[id] -= used;
    if (paid) {
      state.bought[id] -= paid;
      prepaid += paid * INGREDIENTS[id].unitCostCents;
    }
  }
  return { prepaid, grown };
}

function shortfallCostCents(state, recipe, quantity = 1) {
  return Object.entries(recipe.ingredients).reduce((sum, [id, n]) => {
    const missing = Math.max(0, n * quantity - (state.stock[id] ?? 0));
    return sum + missing * INGREDIENTS[id].unitCostCents;
  }, 0);
}

// An order is completable if its ingredients are in stock now, or the shop has
// enough coins to restock the shortfall.
// How long a dish bakes. One oven = BALANCE.bakeMs; each extra oven (the
// extra_oven upgrade bumps state.ovenSlots) bakes proportionally faster.
export function bakeDurationMs(state) {
  return Math.round(BALANCE.bakeMs / Math.max(1, state.ovenSlots || 1));
}

export function orderIsMakeable(state, order) {
  const recipe = RECIPES[order.recipeId];
  if (!recipe) return false;
  return order.tasks?.some(t => t.stockConsumed) || hasStock(state, recipe, order.quantity)
    || state.shopCoins >= shortfallCostCents(state, recipe, order.quantity);
}

// Anti-soft-lock floor: a child must never face an order they can neither make
// nor afford to restock. In that corner case the supplier tops up the shortfall
// for free (order.supplied flags it for a friendly message). Returns true if it
// stepped in.
export function ensureOrderMakeable(state, order) {
  const recipe = RECIPES[order.recipeId];
  if (!recipe || orderIsMakeable(state, order)) return false;
  order.gifts = {};
  order.giftCents = shortfallCostCents(state, recipe, order.quantity);
  order.costCents -= order.giftCents;
  for (const [id, n] of Object.entries(recipe.ingredients)) {
    const need = n * order.quantity;
    const missing = need - (state.stock[id] ?? 0);
    if (missing > 0) {
      order.gifts[id] = missing;
      state.stock[id] = need;
    }
  }
  order.supplied = true;
  return true;
}

// The order card offers exactly the missing quantities, even on a saved order.
export function refillCost(state, order) {
  return order.tasks.some(t => t.stockConsumed) ? 0
    : shortfallCostCents(state, RECIPES[order.recipeId], order.quantity);
}

// Price the ingredients still missing for this batch. If already covered,
// show what repeating the same batch would cost at today's shelf prices.
export function stockPlan(state) {
  const order = state.activeOrder;
  if (!order) return null;
  const recipe = RECIPES[order.recipeId], needed = refillCost(state, order);
  const batches = order.tasks.some(t => t.stockConsumed) ? 1 : 2;
  return { repeat: !needed, cost: needed || shortfallCostCents(state, recipe, batches * order.quantity) };
}

export function ordersPerDay(state) {
  return BALANCE.businessOrdersPerDay + (state.upgrades.includes('bright_sign') ? UPGRADES.bright_sign.effect.demandBonus : 0);
}

export function refillOrder(state, order) {
  if (state.activeOrder !== order || ensureOrderMakeable(state, order)) return;
  if (!refillCost(state, order)) return;
  for (const [id, n] of Object.entries(RECIPES[order.recipeId].ingredients)) {
    const missing = n * order.quantity - (state.stock[id] ?? 0);
    if (missing > 0) restockIngredient(state, id, missing);
  }
}

// Pantry units are packs. On the pizza board children measure what is
// inside each pack, e.g. two spoonfuls of sauce from one jar.
// What goes on a party pizza, as shares of all slices. Later years cut smaller and mix more.
const mixes = {
  4: [[2, 0], [0, 2], [1, 0], [2, 1], [1, 2], [1, 1]],
  8: [[4, 2], [2, 4], [2, 2], [4, 1], [1, 4], [3, 2], [6, 1], [2, 1]],
};
const trays = [[6, 8, 10, 12], [12, 16, 18, 20, 24], [24, 28, 30, 36, 40, 42, 48]];
const made = {
  topping_fractions(order, rng, stage, last) {
    const slices = stage >= 6 ? 8 : 4;
    const [tomato, mushroom] = rng.pick(mixes[slices].filter(mix => mix.join() !== last));
    return { slices, parts: { tomato, mushroom, cheese: slices - tomato - mushroom }, percent: stage >= 7 && !(tomato % 2 || mushroom % 2) };
  },
  tray_array: (order, rng, stage, last) => ({ total: rng.pick(trays[stage >= 7 ? 2 : stage >= 5 ? 1 : 0].filter(n => String(n) !== last)) }),
};

function taskForMode(mode, order, rng, history = [], stage = 4) {
  if (made[mode.id]) {
    const last = history.slice().reverse().find(row => row.prep === mode.id)?.made;
    return { id: `${order.id}:prep:${mode.id}`, kind: 'prep', mode: mode.id, objectiveId: mode.objectiveId,
      expected: made[mode.id](order, rng, stage, last) };
  }
  const pizza = RECIPES[order.recipeId].kind === 'pizza';
  const previous = pizza && history.slice().reverse().find(row => row.prep === mode.id)?.portion;
  const varied = choices => rng.pick(choices.filter(n => n !== previous));
  if (mode.id === 'portion_halves_quarters') {
    return {
      id: `${order.id}:prep:portion`,
      kind: 'prep',
      mode: mode.id,
      objectiveId: mode.objectiveId,
      expected: { slices: varied([2, 4]), topping: order.recipeId === 'berry_tart' ? 'berries' : order.recipeId.includes('tomato') ? 'tomato' : 'cheese' },
    };
  }
  if (mode.id === 'repeated_addition_orders') {
    return {
      id: `${order.id}:prep:repeat`,
      kind: 'prep',
      mode: mode.id,
      objectiveId: mode.objectiveId,
      expected: { trays: pizza ? rng.pick([2, 4]) : Math.max(2, order.quantity), perTray: varied([2, 3, 4, 5]) },
    };
  }
  if (mode.id === 'recipe_measure_whole') {
    return {
      id: `${order.id}:prep:measure`,
      kind: 'prep',
      mode: mode.id,
      objectiveId: mode.objectiveId,
      expected: pizza ? { ingredient: 'sauce', amount: order.quantity * 2, unit: 'spoons' }
        : { ingredient: 'flour', amount: order.quantity * 2, unit: 'cups' },
    };
  }
  if (mode.id === 'fraction_of_quantity_recipe') {
    const quarters = pizza ? varied([1, 2, 3]) : 2;
    return {
      id: `${order.id}:prep:fraction`,
      kind: 'prep',
      mode: mode.id,
      objectiveId: mode.objectiveId,
      expected: { numerator: quarters === 2 ? 1 : quarters, denominator: quarters === 2 ? 2 : 4, of: order.quantity * 8 },
    };
  }
  if (mode.id === 'scale_recipe') {
    return {
      id: `${order.id}:prep:scale`,
      kind: 'prep',
      mode: mode.id,
      objectiveId: mode.objectiveId,
      expected: { factor: order.quantity, base: pizza
        ? { ...RECIPES[order.recipeId].ingredients, sauce: 2, cheese: 3 }
        : RECIPES[order.recipeId].ingredients },
    };
  }
  if (mode.id === 'percentage_discount') {
    const discountCents = Math.round(order.priceCents * 0.1);
    return {
      id: `${order.id}:pay:discount`,
      kind: 'payment',
      mode: mode.id,
      objectiveId: mode.objectiveId,
      expected: { originalCents: order.priceCents, percent: 10, finalCents: order.priceCents - discountCents },
    };
  }
  if (mode.id === 'decimal_money_change') {
    const paidCents = Math.ceil(order.priceCents / 500) * 500 || 500;
    return {
      id: `${order.id}:pay:change`,
      kind: 'payment',
      mode: mode.id,
      objectiveId: mode.objectiveId,
      expected: { paidCents, changeCents: paidCents - order.priceCents },
    };
  }
  return {
    id: `${order.id}:pay:make`,
    kind: 'payment',
    mode: 'money_make_amounts',
    objectiveId: BUSINESS_MODES.money_make_amounts.objectiveId,
    expected: { amountCents: order.priceCents },
  };
}

export function nextBusinessOrder(state, curriculum, opts = {}) {
  const rng = opts.rng ?? {
    pick: (xs) => xs[Math.floor(Math.random() * xs.length)],
    int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
  };
  const shopId = opts.shopId || state.id || 'bakery';
  const stage = stageOrder(curriculumStage(curriculum));
  const previous = state.history.at(-1);
  const quantity = stage >= 7 ? rng.pick([1, 2, 3]) : stage >= 5 ? rng.pick([1, 2])
    : previous?.quantity === 1 ? 2 : 1;
  const allowed = allowedRecipes(curriculum, shopId);
  // A shop always has something to sell: if the child's stage predates every recipe
  // of this kind, fall back to the shop's earliest recipe (gentle, never an empty shop).
  const pool = allowed.length ? allowed : recipesForShop(shopId);
  const stocked = pool.filter((recipe) => hasStock(state, recipe, quantity));
  const recipes = stocked.length ? stocked : pool;
  const fresh = recipes.filter(r => r.basePriceCents * quantity !== previous?.priceCents && !(r.make && r.make === previous?.prep));
  // Olli's first order is one pizza to share, so a new helper learns to cut before anything else.
  const plain = shopId === 'pizzeria' && !previous ? recipes.filter(r => !r.make) : recipes;
  const choice = plain.filter(r => fresh.includes(r));
  const recipe = rng.pick(choice.length ? choice : plain.length ? plain : recipes);
  const order = {
    id: `biz-${Date.now().toString(36)}-${Math.floor(Math.random() * 10000).toString(36)}`,
    customerId: rng.pick(shopId === 'pizzeria' ? CUSTOMER_IDS.filter(id => id !== 'owl') : CUSTOMER_IDS),
    recipeId: recipe.id,
    quantity,
    priceCents: recipe.basePriceCents * quantity,
    costCents: recipeCostCents(recipe, quantity),
    tasks: [],
    supplied: false,
  };
  const modes = allowedModes(curriculum);
  const pizza = shopId === 'pizzeria';
  const prepModes = modes.filter(mode => mode.kind === 'prep'
    && !made[mode.id] && !(pizza && quantity === 1 && mode.id === 'scale_recipe'));
  // Avoid half-cent answers when finding 10% of a price.
  const paymentModes = modes.filter((mode) => mode.kind === 'payment'
    && (mode.id !== 'percentage_discount' || order.priceCents % 10 === 0));
  // Rotate through eligible skills before repeating the same exercise.
  const nextMode = (pool, field, fallback) => {
    if (pool.length < 2) return pool[0] || fallback;
    const recent = state.history.slice(1 - pool.length).map(row => row[field]);
    const choices = pool.filter(mode => !recent.includes(mode.id));
    return rng.pick(choices.length ? choices : pool);
  };
  const firstCut = BUSINESS_MODES.portion_halves_quarters;
  // Some recipes are made in their own way. The very first pizza is for sharing.
  const own = modes.find(mode => mode.id === recipe.make);
  const prep = own || (pizza && !previous ? firstCut : nextMode(prepModes, 'prep', firstCut));
  order.tasks.push(taskForMode(prep, order, rng, state.history, stage));
  order.tasks.push(taskForMode(nextMode(paymentModes, 'payment', BUSINESS_MODES.money_make_amounts), order, rng));
  // Stock / upgrade / summary modes are not order steps — they surface as the
  // end-of-day shopkeeper review (see nextBusinessReview). An order only ever
  // carries the prep + payment steps the serve flow can actually complete.
  ensureOrderMakeable(state, order); // never hand out an order a broke child can't make
  return order;
}

// Classify a wrong business answer into the same misconception vocabulary the four
// worlds use (SUPER_PROMPT Phase 5: the business world diagnoses, it doesn't just check
// totals). The shop is decimals/%/scale you can *touch*; a miss here names the exact
// intuition that failed, so the helper can explain it like Mimi does in the chambers.
export function classifyBusinessMiss(mode, expected = {}, action = {}) {
  const num = (v) => Number(v);
  if (mode === 'percentage_discount') {
    // returned the full price (forgot the discount) or just the discount itself —
    // both are the "part vs whole" confusion.
    if (num(action.finalCents) === expected.originalCents) return 'whole_number_bias';
    if (num(action.finalCents) === expected.originalCents - expected.finalCents) return 'whole_number_bias';
    return 'near_miss';
  }
  if (mode === 'decimal_money_change') {
    const exp = expected.changeCents;
    const got = num(action.changeCents);
    // change off by a power of ten — the comma slipped a place.
    if (got === exp * 10 || got === exp * 100 || got === Math.round(exp / 10)) return 'comma_misalign';
    return 'near_miss';
  }
  if (mode === 'scale_recipe') {
    const base = expected.base || {};
    // every ingredient left at the base amount — forgot to multiply by the factor.
    const leftAtBase = Object.keys(base).length
      && Object.entries(base).every(([id, n]) => num(action.ingredients?.[id]) === n);
    return leftAtBase ? 'whole_number_bias' : 'near_miss';
  }
  if (mode === 'fraction_of_quantity_recipe') {
    if (num(action.amount) === expected.of) return 'whole_number_bias'; // used the whole, not the part
    return 'near_miss';
  }
  return 'near_miss';
}

export function applyPrepAction(state, order, task, action) {
  const recipe = RECIPES[order.recipeId];
  let correct = false;
  if (task.mode === 'portion_halves_quarters') {
    correct = Number(action.slices) === task.expected.slices && String(action.topping) === task.expected.topping;
  } else if (task.mode === 'repeated_addition_orders') {
    correct = Number(action.total) === task.expected.trays * task.expected.perTray;
  } else if (task.mode === 'topping_fractions') {
    const { slices, parts } = task.expected, layout = Array.isArray(action.layout) ? action.layout : [];
    correct = layout.length === slices && Object.entries(parts).every(([food, n]) => layout.filter(x => x === food).length === n);
  } else if (task.mode === 'tray_array') {
    // Every equal arrangement counts: 3 rows of 4 and 4 rows of 3 are both twelve.
    const rows = Number(action.rows), inRow = Number(action.inRow);
    correct = Number.isInteger(rows) && Number.isInteger(inRow) && rows >= 2 && inRow >= 2 && rows * inRow === task.expected.total;
  } else if (task.mode === 'recipe_measure_whole') {
    correct = String(action.ingredient) === task.expected.ingredient
      && Number(action.amount) === task.expected.amount
      && String(action.unit) === task.expected.unit;
  } else if (task.mode === 'fraction_of_quantity_recipe') {
    correct = Number(action.amount) === (task.expected.of * task.expected.numerator) / task.expected.denominator;
  } else if (task.mode === 'scale_recipe') {
    correct = Object.entries(task.expected.base)
      .every(([id, n]) => Number(action.ingredients?.[id]) === n * task.expected.factor);
  }
  if (correct && !task.stockConsumed) {
    if (!hasStock(state, recipe, order.quantity)) {
      return { correct: false, taskId: task.id, reason: 'stock' };
    }
    const { prepaid, grown } = consumeStock(state, recipe, order.quantity, order.gifts);
    order.prepaidCents = prepaid;
    if (grown) {
      order.grownCents = grown;
      order.costCents -= grown;
    }
    task.stockConsumed = true;
  }
  const tag = correct ? 'correct' : classifyBusinessMiss(task.mode, task.expected, action);
  return recordBusinessAttempt(state, task.mode, correct, { taskId: task.id, tag });
}

export function applyPaymentAction(state, order, task, action) {
  let correct = false;
  if (task.mode === 'money_make_amounts') correct = Number(action.amountCents) === task.expected.amountCents;
  else if (task.mode === 'decimal_money_change') {
    correct = Number(action.paidCents) === task.expected.paidCents
      && Number(action.changeCents) === task.expected.changeCents;
  } else if (task.mode === 'percentage_discount') {
    correct = Number(action.finalCents) === task.expected.finalCents;
  }
  const tag = correct ? 'correct' : classifyBusinessMiss(task.mode, task.expected, action);
  return recordBusinessAttempt(state, task.mode, correct, { taskId: task.id, tag });
}

// ---------------------------------------------------------------------------
// End-of-day shopkeeper review — the non-order math modes (stock / upgrade /
// summary) surface here as quick questions about the day the child just played.
// Pure data + math; the day-summary screen renders them (screens.js
// REVIEW_VIEWS) and grades each via applyReviewAction.
// ---------------------------------------------------------------------------

const REVIEW_KINDS = ['stock', 'upgrade', 'summary'];

function reviewModes(curriculum) {
  return allowedModes(curriculum).filter(mode => REVIEW_KINDS.includes(mode.kind));
}

function uniq(values) {
  return [...new Set(values)];
}

// Seeded shuffle via the shared Rng (rng.shuffle) so review-question option order
// stays reproducible from the day seed — not a second hand-rolled Fisher–Yates that
// could silently drift from rng.js.
const shuffle = (values, rng) => rng.shuffle(values);

function reviewTaskForMode(mode, day, rng, shopId) {
  const base = { id: `review:${mode.id}`, kind: 'review', mode: mode.id, objectiveId: mode.objectiveId };
  if (mode.id === 'profit_margin') {
    if (!day.ordersServed) return null; // no numbers to reflect on yet
    const revenueCents = day.revenueCents || 0;
    const costCents = day.costCents || 0;
    const answer = Math.max(0, revenueCents - costCents);
    const options = uniq([answer, answer + 100, Math.max(0, answer - 100), answer + 50])
      .filter((c) => c >= 0).slice(0, 4);
    return { ...base, revenueCents, costCents, answer, options: shuffle(options, rng) };
  }
  if (mode.id === 'demand_chart') {
    const sold = Object.entries(day.demand || {}).sort((a, b) => b[1] - a[1]);
    if (!sold.length) return null;
    const answer = sold[0][1] === sold[1]?.[1] ? 'tie' : sold[0][0];
    const options = uniq([...sold.map(([id]) => id), ...recipesForShop(shopId).map(r => r.id), 'tie']);
    return { ...base, counts: { ...day.demand }, answer, options: shuffle(options, rng) };
  }
  if (mode.id === 'unit_conversion_stock') {
    const kg = rng.int(1, 5);
    const answer = kg * 1000; // kg -> g
    const options = uniq([answer, kg * 100, answer + 1000, kg * 10000]).slice(0, 4);
    return { ...base, shopId, kg, answer, options: shuffle(options, rng) };
  }
  if (mode.id === 'price_compare') {
    const a = { count: rng.int(2, 5), cents: 0 };
    const b = { count: rng.int(2, 5), cents: 0 };
    a.cents = a.count * rng.pick([40, 50, 60]);
    b.cents = b.count * rng.pick([30, 45, 70]);
    if (a.cents / a.count === b.cents / b.count) b.cents += b.count * 10; // keep a winner
    const answer = a.cents / a.count <= b.cents / b.count ? 'A' : 'B';
    return { ...base, a, b, answer, options: ['A', 'B'] };
  }
  return null;
}

export function nextBusinessReview(state, curriculum, opts = {}) {
  const rng = opts.rng ?? new Rng(`review:${state.id}:${state.currentDay}`);
  const day = state.day || freshBusinessDay();
  return reviewModes(curriculum)
    .map((mode) => reviewTaskForMode(mode, day, rng, state.id))
    .filter(Boolean);
}

export function applyReviewAction(state, task, value) {
  const correct = String(value) === String(task.answer);
  return recordBusinessAttempt(state, task.mode, correct, { taskId: task.id });
}

export function recordBusinessAttempt(state, mode, correct, extra = {}) {
  if (!state.progress[mode]) state.progress[mode] = { attempts: 0, correct: 0 };
  state.progress[mode].attempts += 1;
  if (correct) state.progress[mode].correct += 1;
  return { mode, correct, recorded: true, ...extra };
}

export function completeOrder(state, order, result = {}) {
  for (const attempt of result.attempts || []) {
    if (attempt.recorded === true && attempt.mode) continue;
    const task = order.tasks.find((item) => item.id === attempt.taskId);
    if (task) recordBusinessAttempt(state, task.mode, !!attempt.correct, { taskId: task.id });
  }
  // A fresh-serve tip (result.tipCents) is pure upside — extra revenue the customer
  // leaves for a dish served while golden. It's never negative, so a late serve simply
  // earns the base profit with no tip (see BusinessController.serveBusinessOrder).
  const tip = Math.max(0, Math.round(result.tipCents || 0));
  const priceCents = order.tasks.find(t => t.mode === 'percentage_discount')?.expected?.finalCents ?? order.priceCents;
  const profit = Math.max(0, priceCents - order.costCents) + tip;
  state.shopCoins += profit + (order.prepaidCents || 0);
  state.day.ordersServed += 1;
  state.day.revenueCents += priceCents + tip;
  state.day.costCents += order.costCents;
  state.day.profitCents += profit;
  state.day.demand[order.recipeId] = (state.day.demand[order.recipeId] || 0) + order.quantity;
  const prep = order.tasks.find(t => t.kind === 'prep');
  const e = prep?.expected;
  const portion = e?.slices ?? e?.perTray ?? (e?.denominator && e.numerator * 4 / e.denominator);
  state.history.push({
    id: order.id,
    recipeId: order.recipeId,
    customerId: order.customerId,
    quantity: order.quantity,
    prep: prep?.mode,
    ...(state.id === 'pizzeria' && portion ? { portion } : {}),
    ...(e?.parts ? { made: [e.parts.tomato, e.parts.mushroom].join() } : prep?.mode === 'tray_array' ? { made: String(e.total) } : {}),
    payment: order.tasks.find(t => t.kind === 'payment')?.mode,
    priceCents,
    costCents: order.costCents,
    profitCents: profit,
    tipCents: tip,
    t: Date.now(),
  });
  state.history = state.history.slice(-40);
  state.activeOrder = null;
  return { profitCents: profit, tipCents: tip, shopCoins: state.shopCoins };
}

export function restockIngredient(state, ingredientId, units) {
  const ingredient = INGREDIENTS[ingredientId];
  if (!ingredient || units <= 0) return { ok: false, reason: 'unknown' };
  const room = Math.max(0, state.stockLimit - (state.stock[ingredientId] ?? 0));
  if (room <= 0) return { ok: false, reason: 'full' };
  const affordable = Math.floor(state.shopCoins / ingredient.unitCostCents);
  const bought = Math.min(room, units, affordable);
  if (bought <= 0) return { ok: false, reason: 'price' };
  const spent = ingredient.unitCostCents * bought;
  state.shopCoins -= spent;
  state.bought ??= {};
  state.bought[ingredientId] = (state.bought[ingredientId] || 0) + bought;
  state.stock[ingredientId] = (state.stock[ingredientId] ?? 0) + bought;
  return { ok: true, bought, costCents: spent };
}

export function buyUpgrade(state, upgradeId) {
  const upgrade = UPGRADES[upgradeId];
  if (!upgrade || state.upgrades.includes(upgradeId)) return { ok: false, reason: 'unknown' };
  if (state.shopCoins < upgrade.priceCents) return { ok: false, reason: 'price' };
  state.shopCoins -= upgrade.priceCents;
  state.upgrades.push(upgradeId);
  if (upgrade.effect.stockLimit) state.stockLimit += upgrade.effect.stockLimit;
  if (upgrade.effect.ovenSlots) state.ovenSlots = (state.ovenSlots || 1) + upgrade.effect.ovenSlots;
  if (upgrade.effect.demandBonus) state.demandBonus = (state.demandBonus || 0) + upgrade.effect.demandBonus;
  return { ok: true, upgrade };
}

export function dailyBusinessReport(state) {
  const modes = {};
  for (const mode of Object.keys(BUSINESS_MODES)) {
    const stats = state.progress?.[mode] ?? { attempts: 0, correct: 0 };
    const rate = stats.attempts ? stats.correct / stats.attempts : 0;
    modes[mode] = {
      ...stats,
      rate,
      coverage: stats.correct >= 3 && rate >= 0.8 ? 'covered' : stats.attempts > 0 ? 'partial' : 'playable',
    };
  }
  const topRecipes = Object.entries(state.day?.demand || {})
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);
  return {
    ordersServed: state.day?.ordersServed ?? 0,
    revenueCents: state.day?.revenueCents ?? 0,
    costCents: state.day?.costCents ?? 0,
    profitCents: state.day?.profitCents ?? 0,
    topRecipes,
    modes,
  };
}

// Parent-facing coverage spans BOTH shops: a money/measurement/fraction objective is
// practiced wherever the child ran it. Merge each shop's per-mode attempts and recompute
// coverage on the totals, so the dashboard reads one honest picture across the business.
export function aggregateBusinessReport(profile) {
  const shops = ensureBusinessState(profile);
  const modes = {};
  for (const mode of Object.keys(BUSINESS_MODES)) modes[mode] = { attempts: 0, correct: 0 };
  const totals = { ordersServed: 0, revenueCents: 0, costCents: 0, profitCents: 0 };
  // Per-shop lines for the parent dashboard: the merged `modes` still drive curriculum
  // coverage (a money/fraction objective is practiced wherever the child ran it), but
  // parents also get a bakery-vs-pizzeria breakdown of orders/profit and each shop's day.
  const perShop = {};
  for (const [shopId, shop] of Object.entries(shops)) {
    perShop[shopId] = {
      ordersServed: shop.day?.ordersServed ?? 0,
      revenueCents: shop.day?.revenueCents ?? 0,
      costCents: shop.day?.costCents ?? 0,
      profitCents: shop.day?.profitCents ?? 0,
      shopCoins: shop.shopCoins ?? 0,
      currentDay: shop.currentDay ?? 1,
    };
    totals.ordersServed += shop.day?.ordersServed ?? 0;
    totals.revenueCents += shop.day?.revenueCents ?? 0;
    totals.costCents += shop.day?.costCents ?? 0;
    totals.profitCents += shop.day?.profitCents ?? 0;
    for (const mode of Object.keys(BUSINESS_MODES)) {
      const stats = shop.progress?.[mode];
      if (!stats) continue;
      modes[mode].attempts += stats.attempts || 0;
      modes[mode].correct += stats.correct || 0;
    }
  }
  // Practice on the farm counts as well. Its fields belong to no till.
  for (const [mode, stats] of Object.entries(profile.farm?.progress || {})) {
    if (!modes[mode]) continue;
    modes[mode].attempts += stats.attempts || 0;
    modes[mode].correct += stats.correct || 0;
  }
  for (const mode of Object.keys(modes)) {
    const stats = modes[mode];
    stats.rate = stats.attempts ? stats.correct / stats.attempts : 0;
    stats.coverage = stats.correct >= 3 && stats.rate >= 0.8 ? 'covered'
      : stats.attempts > 0 ? 'partial' : 'playable';
  }
  return { ...totals, modes, shops: perShop };
}
