import { schoolStage } from '../curriculum/placement.js';
import { finishDelivery } from './deliveries.js';

export const canCompare = p => ['grade_6','grade_7','grade_8'].includes(schoolStage(p.curriculum));

// Fixed interest for the whole pretend contract. Spread any indivisible
// coins over the earliest payments so the last balance is exactly zero.
export function contract(price, deposit, interest, months) {
  if (![price, deposit, interest, months].every(n => Number.isSafeInteger(n) && n >= 0)
    || !months || months > 60 || deposit >= price || !Number.isSafeInteger(price + interest)) return;
  const borrowed = price - deposit, total = borrowed + interest;
  if (total < months) return;
  const payments = Array.from({ length: months }, (_, i) =>
    Math.floor(total / months) + Number(i < total % months));
  return { price, deposit, borrowed, interest, months, total, payments, cost: deposit + total };
}

const price = 18, saved = 18, reserve = 12;
export const offers = { short: contract(price, 6, 2, 2), long: contract(price, 6, 3, 4) };

// Compare the same five months. A trailer bought at month-end earns its
// first extra delivery fee next month. Never infer a payment from ownership.
export function trailerPlan(route, storm) {
  if (!['cash','save','short','long'].includes(route) || typeof storm !== 'boolean') return;
  const terms = offers[route], upfront = terms?.deposit ?? (route === 'cash' ? price : 0);
  let cash = saved - upfront, remaining = terms?.total ?? 0, owned = upfront > 0;
  const rows = [];
  for (let month = 1; month <= 5; month++) {
    const bad = storm && month === 1;
    const opening = cash, earnings = bad ? 6 : 10, extra = owned && !bad ? 2 : 0, food = 4;
    const repair = bad ? 10 : 0;
    const available = cash + earnings + extra - food;
    const purchase = !owned && available - repair >= price + reserve ? price : 0;
    const due = terms?.payments[month - 1] ?? 0;
    const missing = Math.max(0, repair + due - available);
    const paid = missing ? 0 : due;
    cash = available - (available >= repair ? repair : 0) - paid - purchase;
    remaining -= paid;
    owned ||= !!purchase;
    rows.push({ month, opening, earnings, extra, food, repair, available, purchase, due,
      missing, paid, remaining, cash, owned });
    if (missing) break;
  }
  return { route, storm, terms, upfront, saved, price, reserve, rows };
}

export function finishTrailer(p, game, answer, reward) {
  const { route, storm, helped, step, index } = game;
  const plan = trailerPlan(route, storm);
  if (!canCompare(p) || step !== 'afford' || !plan || typeof helped !== 'boolean'
    || index !== plan.rows.length - 1 || plan.rows[index].missing || game.reason !== 'longer'
    || answer !== offers.long.payments[0]) return false;
  return finishDelivery(p, game, 'trailer', { route, storm, helped }, reward);
}
