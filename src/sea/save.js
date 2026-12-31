import { gardenPrize } from '../atlas/grove.js';
import { canSpend } from '../state.js';
import { kits, readTown } from '../town/plan.js';
import { builds, own } from './carry.js';
import { deserved, ledger, nextNumber, numberOf, quote, served, sign } from './deals.js';
import { cells, numbers, read, write } from './isle.js';

// A child's islands in the save: { v, isles, shelf, done }. An island is its written description or null (mist).
// The shelf holds builds without an island. An old one waits there as [street|shore, number] and is read
// from the old save, which stays as it is. One that made room for another lies there written down.
// `done` holds the receipts, by the number of the island (deals.js).
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const blank = () => ({ land: Array(cells).fill(null), from: null });

export function readSea(p) {
  const old = builds(p), find = ref => old.find(b => same(b.from, ref)), raw = p?.sea;
  if (raw?.v !== 1 || !Array.isArray(raw.isles)) {
    return { isles: Array.from({ length: own }, (_, i) => old[i] || null), shelf: old.slice(own) };
  }
  const isles = Array.from({ length: own }, (_, i) => read(raw.isles[i]));
  const shelf = (Array.isArray(raw.shelf) ? raw.shelf : []).map(item => (Array.isArray(item) ? find(item) : read(item))).filter(Boolean);
  return { isles, shelf };
}

// The islands for a file that moves to another device. A file does not carry the old shores, so every build is
// written out whole. Reading a file goes through here too: a plan nobody paid for becomes plain land.
export function portable(p) {
  const { plans } = readTown(p.town), fair = isle => write({ ...isle, land: isle.land.map(c => (
    c && kits.some(k => k.id === c.id && k.price && !plans.includes(c.id)) ? { ...c, id: 'land' } : c)) });
  const { isles, shelf } = readSea(p);
  if (!isles.some(Boolean) && !shelf.length) return null;
  return { v: 1, isles: isles.map(isle => (isle ? fair(isle) : null)), shelf: shelf.slice(0, numbers).map(fair), done: ledger(p) };
}

function pack(p, { isles, shelf }) {
  const old = builds(p), text = isle => JSON.stringify(write(isle));
  return { ...p.sea, v: 1, isles: isles.map(isle => (isle ? write(isle) : null)),
    shelf: shelf.map(isle => (isle.from && old.some(b => same(b.from, isle.from) && text(b) === text(isle)) ? [...isle.from] : write(isle))) };
}

// A plan is bought once, for every island, as it was for every street.
export function cost(p, land) {
  const { plans } = readTown(p.town);
  const needed = kits.filter(k => k.price && !plans.includes(k.id) && land.some(c => c?.id === k.id));
  return { plans: needed.map(k => k.id), total: needed.reduce((sum, k) => sum + k.price, 0) };
}

// Everything changes together or nothing does.
function commit(p, change, persist) {
  const before = { ...p }, keys = ['sea', 'town', 'bananas', 'groveLand'];
  const prize = change();
  try {
    if (persist(prize || null)) return true;
  } catch { /* A full or closed storage leaves the draft on the screen. */ }
  for (const key of keys) {
    if (Object.hasOwn(before, key)) p[key] = before[key];
    else delete p[key];
  }
  return false;
}

export function saveIsle(p, previous, n, land, expected, persist) {
  if (p.sea !== previous || !Number.isInteger(n) || n < 0 || n >= own) return false;
  const bill = cost(p, land);
  if (bill.total !== expected || !canSpend(p, bill.total)) return false;
  const sea = readSea(p), isle = { ...(sea.isles[n] || blank()), land };
  if (numberOf(isle) === undefined && land.some(Boolean)) isle.no = nextNumber(p, sea);
  if (!write(isle)) return false;
  // An island keeps its number when all its land is cleared. Building it again cannot earn the same twice.
  sea.isles[n] = numberOf(isle) === undefined ? null : isle;
  const gift = deserved(p, isle);
  return commit(p, () => {
    p.sea = pack(p, sea);
    if (gift) p.sea = sign(p, p.sea, numberOf(isle), gift);
    if (bill.total) {
      const town = readTown(p.town);
      p.town = { ...town, plans: [...town.plans, ...bill.plans] };
      p.bananas -= bill.total;
    }
    return gift ? gardenPrize(p, 0) : null;
  }, persist);
}

// An island and a build on the shelf change places. An island of mist only takes the build.
export function swap(p, previous, n, k, persist) {
  if (p.sea !== previous || !Number.isInteger(n) || n < 0 || n >= own) return false;
  const sea = readSea(p), item = sea.shelf[k], was = sea.isles[n];
  if (!item) return false;
  sea.shelf.splice(k, 1, ...(was ? [was] : []));
  sea.isles[n] = item;
  return commit(p, () => { p.sea = pack(p, sea); }, persist);
}

// An order of one of the three neighbours, once for each island. The sum is worked out again when it is paid.
export function serve(p, previous, n, who, answer, persist) {
  if (p.sea !== previous || ![0, 1, 2].includes(who)) return false;
  const sea = readSea(p), isle = sea.isles[n], no = numberOf(isle);
  if (!Number.isInteger(no) || served(p, no, who)) return false;
  const { ready, profit } = quote(isle, who);
  if (!ready || answer !== profit || !Number.isSafeInteger(p.bananas) || p.bananas < 0 || !Number.isSafeInteger(p.bananas + profit)) return false;
  return commit(p, () => {
    p.sea = sign(p, pack(p, sea), no, 1 << who);
    return gardenPrize(p, profit);
  }, persist);
}
