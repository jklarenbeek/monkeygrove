import { investigation } from './investigation.js';
import { canBuyHome, cottage, homePlan } from './credit.js';

export const kites = investigation('kites', [
  ['tools', 'ruler', 'scissors', 'scissors'],
  ['make', '4', '2', '4'],
  ['give', '4', '3', '3'],
  ['keep', 'scissors', 'paper', 'scissors'],
]);

// One batch of four costs 4 in total, including the gift. Only three sell.
export const stall = investigation('stall', [
  ['spend', '2', '6', '2'],
  ['sales', '6', '9', '9'],
  ['profit', '9', '5', '5'],
  ['cash', '11', '5', '11'],
  ['reserve', '11', '7', '7'],
]);

// Extra cash only. Ink is already deducted from the two coins per print.
export const stamp = investigation('stamp', [
  ['buy', '7', '3', '3'],
  ['cover', '2', '4', '2'],
  ['expect', '6', '2', '2'],
  ['rain', '2', '0', '2'],
  ['reuse', '5', '9', '9'],
]);

export const roof = investigation('roof', [
  ['tax', '7', '9', '7'],
  ['pool', '6', '8', '8'],
  ['build', '3', '1', '1'],
  ['bench', '2', '3', '2'],
  ['access', 'few', 'all', 'all'],
]);

// One fee moves between two accounts. Reusing bottles reduces the fee
// by two coins, without creating any extra money.
export const juice = investigation('juice', [
  ['saving', '3', '2', '2'],
  ['pact', 'no', 'yes', 'no'],
  ['free', 'agree', 'apart', 'apart'],
  ['join', 'open', 'club', 'open'],
  ['fee', '1', '2', '1'],
  ['keep', '7', '9', '9'],
  ['town', '7', '5', '5'],
  ['change', 'less', 'more', 'less'],
]);

// The same apples cost less per piece in bulk. The two trips have
// different budgets and different numbers of hungry friends.
export const baskets = investigation('baskets', [
  ['pair', 'small', 'big', 'small'],
  ['left', '6', '4', '4'],
  ['extra', '4', '2', '4'],
  ['each', '3', '6', '3'],
  ['bulk', '6', '2', '2'],
  ['party', 'three', 'big', 'big'],
  ['saved', '6', '12', '6'],
  ['bread', 'four', 'two', 'two'],
]);

// The printer is a separate transfer problem after the trailer. The
// discount applies to the price, the one-off interest to the amount borrowed.
export const press = investigation('press', [
  ['discount', '10', '30', '10'],
  ['price', '30', '10', '30'],
  ['borrow', '30', '20', '20'],
  ['fee', '3', '2', '2'],
  ['repay', '22', '20', '22'],
  ['total', '22', '32', '32'],
  ['gap', '2', '0', '2'],
  ['plan', 'now', 'wait', 'wait'],
  ['real', 'check', 'reset', 'check'],
]);

// Both offers finance 12 against the same workshop. The longer plan
// repays 3 of the original loan and 1 in interest each month.
export const loft = investigation('loft', [
  ['start', '8', '12', '12'],
  ['term', 'short', 'long', 'short'],
  ['fits', 'short', 'long', 'long'],
  ['part', '3', '4', '3'],
  ['left', '8', '9', '9'],
  ['share', '11', '9', '11'],
  ['fall', '11', '8', '8'],
  ['risk', 'shop', 'garden', 'shop'],
]);

// A leaf, a tradition, a study and permission each answer different questions.
export const herbs = investigation('herbs', [
  ['label', 'cinnamon', 'mint', 'mint'],
  ['bark', 'wood', 'flower', 'wood'],
  ['custom', 'use', 'proof', 'use'],
  ['study', 'sure', 'unsure', 'unsure'],
  ['share', 'publish', 'ask', 'ask'],
  ['wild', 'leave', 'taste', 'leave'],
]);

// A duplicate charge changes the refund, not the amount of cash handed over.
export const bill = investigation('bill', [
  ['double', 'bread', 'apple', 'apple'],
  ['total', '5', '7', '5'],
  ['refund', '3', '2', '2'],
  ['match', 'yes', 'no', 'yes'],
  ['drink', '1', '4', '4'],
  ['change', '7', '3', '7'],
]);

export const rainy = investigation('rainy', [
  ['pack', 'short', 'fits', 'fits'],
  ['trip', 'short', 'fits', 'fits'],
]);

export const chapters = [
  [kites, 'kite.', '🪁 ', 'kites'],
  [stall, 'stall.', '🪙 ', 'kite-stall'],
  [stamp, 'stamp.', '⭐ ', 'kite-stamp'],
  [roof, 'roof.', '🎪 ', 'kite-roof'],
  [juice, 'juice.', '🍎 ', 'juice'],
  [baskets, 'baskets.', '🧺 ', 'baskets'],
  [bill, 'bill.', '🧾 ', 'bill'],
  [rainy, 'rainy.', '☔ ', 'rainy'],
  [press, 'press.', '🖨️ ', 'kite-press'],
  [loft, 'loft.', '🏠 ', 'kite-loft'],
  [herbs, 'herb.', '🌿 ', 'herbs'],
];

export function unlocked(p, index) {
  const lesson = chapters[index]?.[0];
  if (lesson === juice || lesson === baskets || lesson === bill || lesson === rainy || lesson === herbs) return true;
  if (lesson === press) return canBuyHome(p);
  if (lesson === loft) {
    const r = p.flags?.mortgage;
    return canBuyHome(p) && typeof r?.helped === 'boolean'
      && homePlan(r.borrow, r.slow)?.at(-1).equity === cottage.price;
  }
  return !!lesson && chapters.slice(0, index).every(([entry]) => entry.start(p).replay);
}
