// Flower drifts on the lawns of every island, and stones and ferns along the foot of the
// terraces. Only to look at: no cell changes, and a child walks straight through.
// Around a lesson they grow on the wild land only, never on the floor with the numbers.
// Medium and High only. Low keeps its own plain ground.
import * as THREE from 'three';
import { GFX } from '../gfx.js';
import { TILE } from '../config.js';
import { PROPS } from '../models.js';
import { buildVoxelMesh, windMaterial } from '../voxel.js';
import { landAt, noise } from './land.js';
import { placeOf } from '../atlas/dial.js';

const KINDS = {
  flowerPink: { h: .22, seasons: ['spring', 'summer'] },
  flowerBlue: { h: .2, seasons: ['spring', 'summer'] },
  flowerYellow: { h: .22, seasons: ['spring', 'summer', 'autumn'] },
  mushroom: { h: .17, seasons: ['spring', 'summer', 'autumn'] },
  grassB: { h: .27, leafy: true },
  rockB: { h: .2 },
  crystal: { h: .24 },
  snowdrop: { h: .24, seasons: ['winter'] }, // between the flowers that sleep
  shell: { h: .15 },
};
const FLOWERS = ['flowerPink', 'flowerYellow', 'flowerBlue'];
// What grows in drifts on each island. A walk around the clock shows something new at every hour.
const DRIFTS = {
  home: FLOWERS, tide: ['flowerYellow', 'shell'], garden: ['flowerYellow', 'flowerPink'], stump: ['mushroom', 'flowerYellow'],
  vines: ['flowerBlue', 'flowerPink'], coast: ['flowerYellow', 'shell', 'flowerPink'], moon: ['flowerBlue', 'mushroom'],
  mill: ['flowerPink', 'flowerYellow'], bloom: ['flowerPink'], cape: ['flowerBlue', 'crystal', 'flowerPink'], stars: ['crystal', 'flowerBlue'],
};
const lawn = c => !!c && (c.wild ? !c.wild.tree && !c.wild.crop && !c.wild.sight && !c.wild.small : '.,12'.includes(c.ch));
// Always the same number for the same cell and question, between 0 and 1.
const pick = (x, z, k) => { const s = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };

// Where everything stands. Pure and repeatable. A cell beside a door, a friend or a sign
// stays clear, and so does the welcome square around the landing place.
export function planMeadow({ cells, size, markers, theme = 'hub' }, density = 1) {
  const island = theme === 'hub', spawn = island && markers.P?.[0];
  const out = [], at = (x, z) => cells[z]?.[x];
  const add = (key, x, z, dx, dz, k) => out.push({ key, x, z, dx, dz, s: .8 + pick(x, z, k + 5) * .5, turn: pick(x, z, k + 6) * Math.PI * 2 });
  for (let z = 1; z < size.d - 1; z++) for (let x = 1; x < size.w - 1; x++) {
    const c = at(x, z);
    if (!lawn(c) || (c.walk === false && island) || !(c.wild || island)) continue;
    const id = island ? landAt(x, z).id : theme, kinds = DRIFTS[id];
    if (!kinds) continue;
    if (spawn && Math.abs(x - spawn.x) < 5 && Math.abs(z - spawn.z) < 4) continue;
    // The lighthouse, the whale, the telescope: every island has its own middle, seen from all sides.
    if (island && id !== 'home' && Math.hypot(x - placeOf(id).x, z - placeOf(id).z) < 3) continue;
    let clear = true;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const n = at(x + dx, z + dz);
      if (n && !n.wild && (!island || !lawn(n)) && n.ch !== 'd') clear = false;
    }
    if (!clear) continue;
    // The two sides of a terrace that face the child: its foot is where stones roll to and ferns grow.
    for (const [sx, sz] of [[-1, 0], [0, -1]]) {
      const up = at(x + sx, z + sz);
      if (!up || up.h <= c.h) continue;
      for (let i = 0; i < 2 + density; i++) {
        const k = i * 9 + (sx ? 40 : 80), r = pick(x, z, k);
        if (r > .72) continue;
        const along = pick(x, z, k + 1) - .5, off = .36 - pick(x, z, k + 2) * .1;
        add(r < .2 ? 'rockB' : r < .3 ? 'mushroom' : 'grassB', x, z, sx ? -off : along, sz ? -off : along, k);
      }
    }
    if (c.ch === ',') continue; // sand
    const drift = noise(x, z, 3.2, 11);
    if (drift < .53) continue;
    const mix = noise(x, z, 7, 12), main = kinds.length < 3 ? Number(mix > .55) : mix < .42 ? 0 : mix < .58 ? 1 : 2;
    const count = Math.round((drift - .47) * 12 * density);
    for (let i = 0; i < Math.min(count, 3 + 2 * density); i++) {
      const k = 120 + i * 9, kind = pick(x, z, k) < .78 ? main : main + 1;
      add(kinds[kind % kinds.length], x, z, (pick(x, z, k + 1) - .5) * .9, (pick(x, z, k + 2) - .5) * .9, k);
      if (i < 1 + density) add('snowdrop', x, z, (pick(x, z, k + 3) - .5) * .8, (pick(x, z, k + 4) - .5) * .8, k + 2);
    }
  }
  return out;
}

export function plantMeadow(place) {
  if (!GFX.decorDensity || !(place.lawns || DRIFTS[place.theme]) || place.indoors) return null;
  const batches = new Map();
  for (const spot of planMeadow(place, GFX.decorDensity)) {
    if (place.clear?.has(spot.x + ',' + spot.z)) continue;
    if (!batches.has(spot.key)) batches.set(spot.key, []);
    batches.get(spot.key).push(spot);
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), size = new THREE.Vector3();
  const all = [];
  for (const [key, spots] of batches) {
    const { h, seasons, leafy } = KINDS[key], model = PROPS[key];
    const geo = buildVoxelMesh(model, { cacheKey: 'scatter:' + key }).geometry;
    const mesh = new THREE.InstancedMesh(geo, windMaterial(), spots.length);
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.seasons = seasons; // climate.js shows and hides them
    if (leafy) mesh.foliage = geo;
    place.group.add(mesh);
    all.push({ mesh, spots, unit: h / model.layers.length, flower: FLOWERS.includes(key) });
  }
  // The meadow opens while the island comes back to life.
  function wake() {
    for (const { mesh, spots, unit, flower } of all) {
      spots.forEach((it, i) => {
        const p = place.worldPos(it.x, it.z), life = place.cellAt(it.x, it.z).life ?? 1;
        p.x += it.dx * TILE;
        p.z += it.dz * TILE;
        const s = unit * it.s * (flower ? .55 + .45 * life : 1);
        mesh.setMatrixAt(i, m.compose(p, q.setFromAxisAngle(up, it.turn), size.setScalar(s)));
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.count = spots.length;
      if (place.nearby) place.nearby.add(mesh); else mesh.computeBoundingSphere();
    }
  }
  wake();
  // What blooms in this season, and where: for the finger of a child (rustle.js).
  const blooms = all.filter(({ mesh }) => mesh.seasons);
  return { wake, blooms: () => blooms.filter(({ mesh }) => mesh.visible) };
}
