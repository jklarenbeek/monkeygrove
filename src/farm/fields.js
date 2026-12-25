// Tuk's farm, without a screen. Three fields grow for three shops: sow in equal rows,
// water, pack in boxes and bring the boxes to the pantry. What the farm grows costs the
// shop nothing, so a child sees in the till what growing your own is worth. Nothing
// wilts, no step waits for a clock and every wrong answer may be tried again.
import { Rng } from '../rng.js';
import { INGREDIENTS } from '../business/data.js';
import { ensureShop, recordBusinessAttempt } from '../business/engine.js';

export const beds = [
  { id: 'bakery', face: '🐷', crops: ['flour', 'berries'] },
  { id: 'pizzeria', face: '🦉', crops: ['tomato', 'mushroom'] },
  { id: 'grocery', face: '🦊', crops: ['carrot'] },
];
export const icons = { flour: '🌾', berries: '🫐', tomato: '🍅', mushroom: '🍄', carrot: '🥕', milk: '🥛' };
export const bedOf = id => beds.find(b => b.id === id);
export const steps = ['sow', 'water', 'pack', 'bring'];

// Four levels of number size. Counting first, then tables, then remainders and litres.
export const levelOf = stage => stage <= 3 ? 0 : stage <= 5 ? 1 : stage === 6 ? 2 : 3;
const plans = [
  { total: [4, 6, 8, 10], drink: [1], box: [2, 5], rest: false, most: 5 },
  { total: [12, 15, 16, 18, 20, 24], drink: [2, 5, 10], box: [3, 4, 5, 6, 10], rest: false, most: 6 },
  { total: [24, 28, 30, 32, 36, 40, 42, 48], drink: [3, 4, 6], box: [5, 6, 7, 8, 9], rest: true, most: 8 },
  { total: [36, 40, 42, 45, 48, 54, 56, 60, 63, 64, 72, 80], drink: [4, 5, 6, 8], box: [6, 7, 8, 9, 12], rest: true, most: 10 },
];

const whole = (n, low, high) => Number.isSafeInteger(n) && n >= low && n <= high;
const jobIsSound = (j, bed) => !!j && typeof j === 'object' && bed.crops.includes(j.crop) && whole(j.level, 0, 3) && whole(j.step, 0, 3)
  && whole(j.total, 4, 100) && whole(j.drink, 1, 10) && whole(j.box, 2, 12) && Math.floor(j.total / j.box) >= 2
  && (j.step === 0 || (whole(j.rows, 2, 10) && whole(j.inRow, 2, 10) && j.rows * j.inRow === j.total));

// A missing or damaged farm starts fresh, and a healthy field keeps its plants.
export function readFarm(raw) {
  const f = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const count = n => whole(n, 0, 1e9) ? n : 0;
  const progress = {};
  for (const [id, p] of Object.entries(f.progress && typeof f.progress === 'object' ? f.progress : {})) {
    if (p && whole(p.attempts, 0, 1e9) && whole(p.correct, 0, p.attempts)) progress[id] = { attempts: p.attempts, correct: p.correct };
  }
  return { turn: count(f.turn), done: count(f.done), shelf: Math.min(99, count(f.shelf)), progress,
    beds: Object.fromEntries(beds.map(bed => [bed.id, jobIsSound(f.beds?.[bed.id], bed) ? { ...f.beds[bed.id] } : null])) };
}

export function newJob(farm, bedId, crop, level) {
  const { total: totals, drink, box: boxes, rest, most } = plans[level], rng = new Rng(`farm:${bedId}:${crop}:${farm.turn}:${level}`);
  const total = rng.pick(totals);
  const fits = boxes.filter(k => Math.floor(total / k) >= 2 && Math.floor(total / k) <= most && (rest || total % k === 0));
  // From year 6 most harvests leave something for the hens.
  const uneven = fits.filter(k => total % k);
  return { crop, level, step: 0, total, drink: rng.pick(drink), box: rng.pick(rest && uneven.length && rng.int(1, 4) > 1 ? uneven : fits) };
}

// What the child is asked now. Litres are whole tenths, so nothing is lost in rounding.
export const waterAnswer = job => job.level === 3 ? job.total * job.drink / 10 : job.total * job.drink;
export const boxesOf = job => Math.floor(job.total / job.box);
export const restOf = job => job.total % job.box;

function spread(answer, step, rng, low = 0) {
  const at = rng.int(0, 3), start = Math.max(low, answer - at * step);
  return Array.from({ length: 4 }, (_, i) => Math.round((start + i * step) * 10) / 10);
}
// The same field shows the same choices, also after a break.
export function choices(job, what) {
  const rng = new Rng(`choice:${what}:${job.crop}:${job.total}:${job.drink}:${job.box}`);
  if (what === 'water') return spread(waterAnswer(job), job.level === 0 ? 1 : job.level === 3 ? job.drink / 2 : job.drink, rng, job.level === 3 ? .1 : 1);
  if (what === 'boxes') return spread(boxesOf(job), 1, rng, 1);
  return spread(restOf(job), 1, rng, 0);
}

export function check(job, answer) {
  if (job.step === 0) {
    const { rows, inRow } = answer;
    return whole(rows, 2, 10) && whole(inRow, 2, 10) && rows * inRow === job.total;
  }
  if (job.step === 1) return Math.abs(Number(answer.water) - waterAnswer(job)) < 1e-9;
  return Number(answer.boxes) === boxesOf(job) && (job.level < 2 || Number(answer.rest) === restOf(job));
}
const modes = ['tray_array', 'farm_water', 'farm_boxes'];

// One step on a field. The field only changes when the answer is right.
export function work(farm, bedId, answer) {
  const job = farm.beds[bedId];
  if (!job || job.step > 2) return { correct: false };
  const correct = check(job, answer);
  recordBusinessAttempt(farm, modes[job.step], correct);
  if (correct) {
    if (job.step === 0) Object.assign(job, { rows: answer.rows, inRow: answer.inRow });
    job.step++;
  }
  return { correct };
}

const roomFor = (shop, id) => Math.max(0, shop.stockLimit - (shop.stock[id] ?? 0));
export function stockOf(profile, bedId, crop) {
  if (bedId === 'grocery') return null;
  const shop = ensureShop(profile, bedId);
  return { have: shop.stock[crop] ?? 0, most: shop.stockLimit };
}

// Boxes that fit go to the pantry, free of charge. The rest is for the village.
export function supply(profile, shopId, id, count) {
  if (shopId === 'grocery') return { given: count, over: 0, saved: 0 };
  const shop = ensureShop(profile, shopId), given = Math.min(count, roomFor(shop, id));
  shop.stock[id] = (shop.stock[id] ?? 0) + given;
  shop.farmed = { ...shop.farmed, [id]: (shop.farmed?.[id] || 0) + given };
  return { given, over: count - given, saved: given * INGREDIENTS[id].unitCostCents };
}

export function bring(profile, farm, bedId) {
  const job = farm.beds[bedId];
  if (job?.step !== 3) return null;
  const load = supply(profile, bedId, job.crop, boxesOf(job));
  if (bedId === 'grocery') farm.shelf = Math.min(99, farm.shelf + load.given);
  farm.beds[bedId] = null;
  farm.turn++;
  farm.done++;
  return { ...load, crop: job.crop };
}

// The cow. Fill the churn exactly with the jugs that stand ready. Amounts are millilitres.
export function milkRound(farm, level) {
  const rng = new Rng(`milk:${farm.turn}:${farm.done}:${level}`);
  if (level < 2) return { goal: 1000 * (level ? rng.int(6, 12) : rng.int(3, 5)), jugs: level ? [5000, 2000, 1000] : [2000, 1000], carton: 2000 };
  const step = level === 2 ? 250 : 50;
  return { goal: level === 2 ? step * rng.pick([5, 6, 7, 9, 10, 11]) : step * rng.pick([25, 27, 31, 35, 37, 43]),
    jugs: level === 2 ? [1000, 500, 250] : [1000, 500, 100, 50], carton: 500 };
}
export function fillChurn(farm, round, poured) {
  const correct = poured.every(n => round.jugs.includes(n)) && poured.reduce((a, b) => a + b, 0) === round.goal;
  recordBusinessAttempt(farm, 'farm_milk', correct);
  return { correct, cartons: Math.max(1, Math.floor(round.goal / round.carton)) };
}

// The stall. Every friend knows the most they will pay. A low price sells many baskets,
// a high price few, and one price in between earns the most.
const friends = ['turtle', 'bunny', 'duckling', 'owl', 'monkey'];
export function earned({ limits, cost }, price) {
  const sold = limits.filter(most => most >= price).length;
  return { sold, sales: sold * price, cash: sold * (price - cost) };
}
export function stallRound(farm, level) {
  const rng = new Rng(`stall:${farm.turn}:${farm.progress.farm_price?.correct || 0}:${level}`), unit = level === 3 ? 50 : 100;
  const n = level ? 5 : 3;
  for (;;) {
    const limits = Array.from({ length: n }, () => rng.int(1, 6) * unit + (level > 1 ? unit : 0));
    const cost = level > 1 ? unit : 0, prices = [...new Set(limits)].sort((a, b) => a - b).filter(p => p > cost);
    const cash = prices.map(p => earned({ limits, cost }, p).cash), best = Math.max(...cash);
    // Three or more prices, one clear winner, and it is not always the lowest or the highest.
    if (prices.length < 3 || cash.filter(c => c === best).length > 1) continue;
    const at = cash.indexOf(best);
    if ((at === 0 || at === prices.length - 1) && rng.int(1, 3) > 1) continue;
    return { limits, cost, prices, best: prices[at], friends: rng.shuffle(friends).slice(0, n) };
  }
}
export function openStall(farm, round, price) {
  const result = earned(round, price), correct = price === round.best;
  recordBusinessAttempt(farm, 'farm_price', correct);
  return { ...result, correct };
}
