// A toy for every season on the home islands: puddles to splash in, in spring and in the
// rain, a beach ball in summer and heaps of leaves in autumn. Winter has its snowman
// (snowmen.js). Walking into them is all there is to it: they fill no cell, ask nothing,
// give nothing and never touch a save or the random numbers of a game.
import * as THREE from 'three';
import { buildVoxelMesh } from './voxel.js';
import { makeContactShadow } from './blobshadow.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { landAt } from './chamber/land.js';
import { placeOf } from './atlas/dial.js';

export const lawn = c => !!c && c.walk && (c.wild ? !c.wild.tree && !c.wild.sight && !c.wild.crop : c.ch === '.');
const pick = (x, z) => { const s = Math.sin(x * 41.3 + z * 289.1) * 9157.31; return s - Math.floor(s); };

// Every open spot around the middle of an island. The toys share one walk over the map.
const grounds = new WeakMap();
function walkOver(place) {
  const { cells, size, markers } = place, open = [], at = (x, z) => cells[z]?.[x];
  for (let z = 1; z < size.d - 1; z++) for (let x = 1; x < size.w - 1; x++) {
    const c = at(x, z);
    if (!lawn(c)) continue;
    const { id } = landAt(x, z), home = id === 'home', middle = home ? markers.P?.[0] : placeOf(id);
    if (!middle) continue;
    const far = Math.hypot(x - middle.x, z - middle.z);
    if (far < (home ? 5 : 3) || far > (home ? 9 : 8)) continue;
    let free = true;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const n = at(x + dx, z + dz); if (!lawn(n) || n.h !== c.h) free = false; }
    if (free) open.push({ id, x, z });
  }
  return open;
}

// Open spots on the lawns around the middle of each island, always the same ones.
export function openSpots(place, { salt = 0, each = 1, islands = null, apart = 3 } = {}) {
  if (!grounds.has(place)) grounds.set(place, walkOver(place));
  const found = {};
  for (const { id, x, z } of grounds.get(place)) if (!islands || islands[id]) (found[id] ??= []).push({ id, x, z, score: pick(x + salt * 7, z + salt * 3) });
  return Object.values(found).flatMap(list => {
    const chosen = [];
    for (const s of list.sort((a, b) => b.score - a.score)) {
      if (chosen.length === each) break;
      if (chosen.every(c => Math.hypot(c.x - s.x, c.z - s.z) >= apart)) chosen.push(s);
    }
    return chosen;
  });
}

// Every tile of an island that the explorer can walk to from here. A bridge may still have to be built.
export function reach(place, start, id = 'home') {
  const seen = new Set([start.z * 1000 + start.x]), queue = [start];
  for (const { x, z } of queue) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const to = { x: x + a, z: z + b }, key = to.z * 1000 + to.x, c = place.cellAt(to.x, to.z);
    if (!c?.walk || seen.has(key) || landAt(to.x, to.z).id !== id || !place.canWalk(place.cellAt(x, z), c)) continue;
    seen.add(key);
    queue.push(to);
  }
  return seen;
}

const HEAP = {
  palette: { R: '#d9542b', O: '#f08a2c', Y: '#f7bd3f', B: '#a8562a' },
  layers: [
    ['..ROYO..', '.OYRBYR.', 'RYOYROYO', 'OBRYOYRY', 'YOYORYBO', 'ROYBYOYR', '.YRYOBO.', '..OYRY..'],
    ['........', '..YORO..', '.OYRYOY.', '.ROYOYR.', 'YBYROYO.', '.OROYBO.', '..RYOR..', '........'],
    ['........', '...R....', '..YOYO..', '.OYROYR.', '.RYOYRO.', '..OYBY..', '...R....', '........'],
    ['........', '........', '...YO...', '..OYRY..', '..YOYO..', '...RO...', '........', '........'],
    ['........', '........', '........', '...OY...', '...YR...', '........', '........', '........'],
  ],
};
// Six bright strips around a white cap.
const SIDES = ['#ef4f56', '#fff7e8', '#ffc53d', '#fff7e8', '#2f9fd8', '#fff7e8'];
const LEAVES = [0xd9542b, 0xf08a2c, 0xf7bd3f, 0xffd766], DROPS = [0xbfeaff, 0x8fd4f5, 0xffffff];
const R = .3; // of the ball

function ball() {
  const geo = new THREE.SphereGeometry(R, 18, 10).toNonIndexed(), { position } = geo.attributes;
  const colour = new Float32Array(position.count * 3), c = new THREE.Color();
  for (let i = 0; i < position.count; i += 3) {
    const [x, y, z] = [0, 1, 2].map(k => (position.getComponent(i, k) + position.getComponent(i + 1, k) + position.getComponent(i + 2, k)) / 3);
    c.set(Math.abs(y) > R * .95 ? SIDES[1] : SIDES[Math.floor((Math.atan2(z, x) / Math.PI / 2 + 1) * 6) % 6]);
    for (let k = 0; k < 3; k++) c.toArray(colour, (i + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat._owned = true;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

// A puddle is a patch of sky on the ground, in blocks like everything else here.
const POOL = ['...ooo..', '.oowwoo.', 'oowwwwoo', 'owwwwwwo', 'oowhhwwo', '.owwwwoo', '..ooooo.'];
function pool() {
  const at = [], colour = [], index = [], c = new THREE.Color(), s = 1.02 / 8;
  POOL.forEach((row, z) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    c.set({ o: 0x6fc0dc, w: 0x9fdcf0, h: 0xe9fbff }[ch]);
    const n = at.length / 3, [a, b] = [(x - 4) * s, (z - 3.5) * s];
    at.push(a, 0, b, a, 0, b + s, a + s, 0, b + s, a + s, 0, b);
    for (let k = 0; k < 4; k++) colour.push(c.r, c.g, c.b);
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geo.setIndex(index);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .82, depthWrite: false });
  mat._owned = true;
  return [geo, mat];
}

// Leaves that whirl up and sail down, drops that jump and fall. One mesh for all of them.
const BITS = 72;
export function bits(group) {
  const mat = new THREE.MeshLambertMaterial();
  mat._owned = true;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, BITS);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.userData.alive = true;
  const all = Array.from({ length: BITS }, () => ({ life: 0 })), m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < BITS; i++) mesh.setColorAt(i, c.set(0xffffff));
  group.add(mesh);
  let next = 0;
  return {
    get busy() { return mesh.visible; },
    burst(at, wet, count, colours = wet ? DROPS : LEAVES) {
      for (let i = 0; i < count; i++, next = (next + 1) % BITS) {
        const a = (i + pick(i, next)) / count * Math.PI * 2, v = .6 + pick(next, i) * 1.1;
        all[next] = { wet, life: wet ? .8 : 1.8 + pick(i, 3), age: 0, x: at.x, y: at.y + .12, z: at.z, a, v, up: (wet ? 2.5 : 2.2) + pick(i, 9) * 1.4, size: wet ? .085 : .13 };
        mesh.setColorAt(next, c.set(colours[i % colours.length]));
      }
      mesh.instanceColor.needsUpdate = true;
      mesh.visible = true;
    },
    update(dt) {
      if (!mesh.visible) return;
      let alive = false;
      all.forEach((b, i) => {
        if (b.life > 0) {
          b.life -= dt;
          b.age += dt;
          if (b.wet) {
            b.up -= 9 * dt;
            b.x += Math.cos(b.a) * b.v * dt;
            b.z += Math.sin(b.a) * b.v * dt;
          } else {
            // A leaf circles while it climbs, then sways down.
            b.up = Math.max(-.75, b.up - 4.2 * dt);
            const turn = b.a + b.age * 3.4;
            b.x += Math.cos(turn) * b.v * dt;
            b.z += Math.sin(turn) * b.v * dt;
          }
          b.y += b.up * dt;
          alive = true;
        }
        const size = b.life > 0 ? b.size * Math.min(1, b.life * 4) : 0;
        q.setFromEuler(e.set(b.wet ? 0 : (b.age || 0) * 4 + i, i, b.wet ? 0 : (b.age || 0) * 3));
        m.compose(p.set(b.x || 0, b.y || 0, b.z || 0), q, s.set(size, b.wet ? size : size * .22, size));
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.visible = alive;
    },
  };
}

// Several of the same thing in one draw, each with a size of its own.
function many(group, geo, mat, spots, place, lift) {
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, spots.length)), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3();
  mesh.count = spots.length;
  mesh.userData.alive = true;
  const things = spots.map(({ id, x, z }) => ({ id, x, z, at: place.worldPos(x, z).clone(), turn: Math.floor(pick(z, x) * 4) * Math.PI / 2, full: 1 }));
  const lay = (thing, i) => {
    m.compose(thing.at.clone().setY(thing.at.y + lift), q.setFromAxisAngle(up, thing.turn), s.set(.75 + .25 * thing.full, .2 + .8 * thing.full, .75 + .25 * thing.full));
    mesh.setMatrixAt(i, m);
    mesh.instanceMatrix.needsUpdate = true;
  };
  things.forEach(lay);
  mesh.computeBoundingSphere();
  group.add(mesh);
  return { mesh, things, lay };
}

export function playthings(place) {
  const { group } = place;
  let heaps = null, balls = null, pools = null, dust = null;
  const makeHeaps = () => {
    const { geometry, material } = buildVoxelMesh(HEAP, { cacheKey: 'heap' }), size = .92 / 8;
    if (!geometry._heap) geometry._heap = geometry.clone().scale(size, size, size);
    geometry._heap._cached = true;
    const all = many(group, geometry._heap, material, openSpots(place, { salt: 1, each: 3 }), place, 0);
    all.mesh.castShadow = all.mesh.receiveShadow = true;
    return all;
  };
  const makeBalls = () => openSpots(place, { salt: 2 }).map(({ x, z }) => {
    const holder = new THREE.Group(), mesh = ball();
    mesh.position.y = R;
    mesh.rotation.set(.5, pick(x, z) * 6, .35);
    holder.add(mesh, makeContactShadow({ radius: .27 }));
    holder.position.copy(place.worldPos(x, z));
    holder.userData.alive = true;
    group.add(holder);
    return { x, z, holder, mesh, roll: null };
  });
  const free = (x, z, h) => {
    const c = place.cellAt(x, z);
    return lawn(c) && c.h === h && !balls.some(b => b.x === x && b.z === z);
  };
  const axis = new THREE.Vector3(), spin = new THREE.Quaternion();
  const wet = () => place.season !== 'winter' && (place.season === 'spring' || ['rain', 'storm'].includes(place.routine?.weather));

  function kick(b, x, z, from) {
    const { h } = place.cellAt(x, z), [dx, dz] = from ? [Math.sign(x - from.x), Math.sign(z - from.z)] : [0, 1];
    const way = [[dx, dz], [dz, -dx], [-dz, dx]].find(([a, c]) => (a || c) && free(x + a, z + c, h));
    if (!way) return false;
    let far = 1;
    while (far < 4 && free(x + way[0] * (far + 1), z + way[1] * (far + 1), h)) far++;
    b.x = x + way[0] * far;
    b.z = z + way[1] * far;
    const to = place.worldPos(b.x, b.z);
    if (reducedMotion()) b.holder.position.copy(to);
    else b.roll = { k: 0, took: .45 + far * .22, from: b.holder.position.clone(), to: to.clone(), start: b.mesh.quaternion.clone(), way, turn: Math.hypot(...way) * far / R };
    audio.sfx('pop', { pitch: 1.35, gain: .55 });
    return true;
  }

  return {
    get heaps() { return heaps; },
    get balls() { return balls; },
    get pools() { return pools; },
    update(dt) {
      const autumn = place.season === 'autumn', summer = place.season === 'summer', damp = wet();
      if (autumn) heaps ??= makeHeaps();
      if (summer) balls ??= makeBalls();
      if (damp) pools ??= many(group, ...pool(), openSpots(place, { salt: 3, each: 3 }), place, .022);
      if (heaps) {
        heaps.mesh.visible = autumn;
        const at = place.playerAt?.();
        heaps.things.forEach((heap, i) => {
          if (heap.full >= 1 || (at && at.x === heap.x && at.z === heap.z)) return;
          // The wind sweeps the leaves together again.
          heap.wait -= dt;
          if (heap.wait > 0) return;
          heap.full = Math.min(1, heap.full + dt / 3);
          heaps.lay(heap, i);
        });
      }
      if (pools) pools.mesh.visible = damp;
      for (const b of balls || []) {
        b.holder.visible = summer;
        if (!b.roll) continue;
        const r = b.roll;
        r.k = Math.min(1, r.k + dt / r.took);
        const k = 1 - (1 - r.k) ** 2.2;
        b.holder.position.lerpVectors(r.from, r.to, k);
        b.mesh.position.y = R + Math.abs(Math.sin(k * Math.PI * 3)) * .42 * (1 - k) ** 1.4;
        axis.set(r.way[1], 0, -r.way[0]).normalize();
        b.mesh.quaternion.copy(r.start).premultiply(spin.setFromAxisAngle(axis, r.turn * k));
        if (r.k === 1) b.roll = null;
      }
      dust?.update(dt);
    },
    // The explorer lands on (x, z), coming from `from`.
    step(x, z, from) {
      const here = t => t.x === x && t.z === z;
      if (place.season === 'summer') {
        const b = balls?.find(here);
        if (b && place.cellAt(x, z) && kick(b, x, z, from)) return true;
      }
      const heap = place.season === 'autumn' ? heaps?.things.findIndex(here) ?? -1 : -1;
      if (heap >= 0) {
        const thing = heaps.things[heap];
        if (thing.full > .5) {
          if (!reducedMotion()) (dust ??= bits(group)).burst(thing.at, false, 34);
          audio.sfx('turf', { pitch: .8, gain: 1.6 });
          audio.sfx('sand', { pitch: 1.7, gain: .7 });
        }
        thing.full = 0;
        thing.wait = 5;
        heaps.lay(thing, heap);
        return true;
      }
      const puddle = wet() && pools?.things.find(here);
      if (!puddle) return false;
      if (!reducedMotion()) (dust ??= bits(group)).burst(puddle.at, true, 24);
      audio.sfx('splash', { pitch: 1.5, gain: .4 });
      return true;
    },
  };
}
