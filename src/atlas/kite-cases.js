import { investigation } from './investigation.js';
import { canBuyHome } from './credit.js';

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

export const chapters = [
  [kites, 'kite.', '🪁 ', 'kites'],
  [stall, 'stall.', '🪙 ', 'kite-stall'],
  [stamp, 'stamp.', '⭐ ', 'kite-stamp'],
  [roof, 'roof.', '🎪 ', 'kite-roof'],
  [press, 'press.', '🖨️ ', 'kite-press'],
];

export const unlocked = (p, index) => chapters[index]?.[0] === press ? canBuyHome(p)
  : !!chapters[index] && chapters.slice(0, index).every(([lesson]) => lesson.start(p).replay);
