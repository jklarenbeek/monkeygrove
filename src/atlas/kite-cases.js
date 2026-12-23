import { investigation } from './investigation.js';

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
