import { canSpend } from '../state.js';
import { kits, readTown } from '../town/plan.js';
import { builds, own } from './carry.js';
import { cells, read, write } from './isle.js';

// A child's islands in the save: { v, isles, shelf }. An island is its written description or null (mist).
// The shelf holds builds without an island. An old one waits there as [street|shore, number] and is read
// from the old save, which stays as it is. One that made room for another lies there written down.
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
  const before = { ...p }, keys = ['sea', 'town', 'bananas'];
  change();
  try {
    if (persist()) return true;
  } catch { /* A full or closed storage leaves the draft on the screen. */ }
  for (const key of keys) {
    if (Object.hasOwn(before, key)) p[key] = before[key];
    else delete p[key];
  }
  return false;
}

export function saveIsle(p, previous, n, land, expected, persist) {
  if (p.sea !== previous || !Number.isInteger(n) || n < 0 || n >= own) return false;
  const quote = cost(p, land);
  if (quote.total !== expected || !canSpend(p, quote.total)) return false;
  const sea = readSea(p), isle = { ...(sea.isles[n] || blank()), land };
  if (!write(isle)) return false;
  sea.isles[n] = land.some(Boolean) || isle.from ? isle : null;
  return commit(p, () => {
    p.sea = pack(p, sea);
    if (quote.total) {
      const town = readTown(p.town);
      p.town = { ...town, plans: [...town.plans, ...quote.plans] };
      p.bananas -= quote.total;
    }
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
