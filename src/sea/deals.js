import { contract, stopsOf } from '../town/life.js';
import { earned, neighbours, survey, wishChecks } from '../town/plan.js';
import { beside, joined, numbers } from './isle.js';

// What an island has to offer: its neighbours' orders and its party. The sums are those of the old streets
// (town/life.js), untouched. Only the ground is new, with six sides to a cell.
//
// An island is known by its number. An old build has the number of its street, so an order that was served there
// stays served. New islands count on from there. A receipt belongs to the number, wherever the island lies.
export const numberOf = isle => (isle?.from ? isle.from[1] : isle?.no);
export function nextNumber(p, sea) {
  const used = [...sea.isles, ...sea.shelf].filter(Boolean).map(numberOf).filter(Number.isInteger);
  const old = Math.max(p.town?.districts?.length || 0, p.coasts?.length || 0, p.townOrders?.length || 0);
  return Math.max(old, ...used.map(n => n + 1));
}

// The plots a road joins. The four sides of the old square plots come first, in their old order, so the
// shortest ways and the first customers stay the same on a street that came along.
export const ways = land => i => {
  const near = beside[i].filter((j, k) => joined(land, i, k) === 'r'), square = neighbours(i);
  return [...square.filter(j => near.includes(j)), ...near.filter(j => !square.includes(j))];
};
export const touching = i => beside[i].filter(j => j >= 0);

export function view(isle) {
  const index = numberOf(isle), tiles = isle.land, near = ways(tiles), info = survey(tiles, index, near);
  return { index, tiles, info, stops: stopsOf(tiles, info, near) };
}
export const wishes = d => wishChecks(d.tiles, d.index, d.info, touching);

// Receipts: one bit for each neighbour, and one for the party. The old save is read and never written.
const party = 8;
const flags = (p, no) => { const n = p.sea?.done?.[no]; return Array.isArray(p.sea?.done) && Number.isInteger(n) && n > 0 && n < 16 ? n : 0; };
const badge = (p, no) => (no < 32 && Number.isSafeInteger(p.town?.badges) && p.town.badges >>> no & 1 ? party : 0);
export const receipts = (p, no) => flags(p, no) | earned(p, no) | badge(p, no);
export const served = (p, no, who) => !!(receipts(p, no) & 1 << who);
export const partied = (p, no) => !!(receipts(p, no) & party);
export const ledger = (p, least = 0) => Array.from({ length: Math.min(numbers, Math.max(p.sea?.done?.length || 0, least)) }, (_, n) => flags(p, n));
export function sign(p, sea, no, bit) {
  return { ...sea, done: ledger(p, no + 1).map((had, n) => had | (n === no ? bit : 0)) };
}

// The first party with all wishes met gives one present. A street that was already complete still has it to come.
export const deserved = (p, isle) => {
  const no = numberOf(isle);
  return Number.isInteger(no) && !partied(p, no) && wishes(view(isle)).every(([met]) => met) ? party : 0;
};
export const quote = (isle, who) => contract(view(isle), who);
