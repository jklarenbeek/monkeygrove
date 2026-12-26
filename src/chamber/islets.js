// Something small on each islet in the open water of a lesson (land.js, `settle`): a sandcastle, a
// boat on the shore, a beehive, a mushroom somebody lives in, a stone lantern. All of them are lower than a
// child's explorer, so they never hide a number. A right answer makes them hop.
import { buildVoxelMesh } from '../voxel.js';
import { reducedMotion } from '../a11y.js';
import { noise } from './land.js';
import { shape } from './sights.js';

const far = (x, z, m) => Math.hypot(x - m, z - m);
const MODELS = {
  castle: { tall: .78, build: () => shape(13, 13, 13, { S: '#f0cf8c', s: '#e2bc74', D: '#8a5a38', R: '#e2574c', M: '#6d4630' }, (x, y, z) => {
    const edge = Math.max(Math.abs(x - 6), Math.abs(z - 6)), corner = Math.abs(x - 6) > 3 && Math.abs(z - 6) > 3;
    if (corner && edge < 7) return y < 6 || (y === 6 && (x + z) % 2) ? (y % 3 ? 'S' : 's') : null;
    if (edge > 3 && edge < 6 && y < 4) return z > 6 && Math.abs(x - 6) < 2 && y < 3 ? edge === 4 ? 'D' : null : y === 3 && (x + z) % 2 ? null : 's';
    if (edge < 3 && y < 9) return y === 8 && (x + z) % 2 ? null : y % 4 ? 'S' : 's';
    if (x === 6 && z === 6) return 'M';
    return z === 6 && x > 6 && x < 10 && y > 9 ? 'R' : null;
  }) },
  boat: { tall: .5, yaw: .7, build: () => shape(17, 6, 9, { B: '#2a9ccb', W: '#fff6e4', D: '#c98a4b', O: '#8a5a38' }, (x, y, z) => {
    const side = Math.abs(z - 4), wide = Math.min(4, 1 + y, (17 - x) * .62, x + 2);
    if (y < 4) return side > wide || x < 1 ? null : side > wide - 1 || y < 1 || x < 2 ? (y === 3 ? 'W' : 'B') : (y === 2 && x % 5 === 4) || y === 1 ? 'D' : null;
    return y === 4 && z - 1 === x >> 2 && x > 1 && x < 16 ? 'O' : null; // an oar across
  }) },
  hive: { tall: .66, build: () => shape(9, 10, 9, { Y: '#f2b84b', y: '#ffd166', D: '#5b3a28', W: '#9c6a45' }, (x, y, z) => {
    if (y < 2) return Math.abs(x - 4) === 3 && Math.abs(z - 4) === 3 ? 'W' : null;
    if (y === 2) return far(x, z, 4) < 4.6 ? 'W' : null;
    if (far(x, z, 4) > [0, 0, 0, 3.7, 4.2, 4.2, 3.7, 3.1, 2.3, 1.1][y]) return null;
    return z > 6 && x === 4 && (y === 4 || y === 5) ? 'D' : y % 2 ? 'Y' : 'y';
  }) },
  mushroom: { tall: .8, glass: [0xffdf8a], build: () => shape(13, 12, 13, { W: '#fff3dc', w: '#ecdcbc', R: '#e2574c', r: '#c9463f', D: '#8a5a38', Y: '#ffdf8a' }, (x, y, z) => {
    if (y < 6) {
      if (far(x, z, 6) > 3.4) return null;
      if (z > 8 && x > 5 && x < 8 && y < 4) return 'D';
      return x > 8 && Math.abs(z - 6) < 2 && y > 1 && y < 4 ? 'Y' : y ? 'W' : 'w';
    }
    const reach = [6.4, 6.4, 5.8, 4.9, 3.7, 2.1][y - 6];
    if (far(x, z, 6) > reach) return null;
    return y === 6 ? 'r' : (x * 5 + z * 3 + y * 2) % 11 < 2 ? 'W' : 'R';
  }) },
  lantern: { tall: .8, glass: [0xffe08a], build: () => shape(9, 12, 9, { S: '#c3bbab', s: '#a9a294', Y: '#ffe08a', V: '#58a85a' }, (x, y, z) => {
    const edge = Math.max(Math.abs(x - 4), Math.abs(z - 4));
    if (y < 2) return edge < 4 - y ? (x + z + y) % 5 ? 's' : 'V' : null;
    if (y < 5) return edge < 2 ? 'S' : null;
    if (y === 5) return edge < 4 ? 's' : null;
    if (y < 9) return edge > 2 ? null : edge === 2 && Math.abs(x - 4) === Math.abs(z - 4) ? 'S' : 'Y';
    return edge < 13 - y ? (x * 3 + z + y) % 7 ? 's' : 'V' : null;
  }) },
};
const LIVES = { tide: ['castle', 'boat'], garden: ['hive', 'lantern'], stump: ['mushroom', 'hive'], vines: ['lantern', 'mushroom'] };

export function plantIslets(place) {
  const things = [], kinds = LIVES[place.theme];
  if (!kinds) return things;
  place.cells.forEach((row, z) => row.forEach((c, x) => {
    if (!c?.wild?.small) return;
    // The second islet gets the other thing.
    const id = kinds[(things.length + (noise(x, z, 3, 9) > .5 ? 1 : 0)) % 2], kind = MODELS[id];
    const model = kind.model ||= kind.build(), mesh = buildVoxelMesh(model, { cacheKey: 'islet:' + id });
    mesh.glass = kind.glass;
    mesh.snow = true;
    mesh.scale.setScalar(kind.tall / model.layers.length);
    mesh.rotation.y = kind.yaw || 0;
    mesh.position.copy(place.worldPos(x, z));
    place.group.add(mesh);
    things.push(mesh);
  }));
  if (things.length) place.addReactor(hop(things));
  return things;
}

function hop(things) {
  const ground = things.map(({ position }) => position.y);
  let left = 0;
  return {
    react(type) { if ((type === 'correct-answer' || type === 'build-complete') && !reducedMotion()) left = 1.2; },
    update(dtMs) {
      if (!left) return;
      left = Math.max(0, left - dtMs / 1000);
      things.forEach((thing, i) => { thing.position.y = ground[i] + Math.abs(Math.sin(left * 7.85 + i * .6)) * .26 * Math.min(1, left * 2); });
      if (!left) things.forEach((thing, i) => { thing.position.y = ground[i]; });
    },
  };
}
