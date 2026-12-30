import { RECIPES, shopForRecipe } from '../business/data.js';
import { spread } from '../math/spread.js';
import { dealRound } from '../math/trail.js';
import { Rng } from '../rng.js';

// Each practice shift has its own float. Use the neighbours' menu prices
// without drawing on a player's bakery or pizzeria supplies.
export const floatCents = 1500;
const products = ['flatbread', 'margherita'];

export function counterRound(profile, base) {
  return dealRound(profile, 'counter', 0, base, (level, turn) => {
    const rng = new Rng('counter:' + turn);
    const offers = products.map(id => {
      const { titleKey, basePriceCents: cost } = RECIPES[id];
      return { titleKey, shop: shopForRecipe(id), cost, price: cost + rng.pick([100, 150, 200]), demand: rng.int(1, 3) };
    });
    return { offers, level, turn, count: [0, 0, 0, 0] };
  }, b => b.offers.map(o => [o.demand, o.price]));
}

export function counterSale(b, units) {
  const offer = b.offers[b.source];
  if (!offer || ![1, 2, 3].includes(units)) return null;
  const spent = units * offer.cost;
  if (spent > floatCents) return null;
  const sold = Math.min(offer.demand, units), gift = units - sold;
  const revenue = sold * offer.price, profit = revenue - spent, balance = floatCents + profit;
  const answer = [sold, revenue, balance][b.level];
  const rng = new Rng(`sale:${b.turn}:${b.source}:${units}`);
  const options = b.level ? spread(rng, answer, { step: 100, least: 1 }) : rng.shuffle([1, 2, 3]);
  return { units, spent, sold, gift, revenue, profit, balance, answer, options };
}
