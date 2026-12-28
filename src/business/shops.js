// The bakery and the pizzeria are two SEPARATE shops now (each its own hub build,
// scene, and independent economy) — no longer two wings of one confusing room. A
// shop owns a recipe kind, a disjoint ingredient set, its own starting stock, the
// resident who runs it, and the storefront visuals. Everything shop-specific lives
// here so the engine/scene/controller can stay shop-agnostic and just read SHOPS[id].
export const SHOP_IDS = ['bakery', 'pizzeria'];

// The two shops. Ingredient sets are deliberately disjoint so each shop is a real,
// self-contained economy (its own stock, coins, and upgrades). recipeKind matches
// RECIPES[*].kind. resident is the friend who moves in with the build (island.js);
// their `pet` id reuses an existing creature mesh. Storefront props/queue live on
// the scene ZONES, keyed by the same id.
export const SHOPS = {
  bakery: {
    id: 'bakery',
    recipeKind: 'bakery',
    titleKey: 'business.zone.bakery',
    ingredientIds: ['flour', 'berries', 'milk'],
    startingStock: { flour: 6, berries: 4, milk: 4 },
    resident: { pet: 'piglet', face: '🐷', nameKey: 'npc.bakery' },
  },
  pizzeria: {
    id: 'pizzeria',
    recipeKind: 'pizza',
    titleKey: 'business.zone.pizzeria',
    ingredientIds: ['dough', 'sauce', 'cheese', 'tomato', 'mushroom'],
    startingStock: { dough: 6, sauce: 6, cheese: 6, tomato: 4, mushroom: 4 },
    resident: { pet: 'owl', face: '🦉', nameKey: 'npc.pizzeria' },
  },
};

export const shopById = (id) => SHOPS[id] || SHOPS.bakery;
