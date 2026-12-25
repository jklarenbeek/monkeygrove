// From 6 December until 7 January a decorated tree floats on the village pond, next to where
// everybody arrives. Its lights twinkle slowly, and it chimes for whoever comes near. It
// stands on water, so it is in nobody's way.
import * as THREE from 'three';
import { buildVoxelMesh } from './voxel.js';
import { islandDay } from './seasons.js';
import { reducedMotion } from './a11y.js';
import { makeGlowSprite } from './glow.js';
import { audio } from './audio.js';

const HIGH = 3, LAYERS = 24, WIDE = 13, MID = 6;
const hash = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

export function treeTime(date = new Date()) {
  const day = islandDay(date), on = (y, m, d) => islandDay(new Date(y, m, d, 12)), year = date.getFullYear();
  return [year - 1, year].some(y => day >= on(y, 11, 6) && day <= on(y + 1, 0, 7));
}

// Four skirts of branches, each a little smaller than the one below.
const radius = y => {
  const k = y - 3, skirt = Math.floor(k / 5);
  return k < 0 || y >= LAYERS - 1 ? 0 : 6.3 - skirt * 1.45 - (k % 5) * .62;
};
function model() {
  const layers = [], lights = [];
  for (let y = 0; y < LAYERS; y++) {
    layers.push(Array.from({ length: WIDE }, (_, z) => Array.from({ length: WIDE }, (_, x) => {
      const far = Math.hypot(x - MID, z - MID), r = radius(y);
      if (y === 0) return far < 5.4 ? (z % 3 === 2 ? 'p' : 'P') : '.';
      if (y < 3) return far < 1.6 ? 'T' : y === 1 && far < 4.6 ? 'W' : '.';
      if (far > r) return '.';
      const rim = far > r - 1, open = far > radius(y + 1);
      if (rim) {
        const h = hash(x, y, z);
        if (h < .1) { lights.push([x, y, z]); return 'g'; }
        if (h > .93) return 'RYB'[Math.floor(hash(z, y, x) * 3)];
      }
      if (open && (y - 3) % 5 < 2 && hash(z, x, y) < .5) return 'W';
      return hash(x, z, y) < .4 ? 'g' : 'G';
    }).join('')));
  }
  return { model: { palette: { P: '#a8703f', p: '#8a5930', T: '#6f4526', W: '#ffffff', G: '#2c7a4b', g: '#23663f', R: '#e5484d', Y: '#ffc53d', B: '#4aa3e0' }, layers }, lights };
}

const COLOURS = [0xffdc5e, 0xff6f4d, 0x6fdcff, 0xff8fd0];

// The open water that lies closest to the arrival: two tiles by two.
export function pondNear(place) {
  const p = place.markers?.P?.[0], { size } = place;
  if (!p) return null;
  let best = null;
  for (let z = Math.max(0, p.z - 5); z < Math.min(size.d - 1, p.z + 3); z++) for (let x = Math.max(0, p.x - 5); x < Math.min(size.w - 1, p.x + 3); x++) {
    if ([[0, 0], [1, 0], [0, 1], [1, 1]].some(([a, b]) => place.cellAt(x + a, z + b))) continue;
    const far = Math.hypot(x + .5 - p.x, z + .5 - p.z);
    if (!best || far < best.far) best = { x: x + .5, z: z + .5, far };
  }
  return best;
}

export function festiveTree(place, on = treeTime()) {
  const spot = on && pondNear(place);
  if (!spot) return null;
  const group = new THREE.Group(), { model: shape, lights } = model(), s = HIGH / LAYERS;
  const tree = buildVoxelMesh(shape, { cacheKey: 'festive-tree' });
  tree.scale.setScalar(s);
  group.add(tree);
  const mat = new THREE.MeshBasicMaterial({ toneMapped: false });
  mat._owned = true;
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, lights.length), m = new THREE.Matrix4(), c = new THREE.Color(), dark = new THREE.Color(0x4d5a3c);
  lights.forEach(([x, y, z], i) => {
    const out = 1 + .5 / Math.max(1, Math.hypot(x - MID, z - MID));
    m.makeScale(s * 1.3, s * 1.3, s * 1.3).setPosition((x - MID) * s * out, (y + .5) * s, (z - MID) * s * out);
    lamps.setMatrixAt(i, m);
    lamps.setColorAt(i, c.set(COLOURS[i % COLOURS.length]));
  });
  group.add(lamps);
  // Five points of light around a warm heart.
  const gold = new THREE.MeshBasicMaterial({ color: 0xffd75a, toneMapped: false });
  gold._owned = true;
  const points = [[0, 0, 3, 2.4], [0, 1.9, 1.2, 1.8], [2.2, .5, 1.8, 1.1], [-2.2, .5, 1.8, 1.1], [1.3, -1.8, 1.1, 1.6], [-1.3, -1.8, 1.1, 1.6]];
  const star = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), gold, points.length);
  points.forEach(([x, y, w, h], i) => star.setMatrixAt(i, m.makeScale(w * s, h * s, s).setPosition(x * s, y * s, 0)));
  star.position.y = HIGH + s * 1.8;
  star.rotation.y = Math.PI / 4;
  const shine = makeGlowSprite(0xffdf8a, .5, .5);
  shine.position.y = star.position.y;
  group.add(star, shine);
  const at = place.worldPos(spot.x, spot.z);
  group.position.set(at.x, -.2, at.z);
  group.userData.alive = true;
  place.group.add(group);
  let glee = 0, near = false, tick = 1;
  return {
    group, spot,
    update(dt, time, night) {
      group.visible = place.season === 'winter';
      if (!group.visible) return;
      const calm = reducedMotion();
      if (!calm) {
        group.position.y = -.2 + Math.sin(time * 1.1) * .025;
        group.rotation.z = Math.sin(time * .8) * .012;
      }
      glee = Math.max(0, glee - dt);
      shine.scale.setScalar(1.1 + .9 * night + (calm ? 0 : Math.sin(time * 1.7) * .08));
      shine.material.opacity = .35 + .4 * night;
      // The lights change ten times a second at most, each one softly in its own time.
      tick += dt;
      if (tick < .1) return;
      tick = 0;
      for (let i = 0; i < lights.length; i++) {
        const on = calm ? 1 : .5 + .5 * Math.sin(time * (glee ? 5 : 1.8) + (i % 4) * Math.PI / 2 + i * .13);
        lamps.setColorAt(i, c.set(COLOURS[i % COLOURS.length]).lerp(dark, (1 - on) * .6));
      }
      lamps.instanceColor.needsUpdate = true;
    },
    // Somebody lands on (x, z).
    step(x, z) {
      const close = Math.hypot(x - spot.x, z - spot.z) < 3.2;
      if (close && !near && group.visible) {
        glee = 2.4;
        [84, 88, 91, 96].forEach((n, i) => audio.note(n, i * .13));
      }
      near = close;
    },
  };
}
