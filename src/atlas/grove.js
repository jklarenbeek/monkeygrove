import { at } from './origin.js';
import { bridgeOf, hatch, placeOf, sea, span } from './dial.js';
import { settle } from '../villages/atlas.js';
import { plants, readSeeds, gardenSize, gardenCell, readFlowers, spareStars, star, mint, seedCount } from './garden.js';

// A flag follows the island the explorer entered, even when a review question
// is borrowed from another world. Plots and the wallet belong to one profile.
// `x`, `z` is the landing, beside the gate. `dir` is the way you walk over the bridge.
export const routes = [
  { id: 'tide', code: 't', dir: 1, colour: 0x149ecc, icon: '🌊' },
  { id: 'garden', code: 'g', dir: -1, colour: 0x3cba6c, icon: '🌻' },
  { id: 'stump', code: 'u', dir: -1, colour: 0xf3704b, icon: '🥥' },
  { id: 'vines', code: 'y', dir: 1, colour: 0x9c6ade, icon: '🍇' },
].map(r => ({ ...r, x: placeOf(r.id).x, z: placeOf(r.id).z, quay: bridgeOf(r.id).from }));
export const keys = ['home', ...routes.map(r => r.id)];
export const crops = [
  { icon: '🌷', name: ['Tulpen', 'Tulips'], cost: 0, count: 4, price: 1, colour: 0xf54c83 },
  { icon: '🥕', name: ['Wortels', 'Carrots'], cost: 3, count: 6, price: 2, colour: 0xff853a },
  { icon: '🍓', name: ['Aardbeien', 'Strawberries'], cost: 6, count: 8, price: 3, colour: 0xf53856 },
];
export const builds = [
  { name: ['Tuinhuis', 'Cottage'], icon: '🏡', price: 12 },
  { name: ['Molen', 'Windmill'], icon: '🌾', price: 22 },
  { name: ['Winkeltje', 'Market stall'], icon: '🏪', price: 16 },
];
export const looks = [
  { name: ['Zon', 'Sunshine'], color: 0xffb52b, price: 0 },
  { name: ['Zee', 'Lagoon'], color: 0x19c9d2, price: 4 },
  { name: ['Bes', 'Berry'], color: 0xf44779, price: 4 },
  { name: ['Lila', 'Lilac'], color: 0xab80ff, price: 6 },
];
const safe = (n, max = 1e8) => Number.isSafeInteger(n) && n >= 0 && n <= max ? n : 0;
const selection = (i, owned) => owned & (1 << safe(i, 3)) && i === safe(i, 3) ? i : null;
const cropSeeds = [0, 7, 2];

export function readGrove(raw) {
  const plots = {};
  let seedTypes = readSeeds(raw?.seedTypes);
  for (const id of keys) {
    const p = raw?.plots?.[id], crop = safe(p?.crop, crops.length);
    if (p?.watered === true && crop) seedTypes |= 1 << cropSeeds[crop - 1];
  }
  const peppermint = raw?.peppermint === true;
  const starSeeds = seedCount(seedTypes) === plants.length ? safe(raw?.starSeeds) : 0;
  for (const id of keys) {
    const p = raw?.plots?.[id];
    const flags = safe(p?.flags), owned = safe(p?.owned, 7);
    const crop = safe(p?.crop, crops.length) || 0;
    plots[id] = { flags, owned, house: selection(p?.house, owned),
      crop, watered: !!crop && p?.watered === true, harvests: safe(p?.harvests) };
    if (Number.isInteger(p?.goal) && builds[p.goal] && !(owned & (1 << p.goal))) plots[id].goal = p.goal;
    if (id === 'home') Object.assign(plots[id], { gardenSize: gardenSize(seedTypes), flowers: readFlowers(p?.flowers, seedTypes, starSeeds, peppermint) });
  }
  const dyes = safe(raw?.dyes, 15) | 1;
  return { plots, seedTypes, starSeeds, peppermint, dyes, scarf: selection(raw?.scarf, dyes), paint: selection(raw?.paint, dyes),
    shared: safe(raw?.shared), costs: safe(raw?.costs), sales: safe(raw?.sales), water: safe(raw?.water),
    streak: safe(raw?.streak), stars: safe(raw?.stars), solo: safe(raw?.solo), help: raw?.help === true };
}

function unlock(book, i) {
  if (i < 0 || book.seedTypes & (1 << i)) return false;
  book.seedTypes |= 1 << i;
  book.plots.home.gardenSize = gardenSize(book.seedTypes);
  return true;
}

export function fruitSeed(profile) {
  const book = readGrove(profile.groveLand), i = plants.findIndex(plant => plant.id === 'strawberry');
  if (!unlock(book, i)) return null;
  profile.groveLand = book;
  return i;
}

// Each accepted round pays immediately. A whole game gives a watering can and
// the next unowned seed variety, with a fixed, visible progression.
export function gardenPrize(p, bananas, completed = true) {
  p.bananas += bananas;
  const reward = { bananas, seed: null, water: completed ? 1 : 0 };
  if (!completed) return reward;
  const book = p.groveLand = readGrove(p.groveLand);
  reward.seed = nextSeed(book);
  book.water++;
  return reward;
}

// Also used by a chamber flag, which already carries its own watering can.
export function nextSeed(book) {
  const i = plants.findIndex((_, n) => !(book.seedTypes & (1 << n)));
  if (unlock(book, i)) return i;
  if (book.starSeeds >= 1e8) return null;
  book.starSeeds++;
  return star - 1;
}
export function flag(profile, id, solo) {
  if (!id || id === 'home' || !keys.includes(id)) return;
  const book = profile.groveLand = readGrove(profile.groveLand);
  book.water++;
  book.streak = solo ? book.streak + 1 : 0;
  return ++book.plots[id].flags;
}

export function bill(plot, share) {
  const c = crops[plot.crop - 1];
  if (!c || !plot.watered) return null;
  const gift = share ? c.count / 2 : 0;
  const income = (c.count - gift) * c.price;
  return { gift, income, profit: income - c.cost };
}

// All transactions are synchronous. Recheck the current state at payment so a
// stale card can't collect a second harvest or spend another player's bananas.
export function transact(p, id, action, i, answer) {
  if (!keys.includes(id) || !Number.isSafeInteger(i) || i < 0 || !Number.isSafeInteger(p.bananas)) return false;
  const b = readGrove(p.groveLand), plot = b.plots[id];
  if (id !== 'home' && !plot.flags) return false;
  let amount = 0;
  if (action === 'flower' && id === 'home' && gardenCell(i, plot.gardenSize)) {
    if (answer === mint) {
      if (!b.peppermint) return false;
    } else if (answer === star) {
      if (!spareStars(b) && plot.flowers[i] !== star) return false;
    } else if (!Number.isInteger(answer) || answer < 0 || answer > plants.length || (answer && !(b.seedTypes & (1 << (answer - 1))))) return false;
    plot.flowers[i] = answer;
  } else if (action === 'plant' && !plot.crop && crops[i]) {
    amount = -crops[i].cost;
    b.costs -= amount;
    plot.crop = i + 1;
  } else if (action === 'water' && plot.crop && !plot.watered) {
    if (i === 1 && b.water) b.water--;
    else if (i !== 0 || answer !== crops[plot.crop - 1].count * 2) return false;
    plot.watered = true;
    unlock(b, cropSeeds[plot.crop - 1]);
  } else if (action === 'sell' && i <= 1) {
    const due = bill(plot, i);
    if (!due || due.profit !== answer) return false;
    b.shared += due.gift;
    b.sales += due.income;
    amount = due.income;
    plot.crop = 0;
    plot.watered = false;
    plot.harvests++;
  } else if (action === 'goal' && builds[i] && !(plot.owned & (1 << i))) {
    if (plot.goal === i) delete plot.goal;
    else plot.goal = i;
  } else if (action === 'build' && builds[i]) {
    if (!(plot.owned & (1 << i))) amount = -builds[i].price;
    if (plot.goal === i) delete plot.goal;
    plot.owned |= 1 << i;
    plot.house = plot.house === i ? null : i;
  } else if (['paint', 'scarf'].includes(action) && looks[i]) {
    if (!(b.dyes & (1 << i))) amount = -looks[i].price;
    b.dyes |= 1 << i;
    b[action] = b[action] === i ? null : i;
  } else return false;
  if (p.bananas + amount < 0) return false;
  p.bananas += amount;
  p.groveLand = b;
  return true;
}

// The islands around the home island. `struck` is true when the thirteenth hour has come.
// The old gates on the home island make room for a landing stage beside each bridge.
export function archipelago(rows, struck = false) {
  const grid = sea(rows.map(row => row.replace(/[tguy]/g, 'L')), struck);
  const home = at(14, 10);
  grid[home.z][home.x] = grid[home.z - 1][home.x] = 'L';
  grid[hatch.z][hatch.x] = 'L';
  settle(grid);
  for (const [i, { x, z, dir, code, quay }] of routes.entries()) {
    const widths = [[1, 2, 3, 3, 2, 2, 1], [1, 2, 2, 3, 3, 2, 1],
      [1, 3, 3, 3, 3, 2, 1], [1, 2, 3, 3, 3, 2, 1]][i];
    const row = j => grid[z + dir * j];
    widths.forEach((w, j) => row(j - 3).fill('.', x - w, x + w + 1));
    for (let j = -3; j <= 3; j++) row(j)[x] = 'L';
    row(-1)[x - 1] = row(0)[x - 1] = row(1)[x - 1] = 'L';
    row(0)[x + 1] = code;
    row(-2)[x - 2] = 'd';
    row(1)[x + 2] = 'd';
    grid[quay.z][quay.x - 1] = 'L';
  }
  span(grid, struck);
  return grid.map(row => row.join(''));
}
