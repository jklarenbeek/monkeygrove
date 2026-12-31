import { todayString } from '../state.js';
import { readTown, survey, limit, area } from './plan.js';
import { chartFor, gardenDelivery, route } from './hex.js';
import { lift, project } from './budget.js';

export const capacity = 8;
export const daily = 2;
const bounded = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
const pair = (a, max) => Array.isArray(a) && a.length === 2 && bounded(a[0], max) && bounded(a[1], max);
const validDay = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) &&
  Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;

// Crates wait in the district that grew them. The market store, cash book
// and today's demand follow the player, even on the bus to another district.
function readBook(raw, day) {
  if (raw === undefined) {
    return { v: 1, day, deals: [0,0,0], stock: [0,0], yards: [], income: 0, shared: 0 };
  }
  if (raw?.v !== 1 || !validDay(raw.day) || !pair(raw.stock, capacity) ||
      !Array.isArray(raw.deals) || raw.deals.length !== 3 || ![...raw.deals].every(n => bounded(n, daily)) ||
      !bounded(raw.income, Number.MAX_SAFE_INTEGER) || !bounded(raw.shared, Number.MAX_SAFE_INTEGER) ||
      !Array.isArray(raw.yards) || raw.yards.length > limit) return null;
  const yards = [];
  for (const yard of raw.yards) {
    if (!pair(yard?.crates, 4) || !bounded(yard.sent, 3)) return null;
    yards.push({ crates: [...yard.crates], sent: yard.sent });
  }
  // Turning back the clock cannot refill orders.
  const fresh = day > raw.day;
  return { v: 1, day: fresh ? day : raw.day, deals: fresh ? [0,0,0] : [...raw.deals],
    stock: [...raw.stock], yards, income: raw.income, shared: raw.shared };
}

// The garden account shows these separately from seed costs and crop sales.
export function tradeTotals(p) {
  if (!p.freight) return;
  const book = readBook(p.freight, todayString());
  if (book?.shared) return { income: book.income, shared: book.shared };
}

// Traffic is decorative. Recompute the route against the current coast after
// every rebuild. An old trip cannot put a boat on grass or pay twice.
export function traffic(p, index, board) {
  const sent = p.freight?.v === 1 && p.freight.yards?.[index]?.sent;
  if (!bounded(sent, 3)) return [];
  return ['r', 'w'].flatMap((edge, i) => {
    if (!(sent & (1 << i))) return [];
    const path = route(board, edge);
    return path.length > 1 ? [{ path, boat: !!i }] : [];
  });
}

function order(book, who, ice) {
  const sold = book.deals[who];
  const count = 2 + (Number(book.day.slice(-2)) + sold + who) % 2;
  const frozen = who === 2 && ice;
  const need = [who === 1 ? 0 : count, who === 0 ? 0 : count];
  const unit = who === 2 ? frozen ? 4 : 3 : 2;
  const total = count * unit;
  // A banana goes to the stallholder. The garden gift is separate.
  const share = 1;
  return { count, need, unit, total, share, net: total - share, frozen, sold,
    open: sold < daily, ready: sold < daily && need.every((n, i) => book.stock[i] >= n) };
}

// `look` tells where the road and the river are: on the street and shore of Build Bay, or on the islands of the
// sea (sea/harbour.js). The orders, the prices and the day's limit are the same for both.
function bay(p) {
  const town = readTown(p.town), index = town.current;
  const built = Array.isArray(p.town?.districts?.[index]) && p.town.districts[index].length === area;
  const { board, river } = chartFor(p, index);
  const tiles = town.districts[index], info = survey(tiles, index);
  const connected = new Set(Array.from(info.connected, j => tiles[j].id));
  return { built, paths: [route(board, 'r'), river], extra: [connected.has('garden'), connected.has('fountain')],
    ice: info.visitors > 0, yards: () => [index, index] };
}
export function market(p, day = todayString(), look = bay) {
  const book = readBook(p.freight, day);
  if (!book) return null;
  const { built, paths, extra, ways, ...place } = look(p), ice = built && place.ice, yards = place.yards(book);
  while (book.yards.length <= Math.max(...yards)) book.yards.push({ crates: [0,0], sent: 0 });
  const lines = paths.map((path, i) => {
    const load = book.yards[yards[i]].crates[i];
    const space = capacity - book.stock[i];
    const bonus = built && extra[i];
    const base = built && path.length > 1 ? Math.min(4, path.length + Number(bonus), space) : 0;
    const raised = base ? Math.min(4, base + 1, space) : 0;
    const size = lift(p) ? raised : base;
    return { path, load, base, raised, lifted: size > base, bonus: bonus && base > path.length,
      pick: load ? 0 : size, ship: Math.min(load, size) };
  });
  const offers = book.deals.map((_, who) => order(book, who, ice));
  return { p, day, source: p.freight, town: p.town, coasts: p.coasts, sea: p.sea, quay: project(p), look, ways, yards, lines, offers, book };
}

// Use references as revision tokens. Never trust a displayed price, load,
// destination or balance. A failed write restores all original references.
export function exchange(p, shown, action, id, answer, save, day = todayString()) {
  if (!p || shown?.p !== p || shown.source !== p.freight || shown.town !== p.town ||
      shown.coasts !== p.coasts || shown.sea !== p.sea || shown.day !== day || !bounded(id, 2)) return false;
  const quote = market(p, day, shown.look);
  if (!quote || String(quote.yards) !== String(shown.yards) || quote.quay !== shown.quay) return false;
  const { book, lines, offers, yards } = quote;
  const yard = book.yards[yards[id]], line = lines[id];
  const before = { ...p };
  if (action === 'pick' && line?.pick) {
    yard.crates[id] = line.pick;
  } else if (action === 'ship' && line?.ship) {
    yard.crates[id] -= line.ship;
    yard.sent |= 1 << id;
    book.stock[id] += line.ship;
  } else if (action === 'sell') {
    const { need, net, ready, share } = offers[id];
    if (!ready || answer !== net || !bounded(p.bananas, Number.MAX_SAFE_INTEGER - net) ||
        !Number.isSafeInteger(book.income + net) || !Number.isSafeInteger(book.shared + share)) return false;
    book.deals[id]++;
    book.income += net;
    book.shared += share;
    book.stock = book.stock.map((n, i) => n - need[i]);
    p.bananas += net;
  } else return false;
  p.freight = book;
  const prize = action === 'sell' ? gardenDelivery(p) : null;
  try {
    if (save(prize)) return true;
  } catch { /* Restore the whole transaction below. */ }
  for (const key of ['freight', 'groveLand', 'bananas']) {
    if (Object.hasOwn(before, key)) p[key] = before[key];
    else delete p[key];
  }
  return false;
}
