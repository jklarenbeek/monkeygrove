// Personal display garden. The seed collection works like the reusable
// plans: earn a variety once, then plant and rearrange it as often as you like.
export const plants = [
  ['tulip', '🌷', '#f34e96', 'flower'],
  ['sunflower', '🌻', '#ffd33e', 'tall'],
  ['strawberry', '🍓', '#ed4056', 'berry'],
  ['blueberry', '🫐', '#596ad7', 'berry'],
  ['pumpkin', '🎃', '#f48a31', 'round'],
  ['lavender', '🪻', '#ab7bdf', 'tall'],
  ['apple', '🍎', '#e84e46', 'tree'],
  ['carrot', '🥕', '#f79832', 'root'],
].map(([id, icon, colour, shape]) => ({ id, icon, colour, shape }));

// Keep the eight reusable varieties and their saved bit positions stable.
// Each extra prize lets the player display one more movable starflower.
export const flowers = [...plants,
  { id: 'starflower', icon: '🌟', shape: 'star', colour: '#ffcc32' },
  { id: 'peppermint', icon: '🌿', shape: 'mint', colour: '#13a779' },
];
// Saved cell IDs are one-based. Keep the two special slots stable.
export const star = 9, mint = 10;
export const spareStars = book => book.starSeeds - book.plots.home.flowers.filter(n => n === star).length;
const width = 5, all = (1 << plants.length) - 1;
export function readSeeds(value) {
  return Number.isInteger(value) && value >= 0 && value <= all ? value | 1 : 1;
}
export const seedCount = seeds => plants.filter((_, i) => seeds & (1 << i)).length;
export const gardenSize = seeds => seedCount(seeds) >= 5 ? 5 : seedCount(seeds) >= 3 ? 4 : 3;
export const gardenCell = (i, size) => Number.isInteger(i) && i >= 0 && i < width ** 2 && i % width < size && Math.floor(i / width) < size;
export function readFlowers(saved, seeds, stars = 0, peppermint = false) {
  const size = gardenSize(seeds);
  return Array.from({ length: width ** 2 }, (_, i) => {
    const n = saved?.[i];
    if (n === mint && peppermint && gardenCell(i, size)) return mint;
    if (n === star && seeds === all && stars > 0) { stars--; return star; }
    return gardenCell(i, size) && Number.isInteger(n) && n > 0 && n <= plants.length && (seeds & (1 << (n - 1))) ? n : 0;
  });
}

export function plantShape(plant, part) {
  if (plant.shape === 'mint') {
    part(-.6, -.6, 0, 1.2, 1.2, 9, '#4e7955');
    for (const x of [-4, 1]) {
      part(x, -1.5, 3, 3, 3, 2, plant.colour);
      part(x * .8, -1, 7, 2.5, 2, 2, '#71c841');
    }
    for (const z of [-4, 1]) part(-1, z, 5, 2, 3, 2, '#228860');
  } else if (plant.shape === 'star') {
    part(-1, -1, 0, 2, 2, 6, '#148762');
    part(-3, -1, 3, 6, 2, 1, '#6ac75d');
    part(-4, -1, 7, 8, 2, 2, plant.colour);
    part(-1, -1, 6, 2, 2, 6, plant.colour);
    for (const x of [-3, 1]) part(x, -1, 5, 2, 2, 2, plant.colour);
    part(-1.5, 1, 7, 3, 1, 3, '#fff8c4');
  } else if (plant.shape === 'root') {
    part(-2.2, -2.2, 0, 4.4, 4.4, 4, plant.colour);
    part(-1.3, -1.3, 4, 2.6, 2.6, 5, '#35a455');
    part(-3, -1.2, 6, 6, 2.4, 2, '#91c948');
  } else if (plant.shape === 'round') {
    part(-4, -4, 0, 8, 8, 5, plant.colour);
    part(-2.5, -2.5, 5, 5, 5, 2, plant.colour);
    part(-.9, -.9, 7, 1.8, 1.8, 2, '#3f8c46');
  } else if (plant.shape === 'berry' || plant.shape === 'tree') {
    const high = plant.shape === 'tree' ? 8 : 2;
    part(-1, -1, 0, 2, 2, high, '#8a5737');
    part(-4, -4, high, 8, 8, 5, '#4ba64d');
    for (const [dx, dz] of [[-3, 0], [1, -2], [0, 2]]) part(dx, dz, high + 4, 2.5, 2.5, 2.5, plant.colour);
  } else {
    const high = plant.shape === 'tall' ? 9 : 5;
    part(-.8, -.8, 0, 1.6, 1.6, high, '#398f45');
    part(-3, -.8, 2, 3, 2, 1.5, '#73be51');
    part(-2.8, -2.8, high, 5.6, 5.6, 3, plant.colour);
    if (plant.id === 'sunflower') part(-1.3, -1.3, high + 3, 2.6, 2.6, 1, '#b77b35');
  }
}

// The same small voxel garden is rendered on the home island, and in the coast
// preview and walking scene. The supplied box uses the x,z,y convention of town/voxel.js.
export function gardenArt(plot, box) {
  const size = plot.gardenSize || 3, cell = 48 / size;
  let art = '';
  const b = (...args) => { art += box(...args) || ''; };
  b(1, 1, 0, 58, 58, 3, '#9ed25f');
  b(4, 4, 3, 52, 52, 3, '#c78a48');
  for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
    const left = 6 + x * cell, rear = 6 + z * cell;
    b(left, rear, 6, cell - 1.4, cell - 1.4, 1, '#774631');
    const plant = flowers[(plot.flowers?.[z * width + x] || 0) - 1];
    if (!plant) continue;
    const u = left + cell / 2, v = rear + cell / 2, k = Math.min(1, cell / 13);
    plantShape(plant, (dx, dz, y, w, d, h, c) => b(u + dx * k, v + dz * k, 7 + y * k, w * k, d * k, h * k, c));
  }
  return art;
}
