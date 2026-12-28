// One great sight behind the board of every lesson world, so a child sees at once where it is:
// a stranded ship at the Tide Pools, a glasshouse in the Banana Garden, a hollow stump somebody
// lives in at the Sharing Stump, an old temple with crystals on Vine Heights, and a market hall with
// golden scales where decimals, percentages and measures are at home. land.js makes the
// room, on the far side of every number. One mesh each, the same on every tier.
import * as THREE from 'three';
import { buildVoxelMesh, shape } from '../voxel.js';
import { reducedMotion } from '../a11y.js';
import { landAt } from './land.js';

function ship() {
  const half = [1.4, 2.4, 3, 3.4, 3.6, 3.6];
  return shape(22, 21, 11, { B: '#8d5a3c', b: '#a56d49', D: '#d9ab74', R: '#e2574c', W: '#fff6e4', M: '#6d4630', Y: '#ffd166', G: '#5b3a28' }, (x, y, z) => {
    const side = Math.abs(z - 5), stern = 1 + (5 - Math.min(y, 5)) * .5, bow = 20 - (5 - Math.min(y, 5)) * 1.1;
    const wide = i => half[Math.min(i, 5)] * Math.min(1, (bow - x + .8) / 6);
    if (y < 6) {
      if (x < stern || x > bow || side > wide(y)) return;
      const skin = side > wide(y) - 1.1 || x < stern + 1 || x > bow - 1.4;
      if (y === 5) return skin ? 'R' : null;
      if (!skin && y !== 4) return;
      if (y === 2 && x % 5 === 3 && x < 15) return 'Y'; // portholes
      return y === 4 && !skin ? 'D' : x > 9 && x < 13 && y < 3 && z > 5 ? 'G' : y % 2 ? 'b' : 'B'; // with a hole in its side
    }
    if (x < 5 && y < 9 && side < 3.4) return y === 8 ? 'R' : y === 7 && x === 4 && side % 2 === 1 ? 'Y' : 'b'; // cabin
    if (x === 10 && z === 5) return y > 18 ? null : 'M';
    if (y === 19 || y === 18) return z === 5 && x > 5 && x < 10 ? 'R' : null; // flag
    if (y === 16 && x === 10 && side < 5.5) return 'M';
    const belly = 11 + (y > 9 && y < 15 ? 1 : 0);
    if (y > 7 && y < 17 && side < 5 && x === belly) return y < 10 && z > 7 ? null : z % 4 < 2 ? 'R' : 'W'; // the sail lost a corner
  });
}

function glasshouse() {
  return shape(19, 15, 15, { W: '#fffaf0', g: '#bfe9f2', l: '#7fd0a0', p: '#ff9fc0', y: '#ffd451', b: '#c9785a', B: '#b5674b', D: '#4c9f8b' }, (x, y, z) => {
    if (x < 1 || x > 17 || z < 1 || z > 13) return;
    const roof = 8 + (6 - Math.abs(z - 7)) * .9; // a gable along the house
    if (y > roof) return;
    const end = x === 1 || x === 17, long = z === 1 || z === 13, top = y > roof - 1;
    if (!end && !long && !top) return;
    if (z === 13 && x > 7 && x < 11 && y < 6) return x === 10 && y === 3 ? 'y' : 'D';
    if (z === 13 && x > 6 && x < 12 && y < 7) return 'W';
    if (y < 2) return (x + z + y) % 3 ? 'b' : 'B';
    if (y === 2 || y === 8 || (end && long) || (long && x % 4 === 1) || (end && z % 4 === 3) || (top && (x % 4 === 1 || z === 7))) return 'W';
    // Behind the glass everything grows.
    const green = 3 + (x * 5 + z * 7) % 4;
    if (!top && y < green) return (x * 3 + y * 5 + z) % 7 === 0 ? 'p' : (x + y * 3 + z * 5) % 9 === 0 ? 'y' : 'l';
    return 'g';
  });
}

function stump() {
  const m = 9, edge = a => 6.3 + Math.sin(a * 5 + 1) * .45;
  return shape(19, 14, 19, { B: '#8f5f3e', b: '#7a4d31', T: '#edc48c', t: '#d6a368', D: '#d9534f', K: '#ffd166', G: '#6fbf5c', g: '#8fd36f', R: '#ef5b5b', W: '#fff6e8', Y: '#ffdf8a' }, (x, y, z) => {
    const dx = x - m, dz = z - m, far = Math.hypot(dx, dz), turn = Math.atan2(dz, dx);
    const rim = 9 + Math.round(Math.sin(turn * 3 + .6) * .9);
    const foot = y < 3 ? (3 - y) * (Math.cos(turn * 6) > .35 ? .95 : .2) : 0; // roots
    // a young branch with leaves on the far side
    if (y >= rim && Math.hypot(x - 6, z - 6) < 1 && y < 11) return 'b';
    if (y > 10 && Math.hypot(x - 6, z - 6, (y - 12) * 1.2) < 2.5) return (x + y + z) % 3 ? 'G' : 'g';
    if (y > rim || far > edge(turn) + foot) return;
    const bark = far > edge(turn) - 1.1 + foot;
    if (y >= rim - 1 && !bark) return y === rim - 1 && y > 7 ? (Math.round(far) % 2 ? 'T' : 't') : null;
    if (!bark) return y === 7 ? (Math.round(far) % 2 ? 'T' : 't') : null;
    if (dz > 0 && Math.abs(dx) < 1.6 && y < 5) return dx === 1 && y === 2 ? 'K' : 'D'; // somebody lives here
    if (dz > 0 && Math.abs(dx) < 2.6 && y < 6) return 'W';
    if (dx > 0 && Math.abs(dz) < 1.6 && y > 3 && y < 7) return 'Y'; // with a window
    if (dx > 0 && Math.abs(dz) < 2.6 && y > 2 && y < 8) return 'W';
    if (y === rim) return Math.sin(turn * 7) > .1 ? 'G' : 'B';
    if (y === rim - 1 && Math.sin(turn * 7) > .6) return 'G';
    return Math.floor((turn + 4) * 7) % 2 ? 'B' : 'b';
  });
}

function temple() {
  return shape(19, 17, 15, { S: '#d9d2c3', s: '#c3bbab', V: '#58a85a', v: '#7cc46a', P: '#c9a6ff', L: '#a77bf0', l: '#dcc6ff', F: '#ff9fc0' }, (x, y, z) => {
    const step = y; // three steps
    if (y < 3) return x >= step && x <= 18 - step && z >= step && z <= 14 - step ? ((x >> 1) + (z >> 1) + y) % 3 ? 'S' : 's' : null;
    // four pillars; the one in front on the right is broken
    const px = x < 9 ? x - 3 : x - 13, pz = z < 7 ? z - 3 : z - 9;
    const pillar = px >= 0 && px < 3 && pz >= 0 && pz < 3, front = z > 6, right = x > 8;
    const tall = front && right ? 7 : 12;
    if (pillar && y < tall) {
      const vine = (px === 2 || pz === 2) && (x * 3 + z * 5 + (y >> 1)) % 5 < 2;
      return vine ? (x + y) % 4 ? 'V' : 'F' : y === 3 || y === tall - 1 ? 'S' : 's';
    }
    // the beams that still lie on them, with ferns on top
    const back = z > 1 && z < 7, left = x > 1 && x < 7;
    if (y > 11 && y < 14 && x > 1 && x < 17 && z > 1 && z < 13 && (back || left)) return y === 13 ? (x * 3 + z) % 5 ? 'S' : 'v' : (x + z) % 7 ? 's' : 'V';
    if (y === 14 && x > 1 && x < 17 && z > 1 && z < 13 && (back || left) && (x * 7 + z * 3) % 5 < 2) return (x + z) % 4 ? 'v' : 'F';
    if (y > 8 && y < 12 && z === 6 && x > 5 && x < 13 && (x * 5) % 7 < 13 - y - 1 - (x % 2)) return (x + y) % 3 ? 'V' : 'P'; // hanging down
    // crystals in the middle
    const c = (cx, cz, h) => Math.abs(x - cx) + Math.abs(z - cz) < (y < h - 1 ? 2 : 1) && y < h;
    if (c(9, 8, 10) || c(11, 10, 7) || c(7, 10, 6)) return (x + z + y) % 3 ? 'L' : 'l';
  });
}

function market() {
  const [mx, mz] = [9, 8];
  return shape(19, 21, 17, { S: '#cfc6b4', s: '#bdb3a0', W: '#fff6e4', B: '#2f86c8', b: '#a8703f', D: '#c48a55', d: '#7a5233', R: '#ef5b4f', O: '#ff9f43', G: '#6cc35a', Y: '#ffcf3f', y: '#ffe58a', L: '#ffdf8a' }, (x, y, z) => {
    if (y < 2) return x >= y && x <= 18 - y && z >= y && z <= 16 - y ? ((x >> 2) + (z >> 2)) % 3 ? 'S' : 's' : null;
    const front = z === 13, right = x === 15, left = x === 3, back = z === 3, inside = x > 2 && x < 16 && z > 2 && z < 14;
    if (y < 9) {
      if (!inside) return y === 7 && ((z === 14 && x % 5 === 4) || (x === 16 && z % 5 === 3)) ? 'L' : null; // lanterns under the roof
      if ((front || back) && (left || right || x === mx)) return 'W';
      if ((left || right) && z === mz) return 'W';
      if (back || left || !(front || right)) return 'd'; // dark inside
      if ((front || right) && y < 5) return y === 4 ? 'D' : (front ? x : z) % 3 ? 'b' : 'd'; // counters
      if ((front || right) && y === 5) return ['R', 'R', 'G', 'O', 'O', 'Y', null][((front ? x : z + 4) >> 1) % 7]; // fruit in heaps
      return null;
    }
    // A striped roof in steps, hanging over a little.
    const step = Math.max(0, y - 10), l = 1 + step, r = 17 - step, n = 1 + step, f = 15 - step;
    if (y < 15 && x >= l && x <= r && z >= n && z <= f) {
      const along = x === l || x === r || (z !== n && z !== f && Math.min(x - l, r - x) < Math.min(z - n, f - z)) ? z : x;
      const stripe = Math.floor((along + 1) / 2) % 2 ? 'B' : 'W';
      if (y === 9) return (x === l || x === r || z === n || z === f) && stripe === 'B' ? 'B' : null; // the hem
      return y === 14 && x > l && x < r && z > n && z < f ? 'W' : stripe;
    }
    // The golden scales: an apple weighs as much as a coin.
    if (x === mx && z === mz && y < 21) return 'Y';
    if (y === 19 && z === mz && x > 2 && x < 16) return 'y';
    const pan = Math.min(Math.abs(x - 3), Math.abs(x - 15));
    if (z === mz && !pan && y > 15 && y < 19) return y === 17 ? x < mx ? 'R' : 'O' : 'Y';
    if (y === 16 && pan < 2 && Math.abs(z - mz) < 2) return 'Y';
  });
}

const SIGHT = {
  tide: { build: ship, tall: 3.3, lean: .13, glass: [0xffd166], gifts: [0xffd166, 0xffe9a8, 0x8fe3ff] },
  garden: { build: glasshouse, tall: 2.35, glass: [0xbfe9f2], gifts: [0xff9fc0, 0xffd451, 0x8fd36f] },
  stump: { build: stump, tall: 2.3, glass: [0xffdf8a], gifts: [0x8fd36f, 0xffb36b, 0xff8f8f] },
  business: { build: market, tall: 3.15, glass: [0xffdf8a], gifts: [0xffcf3f, 0xffe58a, 0x8fd0ff] },
  vines: { build: temple, tall: 2.75, gifts: [0xc9a6ff, 0xe9dcff, 0x9fe8ff] },
};

export function plantSight(place) {
  const ground = grounds(place);
  if (!SIGHT[place.theme] || !ground.length) return null;
  const mesh = raise(place, place.theme, ground[4]);
  place.addReactor(joy(place, mesh, SIGHT[place.theme]));
  return mesh;
}

// On the island each stands on the country of its own world, near the gate. It hops for a finger.
// One at a time, so that a slow device can draw in between.
export function* plantLandmarks(place) {
  const ground = grounds(place);
  const middle = ({ x, z }) => ground.filter(o => Math.abs(o.x - x) < 2 && Math.abs(o.z - z) < 2).length === 9;
  for (const at of ground.filter(middle)) {
    yield;
    const { id } = landAt(at.x, at.z), mesh = raise(place, id, at), glad = joy(place, mesh, SIGHT[id]);
    place.addReactor(glad);
    (place.toys ||= []).push({ spot: mesh.position.clone().setY(mesh.position.y + SIGHT[id].tall * .5), wide: 1.3, sound: 'bloom', colours: SIGHT[id].gifts, sends: () => glad.react('build-complete') });
  }
}

function grounds(place) {
  const found = [];
  place.cells.forEach((row, z) => row.forEach((c, x) => { if (c?.wild?.sight) found.push({ x, z }); }));
  return found;
}

function raise(place, id, { x, z }) {
  const sight = SIGHT[id], model = sight.model ||= sight.build();
  const mesh = buildVoxelMesh(model, { cacheKey: 'sight:' + id });
  mesh.glass = sight.glass; // lit after dark
  mesh.snow = true;         // white on top in winter
  mesh.scale.setScalar(sight.tall / model.layers.length);
  mesh.position.copy(place.worldPos(x, z));
  if (sight.lean) { mesh.rotation.x = sight.lean; mesh.position.y -= .12; }
  place.group.add(mesh);
  return mesh;
}

// It is glad with the child: a right answer makes it hop, the ship rocks on its keel, and
// coins, petals, leaves or sparks fly up. At the end of the lesson twice as long.
const COUNT = 16, box = new THREE.BoxGeometry(.26, .26, .26);
box._cached = true; // one shape for every lesson
function joy(place, mesh, { tall, lean = 0, gifts }) {
  const size = mesh.scale.x, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  let flight = null, time = 0, end = 0;
  const still = () => { mesh.scale.setScalar(size); mesh.rotation.x = lean; if (flight) flight.visible = false; };
  return {
    react(type) {
      if ((type !== 'correct-answer' && type !== 'build-complete') || reducedMotion()) return;
      if (!flight) {
        const material = new THREE.MeshBasicMaterial();
        material._owned = true;
        flight = new THREE.InstancedMesh(box, material, COUNT);
        flight.frustumCulled = false;
        const colour = new THREE.Color();
        for (let i = 0; i < COUNT; i++) flight.setColorAt(i, colour.setHex(gifts[i % gifts.length]));
        place.group.add(flight);
      }
      if (time >= end) time = 0;
      end = type === 'build-complete' ? 3.6 : 2.2;
    },
    update(dtMs) {
      if (!end) return;
      time += Math.min(.05, dtMs / 1000);
      if (time >= end) { end = 0; still(); return; }
      const calm = 1 - time / end, hop = Math.sin(time * 9) * calm;
      mesh.scale.set(size * (1 - hop * .03), size * (1 + hop * .07), size * (1 - hop * .03));
      if (lean) mesh.rotation.x = lean + Math.sin(time * 5) * .1 * calm;
      flight.visible = true;
      for (let i = 0; i < COUNT; i++) {
        const t = (time * .62 + i / COUNT) % 1, turn = i * 2.4, out = .4 + t * 1.7;
        const alive = Math.sin(t * Math.PI) * Math.min(1, calm * 3);
        p.set(mesh.position.x + Math.cos(turn) * out, mesh.position.y + tall * .75 + Math.sin(t * 2.4) * 2.3, mesh.position.z + Math.sin(turn) * out);
        flight.setMatrixAt(i, m.compose(p, q.setFromEuler(e.set(time * 4 + i, time * 3, i)), s.setScalar(Math.max(.001, alive))));
      }
      flight.instanceMatrix.needsUpdate = true;
    },
  };
}
