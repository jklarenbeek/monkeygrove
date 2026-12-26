// Light after dark: where the lamps and the windows of a scene are, and the lit windows
// themselves. Medium and High lay soft pools of light under the lamps (charm.js). Low colours
// the tiles around them, once at nightfall, which costs a picture nothing.
import * as THREE from 'three';
import { tagBloom } from './glow.js';

// Every lantern and every small warm light already stands somewhere in the scene.
// Collect them once and lay one pool of light under each, all in a single draw.
export function findLamps(root, doorways = []) {
  const found = [], p = new THREE.Vector3();
  const add = (x, y, z) => {
    if (found.length < 180 && !found.some(q => Math.hypot(q.x - x, q.z - z) < .95)) found.push(new THREE.Vector3(x, y, z));
  };
  root.updateMatrixWorld(true);
  for (const { x, y, z } of doorways) add(x, y, z);
  root.traverse((o) => {
    if (o.lamp) { o.getWorldPosition(p); add(p.x, p.y, p.z); }
    for (const at of o.lights || []) { p.copy(at).applyMatrix4(o.matrixWorld); add(p.x, p.y, p.z); }
  });
  return found;
}

// Windows and lanterns that light up: the sides of a house that have the colour of its
// glass, a hair in front of the real ones. Also returns where light falls out on the street.
export function findGlass(root) {
  const position = [], doorways = [];
  const p = new THREE.Vector3(), n = new THREE.Vector3(), turn = new THREE.Matrix3();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.glass || !o.geometry?.index) return;
    const { index, attributes: { position: at, normal, color } } = o.bare || o.geometry; // also below the snow
    const kinds = o.glass.map(hex => new THREE.Color(hex));
    // The corners of a wall are painted darker, so only the hue counts.
    const glass = i => {
      const r = color.getX(i), g = color.getY(i), b = color.getZ(i);
      for (const k of kinds) {
        const s = r / k.r;
        if (s > .3 && Math.abs(g - k.g * s) < .012 && Math.abs(b - k.b * s) < .012) return true;
      }
      return false;
    };
    const middle = new THREE.Vector3(), before = position.length;
    turn.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < index.count; i += 3) {
      const first = index.getX(i);
      if (Math.abs(normal.getY(first)) > .5 || !glass(first)) continue; // nearly every side of a house
      const face = [first, index.getX(i + 1), index.getX(i + 2)];
      if (!face.every(glass)) continue;
      n.fromBufferAttribute(normal, face[0]).applyMatrix3(turn).normalize();
      for (const v of face) {
        p.fromBufferAttribute(at, v).applyMatrix4(o.matrixWorld).addScaledVector(n, .006);
        position.push(p.x, p.y, p.z);
        middle.add(p).addScaledVector(n, .45);
      }
    }
    const corners = (position.length - before) / 3;
    if (corners && !o.lamp) doorways.push(middle.divideScalar(corners));
  });
  return { position, doorways };
}

export function windows(place, position) {
  if (!position.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  const mat = new THREE.MeshBasicMaterial({ color: 0xffc65c, transparent: true, opacity: 0, depthWrite: false, fog: false });
  mat._owned = true;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  tagBloom(mesh);
  place.group.add(mesh);
  return {
    update(level) {
      mat.opacity += (level * .92 - mat.opacity) * .04;
      mesh.visible = mat.opacity > .01;
    },
  };
}

const REACH = 2.5;

// How much lamplight falls on each tile: [number of the tile, 0 to 1].
export function litTiles(place, lamps) {
  // Each lamp goes into every square of the grid it can reach, so a tile asks only its own square.
  const squares = new Map(), square = n => Math.floor(n / REACH), key = (a, b) => a * 4096 + b;
  for (const p of lamps) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
    const k = key(square(p.x) + a, square(p.z) + b);
    if (squares.has(k)) squares.get(k).push(p);
    else squares.set(k, [p]);
  }
  const out = [];
  for (const { x, z, c } of place.floorList) {
    const at = place.worldPos(x, z);
    let light = 0;
    for (const p of squares.get(key(square(at.x), square(at.z))) || []) {
      const dx = p.x - at.x, dz = p.z - at.z, far = dx * dx + dz * dz;
      if (far < REACH * REACH) light += (1 - Math.sqrt(far) / REACH) ** 1.3;
    }
    if (light > .03) out.push([c.instanceId, Math.min(1, light)]);
  }
  return out;
}

// Light on a flat tile at this moment, as the renderer adds it up.
const from = (x, y, z) => y / Math.hypot(x, y, z) / Math.PI;
const SUN = from(8, 14, 5), warm = new THREE.Color(0xf7cc78);
function daylight({ sun, hemi }, out) {
  return out.copy(hemi.color).multiplyScalar(hemi.intensity / Math.PI).add(part.copy(sun.color).multiplyScalar(sun.intensity * SUN));
}
const part = new THREE.Color();

// The evening of a slow device. The place calls `relight` when it has coloured its floor anew.
export function attachLamps(place) {
  const { position, doorways } = findGlass(place.group);
  place.lampSpots = findLamps(place.group, doorways); // rustle.js too
  const glass = windows(place, position), tiles = litTiles(place, place.lampSpots);
  const floor = place.floor.instanceColor, day = new Float32Array(tiles.length * 3);
  const sky = new THREE.Color(), seen = new THREE.Color(), own = new THREE.Color(), lit = new THREE.Color();
  let shown = 0;
  // Yellow paint under blue moonlight looks green. So first the colour a tile must have for the
  // eye, then the paint that gives it in the light of this hour.
  const paint = () => {
    daylight(place.world, sky);
    tiles.forEach(([id, light], i) => {
      own.fromArray(day, i * 3);
      const k = light * shown * .7, bright = .3 + .7 * Math.max(own.r, own.g, own.b);
      lit.copy(own).multiply(sky).lerp(part.copy(warm).lerp(own, .25).multiplyScalar(bright), k);
      floor.setXYZ(id, lit.r / Math.max(.08, sky.r), lit.g / Math.max(.08, sky.g), lit.b / Math.max(.08, sky.b));
    });
    floor.needsUpdate = true;
  };
  place.relight = () => {
    tiles.forEach(([id], i) => { for (let k = 0; k < 3; k++) day[i * 3 + k] = floor.array[id * 3 + k]; });
    if (shown) paint();
  };
  place.relight();
  return {
    update() {
      const level = place.lamp || 0;
      glass?.update(level);
      if (!level && !shown) return;
      // Dusk falls in a few steps, not in every picture.
      daylight(place.world, seen);
      const turned = Math.abs(seen.r - sky.r) + Math.abs(seen.g - sky.g) + Math.abs(seen.b - sky.b);
      if (Math.abs(level - shown) < .1 && (level > .02 || !shown) && turned < .06) return;
      shown = level > .02 ? level : 0;
      paint();
    },
  };
}
