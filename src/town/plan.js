import { gardenPrize } from '../atlas/grove.js';
import { canSpend } from '../state.js';

// The two ends point at real road squares. New land remains accessible even if
// a later design removes the bus lane. The ferry can always take you back.
export const limit = 32;
export const width = 5, area = width ** 2;
export const colours = ['#fa6744', '#12bdac', '#ffbc26', '#3189df', '#ec517d', '#72c448'];
export const tabs = [
  ['Straat', 'Street'], ['Wonen', 'Homes'], ['Water', 'Water'], ['Groen', 'Parks'],
];
export const kits = [
  ['road', 'Weg', 'Road', 0, 0],
  ['shop', 'IJssalon', 'Ice shop', 0, 4],
  ['wind', 'Energie', 'Power', 0, 1],
  ['factory', 'IJsfabriek', 'Ice plant', 6, 3],
  ['home', 'Huis', 'House', 0, 0],
  ['porch', 'Veranda', 'Porch', 2, 1],
  ['flat', 'Flat', 'Flats', 5, 2],
  ['tree', 'Boomhut', 'Tree hut', 7, 5],
  ['fountain', 'Fontein', 'Fountain', 0, 3],
  ['shower', 'Douche', 'Shower', 2, 1],
  ['spa', 'Bubbelbad', 'Hot tub', 4, 4],
  ['pool', 'Zwembad', 'Pool', 6, 2],
  ['garden', 'Tuin', 'Garden', 0, 4],
  ['wood', 'Bos', 'Forest', 0, 5],
  ['park', 'Park', 'Park', 0, 0],
  ['wheel', 'Reuzenrad', 'Big wheel', 8, 2],
].map(([id, nl, en, price, paint], i) => ({ id, name: [nl, en], price, paint, tab: Math.floor(i / 4) }));

export const kit = id => kits.find(k => k.id === id);
export const lot = (id, paint = kit(id).paint, style = 0) => ({ id, paint, style });
const integer = (n, max) => Number.isInteger(n) && n >= 0 && n < max;
const ports = [2, 2, 1, 3, 0, 4, 2, 0, 3, 1, 4];
export const west = index => width * ports[index % ports.length];
export const east = index => west(index + 1) + width - 1;
export const row = i => Math.floor(i / width);
export const col = i => i % width;

export function starter(index) {
  const tiles = Array(area).fill(null), start = west(index);
  const items = index ? [[0, 'wood'], [4, 'garden'], [22, 'wood'], [24, 'park']] :
    [[0, 'wood'], [6, 'wind'], [4, 'wood'], [5, 'home'], [7, 'shop'],
      [16, 'home', 3], [23, 'park'], [20, 'garden']];
  for (const [i, id, paint] of items) tiles[i] = lot(id, paint);
  for (let i = 0; i < (index ? 1 : 3); i++) tiles[start + i] = lot('road');
  if (index) tiles[start + (row(start) === 0 ? 5 : -5)] = lot('home', index % colours.length);
  tiles[east(index)] = null;
  return tiles;
}

const valid = t => t === null || !!(t && kit(t.id) && integer(t.paint, colours.length) && integer(t.style, 3));
const owned = (plans, id) => !kit(id).price || plans.includes(id);
export function readTown(raw) {
  const plans = kits.filter(k => k.price && Array.isArray(raw?.plans) && raw.plans.includes(k.id)).map(k => k.id);
  const districts = Array.isArray(raw?.districts) ? raw.districts.slice(0, limit).map((tiles, index) =>
    Array.isArray(tiles) ? Array.from({ length: area }, (_, i) => {
      const t = tiles[i];
      return t && valid(t) && owned(plans, t.id) ? lot(t.id, t.paint, t.style) : null;
    }) : starter(index)) : [];
  if (!districts.length) districts.push(starter(0));
  const town = { v: 1, plans, districts, current: integer(raw?.current, districts.length) ? raw.current : 0 };
  if (integer(raw?.badges, 2 ** districts.length) && raw.badges) town.badges = raw.badges;
  return town;
}

export function earned(p, index) {
  const flags = p.townOrders?.[index];
  return Array.isArray(p.townOrders) && Number.isInteger(flags) && flags >= 0 && flags <= 7 ? flags : 0;
}

export function orderFlags(p, length) {
  return Array.from({ length: Math.min(limit, length) }, (_, i) => earned(p, i));
}

// A portable design only describes the placed pieces. Importing it into a
// draft never grants money, land, or rights to the designs it uses.
export function encode(tiles) {
  if (!Array.isArray(tiles) || tiles.length !== area) return null;
  const pieces = [];
  for (const [i, tile] of tiles.entries()) {
    if (!valid(tile)) return null;
    if (tile) pieces.push([i, tile.id, tile.paint, tile.style]);
  }
  return JSON.stringify({ v: 1, kind: 'district', pieces });
}

export function decode(text) {
  if (typeof text !== 'string' || text.length > 1024) return null;
  try {
    const data = JSON.parse(text);
    if (data?.v !== 1 || data.kind !== 'district' || Object.keys(data).length !== 3 ||
        !Array.isArray(data.pieces) || data.pieces.length > area) return null;
    const tiles = Array(area).fill(null);
    for (const piece of data.pieces) {
      if (!Array.isArray(piece) || piece.length !== 4) return null;
      const [i, id, paint, style] = piece;
      if (!integer(i, area) || tiles[i] || !valid({ id, paint, style })) return null;
      tiles[i] = lot(id, paint, style);
    }
    return tiles;
  } catch { return null; }
}

export function neighbours(i) {
  return [i - 1, i + 1, i - width, i + width].filter(j =>
    integer(j, area) && Math.abs(col(i) - col(j)) + Math.abs(row(i) - row(j)) === 1);
}

// Find a route with the fewest additional tiles. A hint never asks the player to
// pave over a building. If fenced in, offer to move a building instead.
export function roadHint(tiles, index) {
  const best = new Set(), queue = [[west(index), []]];
  while (queue.length) {
    const [i, gaps] = queue.shift();
    if (best.has(i) || (tiles[i] && tiles[i].id !== 'road')) continue;
    best.add(i);
    const missing = tiles[i] ? gaps : [...gaps, i];
    if (i === east(index)) return missing;
    for (const j of neighbours(i)) if (!best.has(j)) queue.push([j, missing]);
    queue.sort((a, b) => a[1].length - b[1].length);
  }
  return null;
}

// `near` gives the plots a plot is joined to. An island of the sea has six sides and brings its own (sea/deals.js).
export function survey(tiles, index, near = neighbours) {
  const start = west(index), end = east(index);
  const paths = new Map(), connected = new Set();
  if (tiles[start]?.id === 'road') paths.set(start, [start]);
  for (const [i, path] of paths) {
    for (const j of near(i)) {
      if (!tiles[j]) continue;
      if (tiles[j].id !== 'road') connected.add(j);
      else if (!paths.has(j)) paths.set(j, [...path, j]);
    }
  }
  const tally = id => [...connected].filter(i => tiles[i].id === id).length;
  const homes = tally('home') + tally('tree') + 2 * tally('flat');
  const power = tally('wind') * 4;
  const used = tally('factory') * 2 + tally('spa') + tally('shower') + tally('pool') + tally('wheel');
  const ice = used <= power ? tally('factory') * 4 : 0;
  const shops = tally('shop');
  const visitors = Math.min(ice, shops * 2, homes * 3);
  // The number of sales is bounded by the customers, output and shop seats.
  // Assign customers to counters so a single scoop cannot light two shops.
  const sales = new Map();
  let left = visitors;
  for (const i of connected) {
    if (tiles[i].id !== 'shop' || !left) continue;
    const served = Math.min(2, left);
    sales.set(i, served);
    left -= served;
  }
  const green = tiles.filter(t => t && kit(t.id)?.tab === 3 && t.id !== 'wheel').length;
  return { connected, roads: paths, route: paths.get(end), people: homes * 3, power, used, ice, shops, sales, visitors, green };
}

export function wishChecks(tiles, index, r = survey(tiles, index), near = neighbours) {
  const wants = [
    !!r.route,
    r.people >= 6,
    r.green >= 5,
    r.power >= 4 && r.used <= r.power,
    tiles.some((t, i) => t?.id === 'porch' && near(i).some(j => tiles[j]?.id === 'home')),
    r.visitors >= 4,
    r.people >= 12,
    r.green >= 10,
    r.people >= 9 && r.green >= 6,
  ];
  const order = [[0, 1, 2], [0, 1, 3], [0, 2, 4], [0, 3, 5], [0, 6, 3], [0, 7, 1], [0, 5, 6], [0, 3, 8]];
  return order[index % order.length].map(i => [wants[i], i]);
}

// A party previews a draft. Only the first saved transition to three
// fulfilled wishes earns a prize. Repainting an old street is free.
const complete = (tiles, index) => wishChecks(tiles, index).every(([met]) => met);

export function openWishes(town, index) {
  return !(town.badges & (1 << index)) && !complete(town.districts[index], index);
}

// One purchase unlocks all copies and paints, on every island for this player.
export function price(town, tiles) {
  const needed = kits.filter(k => k.price && !town.plans.includes(k.id) && tiles.some(t => t?.id === k.id));
  return { plans: needed.map(k => k.id), total: needed.reduce((n, k) => n + k.price, 0) };
}

// Edits keep a lot's original address in the draft only. Move the pins
// with that lot on checkout, including after repaint, undo and reuse of
// the old square. Erasing a building never erases the coastal ground.
function relocate(raw, tiles, origins) {
  const links = [];
  for (const pair of raw.links.slice(0, 16)) {
    if (!Array.isArray(pair) || pair.length !== 2) continue;
    const [cell, ref] = pair;
    if (ref === 'garden' || ref === 'district') links.push(pair);
    else if (integer(ref, area)) {
      const to = origins ? tiles.findIndex(t => t && origins.get(t) === ref) : ref;
      if (tiles[to]) links.push([cell, to]);
    }
  }
  return { ...raw, links };
}

export function saveDistrict(p, previous, index, tiles, expected, save, origins) {
  if (p.town !== previous || !Number.isSafeInteger(expected)) return false;
  const town = readTown(previous);
  if (!integer(index, town.districts.length)) return false;
  const copy = decode(encode(tiles));
  if (!copy) return false;
  const q = price(town, copy);
  if (q.total !== expected || !canSpend(p, q.total)) return false;
  const award = complete(copy, index) && openWishes(town, index);
  if (award) town.badges = ((town.badges || 0) | (1 << index)) >>> 0;
  town.plans.push(...q.plans);
  town.districts[index] = copy;
  town.current = index;
  if (index + 1 === town.districts.length && index + 1 < limit && survey(copy, index).route) {
    town.districts.push(starter(index + 1));
  }
  const had = Object.hasOwn(p, 'town'), before = p.bananas;
  const { coasts, groveLand } = p;
  if (Array.isArray(coasts) && Array.isArray(coasts[index]?.links)) {
    p.coasts = coasts.slice(0, limit);
    p.coasts[index] = relocate(coasts[index], tiles, origins);
  }
  p.town = town;
  p.bananas -= q.total;
  const prize = award ? gardenPrize(p, 0) : null;
  try {
    if (save(prize)) return true;
  } catch { /* The draft stays editable when storage is unavailable. */ }
  if (groveLand === undefined) delete p.groveLand;
  else p.groveLand = groveLand;
  if (coasts !== p.coasts) p.coasts = coasts;
  p.bananas = before;
  if (had) p.town = previous;
  else delete p.town;
  return false;
}
