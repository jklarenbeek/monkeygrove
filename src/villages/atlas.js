import { at } from '../atlas/origin.js';

// Three villages at eight, nine and ten on the island clock. `x`, `z` is where the neighbour stands.
export const villages = [
  { id: 'mill', ...at(-6, 19), friend: 'turtle', face: '🐢', emblem: '🪶', roof: 0x14acb4, trim: 0x176882 },
  { id: 'bloom', ...at(-9, 5), friend: 'bunny', face: '🐰', emblem: '🌸', roof: 0xf46d63, trim: 0xbc4257 },
  { id: 'cape', ...at(-5, -7), friend: 'owl', face: '🦉', emblem: '⭐', roof: 0x9161da, trim: 0x553c91 },
];
export const activities = ['game', 'letter', 'riddle'];
export const gifts = ['kite', 'picnic', 'song'];
export const cottages = [[-2, -1], [0, -2], [2, -1]];

// The doors, a sandy path in front of them and the neighbour. Grass and plants stay clear of these.
export function settle(grid) {
  for (const { x, z } of villages) {
    grid[z + 1].fill(',', x - 4, x + 5);
    grid[z][x] = 'Q';
    for (const [dx, dz] of cottages) grid[z + dz][x + dx] = 'H';
    grid[z + 2][x - 3] = 'd';
  }
}

export const stopIndex = (town, kind) => villages.findIndex((v) => v.id === town) * 3 + activities.indexOf(kind);
export const countAt = (post, id) => activities.filter((kind) => post.plays[stopIndex(id, kind)] > 0).length;
export const allFound = (post) => post.plays.every((n) => n > 0);

// Only finite decoration choices persist. Each neighbour has their own plot.
const roofs = [[0x26b4a1, 0x156c76], [0xfa7754, 0xa54248], [0x946fe7, 0x593892], [0xfbbb36, 0xb85826]];
const limit = (v, max) => Number.isInteger(v) && v >= 0 && v <= max ? v : 0;
const plot = (p) => ({ roof: limit(p?.roof, 4), crop: limit(p?.crop, 2), water: limit(p?.water, 4) });
export const yard = (post, id) => post.yards[villages.findIndex((v) => v.id === id)];
export function paint(town, yard) {
  if (!yard.roof) return town;
  const [roof, trim] = roofs[yard.roof - 1];
  return { ...town, roof, trim };
}

export function tend(plot, action) {
  if (action === 'roof') plot.roof = (plot.roof + 1) % (roofs.length + 1);
  else if (action === 'seed') {
    plot.crop = (plot.crop + 1) % 3;
    plot.water = 0;
  } else if (action === 'water' && plot.water < 4) plot.water++;
  else return false;
  return true;
}

// Three lesson steps × four operations × three approaches. Confidences are
// stored in twentieths. Never accept text or a vector.
export function readGuide(value) {
  if (value?.v !== 1 || !Number.isInteger(value.used) || value.used < 0 || value.used > 7 ||
      !Array.isArray(value.weights) || value.weights.length !== 36 ||
      !Array.from(value.weights).every((n) => Number.isInteger(n) && n >= 2 && n <= 20)) return null;
  return { v: 1, weights: [...value.weights], used: value.used };
}

export function readPost(value, level = 1) {
  const blank = () => ({ plays: Array(9).fill(0), flights: 0, level, gift: null, yards: villages.map(() => plot()) });
  if (!value || ![0, 1, 2].includes(value.level) || !Array.isArray(value.plays) || value.plays.length !== 9
    || !Array.from(value.plays).every((n) => Number.isInteger(n) && n >= 0 && n <= 999)) return blank();
  const post = { plays: [...value.plays], flights: limit(value.flights, 999), level: value.level, gift: null,
    yards: villages.map((_, i) => plot(value.yards?.[i])) };
  const mimi = readGuide(value.mimi);
  if (mimi) post.mimi = mimi;
  if (allFound(post) && gifts.includes(value.gift)) post.gift = value.gift;
  return post;
}

export function complete(post, town, kind) {
  const index = stopIndex(town, kind);
  if (!activities.includes(kind) || index < 0) return false;
  const first = !post.plays[index];
  post.plays[index] = post.plays[index] % 999 + 1;
  return first;
}
