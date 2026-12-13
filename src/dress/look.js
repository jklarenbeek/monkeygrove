import { canSpend } from '../state.js';
import { readGrove } from '../atlas/grove.js';
import { base, fits, item, rack, slots } from './catalog.js';

// Only presentation crosses this boundary. Never deserialize into a profile.
const record = (obj, keys) => obj && typeof obj === 'object' && !Array.isArray(obj) &&
  Object.keys(obj).length === keys.length && keys.every(k => Object.hasOwn(obj, k));
function valid(look) {
  return record(look, slots) && slots.every(k => {
    const it = item(k, look[k]);
    return it ? fits(look.creature, k, it) : look[k] === null && base[k] === null;
  });
}
export function encodeLook(look) {
  if (!valid(look)) return null;
  const parts = Object.fromEntries(slots.map(k => [k, look[k]]));
  return JSON.stringify({ v: 1, kind: 'look', parts });
}
export function decodeLook(text) {
  if (typeof text !== 'string' || text.length > 320) return null;
  try {
    const data = JSON.parse(text);
    if (record(data, ['v', 'kind', 'parts']) && data.v === 1 && data.kind === 'look' && valid(data.parts)) {
      return data.parts;
    }
  } catch { /* discard a broken favourite */ }
  return null;
}

function owns(p, it) {
  if (!it.price) return true;
  if (it.bit) return !!(readGrove(p.groveLand).dyes & it.bit);
  const bag = p.owned?.[it.bag];
  return Array.isArray(bag) && bag.includes(it.id);
}
export function wearing(p) {
  const b = readGrove(p.groveLand);
  const current = { ...base };
  for (const k of slots) {
    const it = k === 'scarf' || k === 'paint' ? rack[k][b[k]] : item(k, p.avatar[k]);
    if (it && fits(current.creature, k, it) && owns(p, it)) current[k] = it.id;
  }
  return current;
}
export function pigments(look) {
  const index = k => look[k] === null ? null : rack[k].findIndex(x => x.id === look[k]);
  return { scarf: index('scarf'), paint: index('paint') };
}
export function shuffle(p, random = Math.random) {
  const look = { ...base };
  for (const k of slots) {
    const ids = rack[k].filter(it => fits(look.creature, k, it) && owns(p, it)).map(it => it.id);
    if (base[k] === null) ids.push(null);
    look[k] = ids[Math.floor(random() * ids.length)];
  }
  return look;
}

// Each dye is one purchase even when used on both scarf and cheeks.
export function quote(p, look) {
  if (!valid(look)) return null;
  const needed = new Map();
  for (const k of slots) {
    const it = item(k, look[k]);
    if (it && !owns(p, it)) needed.set(it.bag + '/' + it.id, it);
  }
  const items = [...needed.values()];
  return { items, total: items.reduce((sum, it) => sum + it.price, 0) };
}

function commit(p, patch, save) {
  const before = { ...p };
  Object.assign(p, patch);
  try {
    if (save()) return true;
  } catch { /* roll back a failed storage write */ }
  for (const k of Object.keys(patch)) {
    if (Object.hasOwn(before, k)) p[k] = before[k];
    else delete p[k];
  }
  return false;
}

export function wear(p, look, expected, save) {
  const q = quote(p, look);
  if (!q || q.total !== expected || !canSpend(p, q.total)) return false;
  const book = readGrove(p.groveLand);
  const owned = { ...p.owned };
  for (const it of q.items) {
    if (it.bit) book.dyes |= it.bit;
    else owned[it.bag] = [...(Array.isArray(owned[it.bag]) ? owned[it.bag] : []), it.id];
  }
  const avatar = { ...p.avatar };
  for (const k of slots) if (k !== 'scarf' && k !== 'paint') avatar[k] = look[k];
  if (avatar.pet === avatar.creature) avatar.pet = null;
  return commit(p, {
    avatar, owned, groveLand: Object.assign(book, pigments(look)), bananas: p.bananas - q.total,
  }, save);
}

export const limit = 6;
export function favourites(p) {
  const list = Array.isArray(p.outfits) ? p.outfits.slice(0, limit) : [];
  return [...new Set(list.map(decodeLook).filter(l => quote(p, l)?.total === 0).map(encodeLook))];
}
export function toggleHeart(p, look, save) {
  if (quote(p, look)?.total !== 0) return false;
  const key = encodeLook(look), outfits = favourites(p);
  const i = outfits.indexOf(key);
  if (i !== -1) outfits.splice(i, 1);
  else if (outfits.length < limit) outfits.push(key);
  else return false;
  return commit(p, { outfits }, save);
}
