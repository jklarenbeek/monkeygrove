// What a profile keeps of its shops: a fresh shop, and the check that heals an older save.
// state.js of the game needs this on every start, so the rules of the shops (engine.js) and
// their recipes (data.js) stay out of the first download. Import nothing large here.
import { SHOP_IDS, shopById } from './shops.js';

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
