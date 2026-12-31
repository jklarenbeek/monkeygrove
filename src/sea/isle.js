import { hexes } from '../town/hex.js';
import { area, colours, col, kits, row, width } from '../town/plan.js';

// One island is twenty-five cells of land in five rows. The odd rows lie half a step to the right, so
// every cell has six neighbours. Sides run clockwise from east, as on the old coast.
export const cells = area, numbers = 64;
export const kinds = [...kits.map(k => k.id), 'land', 'stream', 'beacon', 'patch', 'sign'];
const integer = (n, max) => Number.isInteger(n) && n >= 0 && n < max;
const steps = [
  [[1, 0], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1]],
  [[1, 0], [1, 1], [0, 1], [-1, 0], [0, -1], [1, -1]],
];
export const beside = Array.from({ length: area }, (_, i) => steps[row(i) % 2].map(([dx, dz]) => {
  const x = col(i) + dx, z = row(i) + dz;
  return x >= 0 && x < width && z >= 0 && z < width ? z * width + x : -1;
}));
export const facing = k => (k + 3) % 6;
// Where the nineteen cells of an old coast lie on an island.
export const berth = hexes.map(({ q, r }) => (r + 2) * width + q + 2 + Math.floor(r / 2));

// Land remembers which of its sides are open: g grass, r road, w water, v village. Two cells are joined
// only when both are open to each other. Old land therefore keeps exactly the ways it had.
export const meadow = 'gggggg';
export const open = (sides, k, edge) => sides.slice(0, k) + edge + sides.slice(k + 1);
export function joined(land, i, k) {
  const edge = land[i]?.sides[k], j = beside[i][k];
  return edge && edge !== 'g' && land[j]?.sides[facing(k)] === edge ? edge : null;
}

// Every cell that can be reached from `start` along one kind of way.
export function network(land, start, edge) {
  const seen = new Set(land[start] ? [start] : []);
  for (const i of seen) beside[i].forEach((j, k) => { if (joined(land, i, k) === edge) seen.add(j); });
  return seen;
}

// New land joins its neighbours by itself. A road opens to roads and to front doors, a stream to streams.
// A side that was already open to this cell is met. Building on land keeps the ways that cross it, and
// nothing else about the neighbours changes.
const way = id => (id === 'road' ? 'r' : id === 'stream' ? 'w' : null);
const door = id => kits.some(k => k.id === id);
export function put(land, i, { id, paint = 0, style = 0 }) {
  if (!integer(i, area) || !kinds.includes(id)) return land;
  const next = [...land], mine = way(id);
  let sides = land[i]?.sides ?? meadow;
  beside[i].forEach((j, k) => {
    const other = land[j];
    if (!other) return;
    const back = facing(k), theirs = way(other.id), waiting = other.sides[back];
    const edge = mine && (theirs === mine || mine === 'r' && door(other.id)) ? mine
      : theirs === 'r' && door(id) ? 'r' : mine && waiting === mine ? mine : null;
    if (!edge) return;
    sides = open(sides, k, edge);
    if (waiting !== edge) next[j] = { ...other, sides: open(other.sides, back, edge) };
  });
  next[i] = { id, paint, style, sides };
  return next;
}

// A cell moves to an empty one and joins there afresh. Back in the mist, its old neighbours keep their ends open.
export function move(land, from, to) {
  if (!land[from] || land[to] || !integer(to, area)) return land;
  const { id, paint, style } = land[from], next = [...land];
  next[from] = null;
  return put(next, to, { id, paint, style });
}

const valid = c => !!c && kinds.includes(c.id) && integer(c.paint, colours.length) && integer(c.style, 3) &&
  typeof c.sides === 'string' && /^[grwv]{6}$/.test(c.sides);

// The one description of an island, for the save, for a file and later for a friend: numbers and sides, no
// words of a child. `from` names the old street or coast whose receipts belong to this island. One that rose from
// the mist has a number of its own instead (`no`). It keeps it for good, also when the child clears all the land.
export function write(isle) {
  if (!Array.isArray(isle?.land) || isle.land.length !== area || !isle.land.every(c => c === null || valid(c))) return null;
  const from = origin(isle.from);
  if (isle.from && !from || !from && isle.no != null && !integer(isle.no, numbers)) return null;
  return { v: 1, ...(from ? { from } : isle.no != null && { no: isle.no }), land: isle.land.flatMap((c, i) => (c ? [[i, kinds.indexOf(c.id), c.paint, c.style, c.sides]] : [])) };
}
const origin = from => (Array.isArray(from) && from.length === 2 && integer(from[0], 2) && integer(from[1], 32) ? [...from] : null);
export function read(raw) {
  if (raw?.v !== 1 || !Array.isArray(raw.land) || raw.land.length > area) return null;
  const land = Array(area).fill(null), from = origin(raw.from);
  if (raw.from !== undefined && !from || raw.no !== undefined && (from || !integer(raw.no, numbers))) return null;
  for (const piece of raw.land) {
    if (!Array.isArray(piece) || piece.length !== 5) return null;
    const [i, k, paint, style, sides] = piece, cell = { id: kinds[k], paint, style, sides };
    if (!integer(i, area) || land[i] || !integer(k, kinds.length) || !valid(cell)) return null;
    land[i] = cell;
  }
  return { land, from, ...(raw.no !== undefined && { no: raw.no }) };
}
