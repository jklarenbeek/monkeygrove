// The wild land around everything that has a job. The home island, the hours of the
// clock and the lesson boards were drawn by hand, and nothing here moves or changes one
// of those cells. This only turns open sea into hills, valleys, woods and fields.
// Pure text in, text out, and always the same land for the same map.
//
//   3 4 5     grass one, two and three steps high
//   F G I J   a tree on the ground, or one, two and three steps high
//   C         a field of wheat, open to walk through
//   6         the ground below the great sight of a lesson world (sights.js), also on its own island
//   7         the place on an islet for something small (islets.js)
import { at } from '../atlas/origin.js';
import { hidden, hourAt, placeOf } from '../atlas/dial.js';

const HILL = ['.', '3', '4', '5'], TREE = ['F', 'G', 'I', 'J'];
export const WILD = Object.fromEntries([...HILL.slice(1).map((ch, i) => [ch, { h: i + 1 }]),
  ...TREE.map((ch, h) => [ch, { h, tree: true }]), ['C', { h: 0, crop: true }], ['6', { h: 1, sight: true }], ['7', { h: 1, small: true }]]);
const STEPS = { 1: 1, 2: 2 };
const heightOf = ch => WILD[ch]?.h ?? STEPS[ch] ?? 0;

// Smooth value noise from whole numbers. No random stream of a game is touched.
const hash = (x, z, s) => {
  let n = Math.imul(x + 101, 374761393) ^ Math.imul(z + 211, 668265263) ^ Math.imul(s + 1, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1103515245);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
export function noise(x, z, size, s = 0) {
  const u = x / size, v = z / size, a = Math.floor(u), b = Math.floor(v);
  const f = t => t * t * (3 - 2 * t), p = f(u - a), q = f(v - b);
  const mix = (m, n, t) => m + (n - m) * t;
  return mix(mix(hash(a, b, s), hash(a + 1, b, s), p), mix(hash(a, b + 1, s), hash(a + 1, b + 1, s), p), q);
}

// Every island has a shape, a height and a kind of wood. `rows` plants in rows and columns.
//   to: how far the land may reach from its middle, [west, east, north, south]
const lands = [
  { id: 'home', ...at(20, 9), to: [25, 25, 15, 16], hill: 3, wood: .56, brook: true, trees: ['oak', 'pine'] },
  { id: 'tide', ...placeOf('tide'), to: [10, 9, 5, 9], hill: 1, wood: .2, trees: ['palm'], sand: true },
  { id: 'garden', ...placeOf('garden'), to: [9, 9, 13, 6], hill: 1, wood: .9, trees: ['fruit'], rows: true },
  { id: 'stump', ...placeOf('stump'), to: [8, 6, 5, 8], hill: 2, wood: .75, trees: ['oak', 'birch'] },
  { id: 'vines', ...placeOf('vines'), to: [8, 14, 9, 6], hill: 3, wood: .3, trees: ['oak'], steps: true },
  { id: 'coast', ...placeOf('coast'), to: [6, 10, 9, 8], hill: 3, wood: .5, trees: ['pine'] },
  { id: 'moon', ...placeOf('moon'), to: [7, 11, 5, 14], hill: 3, wood: .6, trees: ['pine', 'birch'] },
  { id: 'mill', ...placeOf('mill'), to: [8, 8, 6, 14], hill: 1, wood: .3, trees: ['oak'], wheat: true },
  { id: 'bloom', ...placeOf('bloom'), to: [7, 8, 9, 8], hill: 2, wood: .62, trees: ['blossom'] },
  { id: 'cape', ...placeOf('cape'), to: [10, 7, 14, 6], hill: 3, wood: .6, trees: ['pine', 'birch'] },
  { id: 'stars', ...placeOf('stars'), to: [8, 8, 13, 8], hill: 3, wood: .35, trees: ['pine'] },
];
const spread = ({ x, z, to }, cx, cz) => {
  const dx = cx - x, dz = cz - z, a = dx / to[dx < 0 ? 0 : 1], b = dz / to[dz < 0 ? 2 : 3];
  return Math.sqrt(a * a + b * b); // asked for thousands of tiles: hypot takes ten times as long
};
// The middle and half the size of an island, for the map on paper.
export const reach = id => {
  const { x, z, to: [w, e, n, s] } = lands.find(l => l.id === id) || { ...placeOf(id), to: [3, 3, 3, 3] };
  return { x: x + (e - w) / 2, z: z + (s - n) / 2, w: (w + e) / 2, d: (n + s) / 2 };
};
// On which hour of the clock does somebody stand? The wild land belongs to its own island,
// also where another middle is nearer. Town, beach, bridges and the thirteenth hour follow the dial.
export function islandAt(spot) {
  const hour = hourAt(spot), land = landAt(spot.x, spot.z);
  if (land.hour === hour || fixed.some(b => spot.x >= b.x0 && spot.x <= b.x1 && spot.z >= b.z0 && spot.z <= b.z1)) return hour;
  return spread(land, spot.x, spot.z) < 1.3 ? land.hour ?? 0 : hour;
}
// Asked for the same tiles again and again, so the answers are kept.
const owners = [];
export function landAt(x, z) {
  if (!(x >= 0 && x < 256 && z >= 0 && Number.isInteger(x) && Number.isInteger(z))) return nearestLand(x, z);
  return owners[z * 256 + x] ??= nearestLand(x, z);
}
function nearestLand(x, z) {
  let best = lands[0], far = spread(best, x, z);
  for (let i = 1; i < lands.length; i++) {
    const next = spread(lands[i], x, z);
    if (next < far) { best = lands[i]; far = next; }
  }
  return best;
}

// Water with a reason: the village pond, around the two islets that wait for a bridge, below the town and
// its coast, around the thirteenth hour, which stays a secret, and before Music Beach.
const box = (x0, x1, z0, z1) => ({ x0, x1, z0, z1 });
const [w0, e0, pond] = [at(0, 12), at(31, 8), at(9, 8)];
const sea = [box(pond.x, pond.x + 3, pond.z, pond.z + 4), box(w0.x, w0.x + 6, w0.z, w0.z + 4), box(e0.x, e0.x + 8, e0.z, e0.z + 3), box(60, 999, 25, 39),
  box(hidden.x - 6, hidden.x + 6, 0, hidden.z + 5), box(hidden.x - 2, hidden.x + 2, 0, placeOf('stump').z - 3), box(0, 999, 55, 999)];

const [town, beach] = ['town', 'strand'].map(placeOf);
const fixed = [box(town.x - 6, 999, town.z - 6, town.z + 6), box(0, 999, beach.z - 6, 999), box(hidden.x - 4, hidden.x + 4, 0, hidden.z + 4)];
const near = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const ring = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];

let last = null;
// The island is built again after every visit, almost always from the same map.
const square = n => Array.from({ length: (2 * n + 1) ** 2 }, (_, i) => [i % (2 * n + 1) - n, Math.floor(i / (2 * n + 1)) - n]);
export function grow(rows) {
  const map = rows.join('\n');
  if (last?.map !== map) last = { map, land: cultivate(rows) };
  return last.land;
}

function cultivate(rows) {
  const old = rows.map(row => [...row]), grid = old.map(row => [...row]);
  const depth = grid.length, width = grid[0].length, key = (x, z) => z * width + x;
  const is = (x, z) => grid[z]?.[x] ?? '#', was = (x, z) => old[z]?.[x] ?? '#';
  const owner = new Map(), fresh = [];
  for (let z = 0; z < depth; z++) for (let x = 0; x < width; x++) if (!'#V'.includes(was(x, z))) owner.set(key(x, z), landAt(x, z).id);

  // 1. The shape. Nearest cells first, so two islands meet halfway and keep a strait.
  const wish = [];
  for (let z = 1; z < Math.min(depth, 72) - 1; z++) for (let x = 1; x < Math.min(width, 70) - 1; x++) {
    if (was(x, z) !== '#' || sea.some(b => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1)) continue;
    if (ring.some(([a, b]) => was(x + a, z + b) === 'V')) continue;
    const land = landAt(x, z), far = spread(land, x, z) + (noise(x, z, 5, 1) - .5) * .5 + (noise(x, z, 2.3, 2) - .5) * .16;
    // A brook winds over the home island and leaves a valley.
    const brook = land.brook && Math.abs(noise(x, z, 8, 3) - .5) < .02;
    if (far < 1 && !brook) wish.push({ x, z, land, far });
  }
  for (const c of wish.sort((a, b) => a.far - b.far || a.z - b.z || a.x - b.x)) {
    let free = true;
    for (let dz = -2; dz <= 2 && free; dz++) for (let dx = -2; dx <= 2; dx++) {
      const o = owner.get(key(c.x + dx, c.z + dz));
      if (o && o !== c.land.id) { free = false; break; }
    }
    if (!free) continue;
    owner.set(key(c.x, c.z), c.land.id);
    fresh.push(c);
  }
  // Only land that hangs together with its own island. No crumbs in the sea.
  const linked = new Set(), all = new Map(fresh.map(c => [key(c.x, c.z), c]));
  const queue = fresh.filter(c => near.some(([a, b]) => !'#V'.includes(was(c.x + a, c.z + b))));
  for (const c of queue) {
    if (linked.has(c)) continue;
    linked.add(c);
    for (const [a, b] of near) { const n = all.get(key(c.x + a, c.z + b)); if (n && !linked.has(n)) queue.push(n); }
  }
  const land = fresh.filter(c => linked.has(c));

  // 2. The heights. One step at a time beside each other, never in front of a place with a job.
  const high = new Map();
  for (const c of land) {
    const { hill, steps } = c.land;
    let h = steps ? Math.floor(((c.x - c.land.x) + (c.land.z - c.z) + 40) / 3) % (hill + 1)
      : Math.floor(Math.max(0, noise(c.x, c.z, 6, 4) * 1.75 - .42) * (hill + .6));
    h = Math.min(h, hill);
    while (h > 1 && Array.from({ length: h }, (_, k) => was(c.x - k - 1, c.z - k - 1)).some(ch => ch !== '#')) h--;
    high.set(key(c.x, c.z), h);
  }
  // The great sight of a lesson world stands on its island too, near the gate. It rises on new land
  // where nothing with a job lies beside it or behind it.
  const pads = new Set(), view = new Set();
  for (const id of ['tide', 'garden', 'stump', 'vines']) {
    const gate = placeOf(id);
    let best = null;
    for (const c of land) {
      if (c.land.id !== id) continue;
      const room = square(1).every(([a, b]) => high.has(key(c.x + a, c.z + b)));
      if (!room || square(1).some(([a, b]) => [1, 2, 3].some(k => was(c.x + a - k, c.z + b - k) !== '#'))) continue;
      const far = Math.hypot(c.x - gate.x, c.z - gate.z);
      if (!best || far < best.far) best = { x: c.x, z: c.z, far };
    }
    if (!best) continue;
    for (const [a, b] of square(1)) {
      const k = key(best.x + a, best.z + b);
      pads.add(k); high.set(k, 1);
      for (let n = 0; n < 3; n++) view.add(key(best.x + a + n, best.z + b + n));
    }
  }
  for (let again = true; again;) {
    again = false;
    for (const c of land) for (const [a, b] of near) {
      const k = key(c.x, c.z), ch = was(c.x + a, c.z + b);
      const top = high.get(key(c.x + a, c.z + b)) ?? ('#V'.includes(ch) ? 9 : heightOf(ch));
      if (high.get(k) > top + 1) { high.set(k, top + 1); again = true; }
    }
  }
  for (const c of land) grid[c.z][c.x] = pads.has(key(c.x, c.z)) ? '6' : HILL[high.get(key(c.x, c.z))];

  // 3. What grows there. A tree is solid. It never closes a way and never hides one.
  const open = (x, z) => { const ch = is(x, z); return ch !== '#' && !WILD[ch]?.tree && !'HQT'.includes(ch); };
  const closes = (x, z) => {
    const walk = ring.map(([a, b]) => open(x + a, z + b) && Math.abs(heightOf(is(x + a, z + b)) - heightOf(is(x, z))) <= 1);
    let parts = 0;
    for (let i = 0; i < 8; i += 2) { // the four straight neighbours must hang together around the tree
      const k = i + 1;
      if (walk[k] && !(walk[(k + 1) % 8] && walk[(k + 2) % 8])) parts++;
    }
    return parts > 1;
  };
  for (const c of land) {
    if (view.has(key(c.x, c.z))) continue; // the sight stays in sight
    const h = high.get(key(c.x, c.z)), { wood, rows: orchard, wheat } = c.land;
    const edge = near.some(([a, b]) => { const ch = was(c.x + a, c.z + b); return ch !== '#'; });
    if (wheat && !h && !edge && noise(c.x, c.z, 4, 6) > .4) { grid[c.z][c.x] = 'C'; continue; }
    const here = orchard ? (c.x - c.land.x + 40) % 2 === 0 && (c.z - c.land.z + 40) % 3 === 0
      : noise(c.x, c.z, 4.5, 5) < wood && hash(c.x, c.z, 7) < .58;
    if (!here || edge) continue;
    if (Array.from({ length: 2 + h }, (_, k) => was(c.x - k - 1, c.z - k - 1)).some(ch => ch !== '#')) continue;
    if (!closes(c.x, c.z)) grid[c.z][c.x] = TREE[h];
  }
  return Object.freeze(grid.map(row => row.join('')));
}

// The country around a lesson board. The board itself stays exactly as it was, in size,
// in place and in every walking distance. Hills and woods rise behind it. In front of it
// lies a low shore, so nothing ever stands between the child and a number.
export const RIM = 6;
const country = {
  tide: { hill: 1, wood: .2, water: .5 }, farm: { hill: 2, wood: .5, water: .3 }, garden: { hill: 2, wood: .8, rows: true, water: .34 },
  stump: { hill: 2, wood: .95, water: .36 }, vines: { hill: 3, wood: .35, steps: true, water: .34 },
};
// Everything that was sea on the board itself is there to look at, its outer edge too.
export const beyond = (board, x, z) => (board[z - RIM]?.[x - RIM] ?? '#') === '#';
export function surround(rows, theme, seed, islets = 0) {
  const { hill, wood, rows: orchard, steps, water } = country[theme] || country.garden;
  const w = rows[0].length, d = rows.length, s = seed % 9973;
  const board = (x, z) => rows[z]?.[x] ?? '#';
  const out = [];
  for (let z = -RIM; z < d + RIM; z++) {
    let line = '';
    for (let x = -RIM; x < w + RIM; x++) {
      if (board(x, z) !== '#') { line += board(x, z); continue; }
      const back = Math.max(0, 1 - x, 1 - z), front = Math.max(0, x - w + 2, z - d + 2);
      const n = noise(x + 40, z + 40, 3.6, s), inside = !back && !front;
      const reach = Math.max(back, front) / (front ? RIM - 2 : RIM + 1) + (n - .5) * 1.1;
      // A cove or a bite in the board stays water, and so does the open side of the country.
      if (inside || reach > .92 || noise(x + 40, z + 40, 4.4, s + 1) < water * (front ? 1.15 : .8)) { line += '#'; continue; }
      // Another ground than the board, so everybody sees where the lesson ends.
      if (front) { line += { tide: '#', stump: '.' }[theme] ?? ','; continue; }
      let h = steps ? Math.min(hill, back >> 1) : Math.min(hill, Math.max(0, Math.round((back - 1) * .55 + (n - .5) * 1.6)));
      h = Math.min(h, back);
      const here = orchard ? (x + 40) % 2 === 0 && (z + 40) % 2 === 0 : hash(x, z, s) < wood * .5;
      line += back > 1 && here ? TREE[h] : HILL[h];
    }
    out.push(line);
  }
  const land = stand(tidy(out, board), board, w, d, theme, s);
  return islets ? settle(land, board, s, islets) : land;
}

// Room for one great sight behind the board: nine tiles, a clear border and no tree before it.
// It rises on the far side, so it can hide the sea and the woods but never a number. And to the
// left or the right, because the question hangs over the middle on a wide screen.
export const SIGHTS = ['tide', 'garden', 'stump', 'vines', 'business'];
function stand(rows, board, w, d, theme, s) {
  if (!SIGHTS.includes(theme)) return rows;
  const grid = rows.map(row => [...row]);
  const lesson = [], pad = [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => [a, b]));
  for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) if (board(x, z) !== '#') lesson.push({ x, z });
  const across = lesson.map(c => c.x - c.z), side = hash(s, 5, 1) < .5 ? -1 : 1,
    aim = (Math.min(...across) + Math.max(...across)) / 2 + side * (4.5 + hash(s, 6, 1) * 2);
  let best = null;
  for (let z = 1 - RIM + 1; z < d; z++) for (let x = 1 - RIM + 1; x < w; x++) {
    if (x > -2 && z > -2) continue; // behind the board or beside its far edges
    // Not on the lesson, not against it, and with no part of it straight behind.
    if (lesson.some(c => (Math.abs(c.x - x) < 3 && Math.abs(c.z - z) < 3) || (c.x + c.z < x + z + 3 && Math.abs(c.x - c.z - x + z) < 4))) continue;
    const score = Math.abs(x - z - aim) - (x + z) * .7;
    if (!best || score < best.score) best = { x, z, score };
  }
  if (!best) return rows;
  const at = (x, z) => grid[z + RIM]?.[x + RIM], set = (x, z, ch) => { if (at(x, z) !== undefined && board(x, z) === '#') grid[z + RIM][x + RIM] = ch; };
  for (let k = -2; k < 5; k++) for (let a = -2; a < 3; a++) for (const [x, z] of [[best.x + k + a, best.z + k], [best.x + k, best.z + k + a]]) {
    const land = WILD[at(x, z)];
    if (land?.tree) set(x, z, HILL[land.h]);
  }
  for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) {
    if (at(best.x + a, best.z + b) === '#' && Math.abs(a) + Math.abs(b) < 4) set(best.x + a, best.z + b, '.');
  }
  for (const [a, b] of pad) set(best.x + a, best.z + b, '6');
  return grid.map(row => row.join(''));
}

// Little islands of their own in the open water of a lesson: company on the horizon, with
// a clear channel around them. A tree only where it stands in front of nothing.
const shape = ['#..#', '.G3.', '#37.', '##..'];
function settle(rows, board, s, count) {
  const grid = rows.map(row => [...row]), n = shape.length;
  const free = [];
  for (let z = 0; z + n <= grid.length; z++) for (let x = 0; x + n <= grid[0].length; x++) free.push([hash(x, z, s + 3), x, z]);
  for (const [, x, z] of free.sort((a, b) => a[0] - b[0])) {
    if (!count) break;
    let open = true;
    for (let b = -2; b < n + 2; b++) for (let a = -2; a < n + 2; a++) if ((grid[z + b]?.[x + a] ?? '#') !== '#') open = false;
    if (!open) continue;
    const turn = hash(x, z, s + 4) < .5;
    shape.forEach((row, b) => [...row].forEach((_, a) => {
      let ch = turn ? shape[a][b] : row[a];
      if (ch === '#') return;
      if (ch === 'G' && [1, 2, 3, 4, 5].some(k => board(x + a - k - RIM, z + b - k - RIM) !== '#')) ch = '3';
      grid[z + b][x + a] = ch;
    }));
    count--;
  }
  return grid.map(row => row.join(''));
}

// A few loose blocks in the sea look like a mistake. Land that hangs together with the
// board stays, and so does an islet that is large enough to be one.
function tidy(rows, board) {
  const grid = rows.map(row => [...row]), seen = new Set();
  grid.forEach((row, z) => row.forEach((_, x) => {
    if (row[x] === '#' || seen.has(z * 99 + x)) return;
    const part = [[x, z]];
    let kept = false;
    seen.add(z * 99 + x);
    for (const [px, pz] of part) {
      if (board(px - RIM, pz - RIM) !== '#') kept = true;
      for (const [a, b] of near) {
        const nx = px + a, nz = pz + b;
        if ((grid[nz]?.[nx] ?? '#') === '#' || seen.has(nz * 99 + nx)) continue;
        seen.add(nz * 99 + nx);
        part.push([nx, nz]);
      }
    }
    if (!kept && part.length < 5) for (const [px, pz] of part) grid[pz][px] = '#';
  }));
  return grid.map(row => row.join(''));
}
