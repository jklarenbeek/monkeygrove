// The island clock. Twelve places lie around the home island, one at every hour. The order of
// the list gives the hour, and `x`, `z` is the middle of the land.
import { at } from './origin.js';

export const places = [
  { id: 'stump', icon: '🥥', ...at(33, -9) },
  { id: 'coast', icon: '🏮', ...at(43, -9) },
  { id: 'town', icon: '🏗️', ...at(50, 6) },
  { id: 'moon', icon: '🐳', ...at(42, 12) },
  { id: 'vines', icon: '🍇', ...at(33, 25) },
  { id: 'strand', icon: '🦀', ...at(22, 37) },
  { id: 'tide', icon: '🌊', ...at(11, 25) },
  { id: 'mill', icon: '🐢', ...at(-6, 19) },
  { id: 'bloom', icon: '🌸', ...at(-9, 5) },
  { id: 'cape', icon: '🦉', ...at(-5, -7) },
  { id: 'garden', icon: '🌻', ...at(11, -9) },
  { id: 'stars', icon: '🌠', ...at(22, -12) },
].map((p, i) => ({ ...p, hour: i + 1 }));
export const placeOf = id => places.find(p => p.id === id);

// The thirteenth hour lies behind the first one. At sea there is nothing to see until the clock strikes.
export const hidden = { id: 'hour', icon: '✨', hour: 13, ...at(33, -20) };
// The door to the wheels under the clock, on the square of the home island.
export const hatch = at(20, 10);

// A bridge runs in a straight line over water. `from` and `to` are the cells of land at its ends.
const bridge = (id, colour, from, to) => ({ id, colour, from: at(...from), to: at(...to) });
export const bridges = [
  bridge('stump', 0xf3704b, [33, 1], [33, -6]),
  bridge('coast', 0xffd451, [36, -9], [40, -9]),
  bridge('town', 0x13cdbb, [38, 6], [47, 6]),
  bridge('moon', 0x6f8be8, [33, 12], [39, 12]),
  bridge('vines', 0x9c6ade, [33, 12], [33, 22]),
  bridge('strand', 0xffb52b, [22, 16], [22, 31]),
  bridge('tide', 0x149ecc, [11, 17], [11, 22]),
  bridge('rim-7', 0x14acb4, [-2, 22], [10, 22]),
  bridge('rim-8', 0x14acb4, [-7, 9], [-7, 16]),
  bridge('bloom', 0xf46d63, [1, 6], [-5, 6]),
  bridge('rim-9', 0x9161da, [-7, 2], [-7, -3]),
  bridge('rim-10', 0x9161da, [-2, -9], [8, -9]),
  bridge('garden', 0x3cba6c, [11, 1], [11, -6]),
  bridge('stars', 0x7c83f5, [22, 1], [22, -9]),
];
export const lastBridge = bridge('hour', 0xfff3b0, [33, -12], [33, -17]);
export const bridgeOf = id => bridges.find(b => b.id === id);

// The cells of water below a bridge, from the home side to the far side.
export function planks({ from, to }) {
  const dx = Math.sign(to.x - from.x), dz = Math.sign(to.z - from.z), cells = [];
  for (let x = from.x + dx, z = from.z + dz; x !== to.x || z !== to.z; x += dx, z += dz) cells.push({ x, z });
  return cells;
}

// Round land of seven rows. The villages are a little larger.
const islet = [1, 2, 3, 3, 3, 2, 1];
const green = [[-1, 2], [-3, 3], [-4, 4], [-4, 4], [-4, 4], [-4, 4], [-3, 4], [-2, 2]];
const size = { width: 70, depth: 72 };

export function lay(grid, { x, z }, rows, ch, top = -3) {
  rows.forEach((w, j) => {
    const [a, b] = Array.isArray(w) ? w : [-w, w];
    grid[z + top + j].fill(ch, x + a, x + b + 1);
  });
}

// Put the home island in the middle of the dial and lay the small islands around it. The four maths
// islands, the beach and a town of your own lay their own land.
export function sea(rows, struck) {
  const grid = Array.from({ length: size.depth }, () => Array(size.width).fill('#'));
  const { x: left, z: top } = at(0, 0);
  rows.forEach((row, z) => [...row].forEach((ch, x) => { grid[top + z][left + x] = ch; }));
  for (const id of ['coast', 'town', 'moon', 'stars']) lay(grid, placeOf(id), islet, '.');
  for (const id of ['mill', 'bloom', 'cape']) lay(grid, placeOf(id), green, '.');
  if (struck) lay(grid, hidden, [2, 3, 4, 4, 4, 3, 2], '.');
  return grid;
}

export function span(grid, struck) {
  for (const b of struck ? [...bridges, lastBridge] : bridges) {
    for (const { x, z } of planks(b)) grid[z][x] = 'V';
    for (const { x, z } of [b.from, b.to]) if ('.,'.includes(grid[z][x])) grid[z][x] = 'L';
  }
}

// Where is the explorer on the dial? Home is 0. Between two places the nearest one counts.
export function hourAt({ x, z }) {
  const home = at(20, 9);
  if (Math.abs(x - home.x) <= 18 && z > at(0, 0).z && z < at(0, 18).z) return 0;
  if (x >= placeOf('town').x + 8) return 2;
  let best = 0, near = Infinity;
  for (const p of [...places, hidden]) {
    const dx = p.id === 'strand' ? Math.max(0, Math.abs(x - p.x) - 16) : x - p.x, d = Math.hypot(dx, z - p.z);
    if (d < near) [best, near] = [p.hour, d];
  }
  return best;
}
