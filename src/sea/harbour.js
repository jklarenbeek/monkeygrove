import { numberOf, view } from './deals.js';
import { beside, cells, facing } from './isle.js';
import { readSea } from './save.js';

// One harbour market for all islands of a child. The cart takes the longest road there is, the boat the longest
// river, wherever they lie. The store and the orders of the day belong to the child, as they always did.
export function longest(land, edge) {
  let best = [];
  for (let start = 0; start < cells; start++) {
    if (!land[start]?.sides.includes(edge)) continue;
    const from = new Map([[start, -1]]);
    let end = start;
    for (const i of from.keys()) {
      end = i;
      beside[i].forEach((j, k) => {
        if (land[i].sides[k] === edge && land[j]?.sides[facing(k)] === edge && !from.has(j)) from.set(j, i);
      });
    }
    const path = [];
    for (let i = end; i >= 0; i = from.get(i)) path.push(i);
    if (path.length > best.length) best = path.reverse();
  }
  return best;
}

export function harbour(p) {
  const isles = readSea(p).isles.flatMap((isle, n) => (isle?.land.some(Boolean) ? [{ n, no: numberOf(isle), ...view(isle) }] : []));
  const best = edge => isles.map(({ n, tiles }) => ({ n, land: tiles, path: longest(tiles, edge) }))
    .reduce((a, b) => (b.path.length > a.path.length ? b : a), { n: null, land: null, path: [] });
  const has = id => isles.some(({ tiles, info }) => [...info.connected].some(i => tiles[i].id === id));
  const ways = [best('r'), best('w')];
  return { built: isles.length > 0, ways, paths: ways.map(({ path }) => (path.length ? path : [0])),
    extra: [has('garden'), has('fountain')], ice: isles.some(({ info }) => info.visitors > 0),
    // Crates that still stand in an old yard are sold first. Nothing a child has picked is left behind.
    yards: book => [0, 1].map(i => Math.max(0, book.yards.findIndex(({ crates }) => crates[i]))) };
}
