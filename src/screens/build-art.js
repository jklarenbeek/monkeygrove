// The buildings of the island as pictures for the workbench: the same models that stand on the land.
import { PROPS as SHARED } from '../models.js';
import { drawn } from './figures.js';

// A bridge with posts and rails, as a picture on its own; on the island it is made of loose planks.
const rail = ['W.....W.....W', '.............', '.............', '.............', 'W.....W.....W'];
const span = {
  palette: { W: '#8a6238', P: '#c9985f', p: '#b98a52', B: '#7fcdea', b: '#a5def2' },
  layers: [
    ['BBBBbBBBBBBBB', 'BBBBBBBBBbBBB', 'BbBBBBBBBBBBB', 'BBBBBBbBBBBBB', 'BBBBBBBBBBBbB'],
    rail,
    Array(5).fill('PpPPpPPpPPpPP'),
    rail,
    ['WWWWWWWWWWWWW', '', '', '', 'WWWWWWWWWWWWW'],
  ],
};
const PROPS = { ...SHARED, span };

// Several models in one picture, each at its own place: [name, x, z, y].
function scene(...parts) {
  const palette = {}, layers = [];
  parts.forEach(([name, x = 0, z = 0, y = 0], n) => {
    const model = PROPS[name];
    for (const [sign, hex] of Object.entries(model.palette)) palette[n + sign] = hex;
    model.layers.forEach((rows, up) => rows.forEach((row, deep) => [...row].forEach((c, wide) => {
      if (!model.palette[c]) return;
      const floor = layers[up + y] ||= [], line = floor[deep + z] ||= [];
      line[wide + x] = n + c;
    })));
  });
  // No holes: the drawing walks every row from its first to its last block.
  return { palette, layers: Array.from(layers, rows => Array.from(rows || [], row => Array.from(row || [], c => c ?? '.'))) };
}
const SCENES = {
  lanterns: () => scene(['lantern', 0, 0], ['lantern', 7, 3]),
  fruitstand: () => scene(['stall', 0, 0]),
  garden: () => scene(['flowerPink', 0, 4], ['flowerYellow', 4, 0], ['flowerBlue', 8, 4]),
  westbridge: () => scene(['plank', 0, 0], ['plank', 0, 4], ['plank', 0, 8]),
  stage: () => scene(['gong', 0, 0]),
  bakery: () => scene(['bakeryBuilding', 0, 0]),
  pizzeria: () => scene(['pizzeriaBuilding', 0, 0]),
  bridge: () => scene(['span']),
  plaza: () => scene(['portal', 0, 0], ['flowerPink', 0, 4], ['flowerYellow', 7, 4]),
};

export const building = id => drawn('build:' + id, SCENES[id]);
