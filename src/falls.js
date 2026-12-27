// Brooks that come down the hills and fall into the sea, on the sides that look towards the child. A
// spring, a few tiles over the grass, down every terrace and over the edge. In winter they are frozen.
// A tap at the foot, and a fish jumps up; now and then one does so by itself. The water is shallow:
// everyone walks through. On every tier, one draw for a brook. Nothing is counted, paid or saved.
import * as THREE from 'three';
import { buildVoxelMesh, shape } from './voxel.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { landAt } from './chamber/land.js';
import { STEP_H } from './config.js';
import { bits, openSpots } from './playthings.js';

const LONG = 7, ENOUGH = 5, MANY = 7, APART = 9, SEA = -.2;
const WAYS = [[0, 1], [1, 0]]; // the two sides of an island that the camera sees
const VEIL = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [2, 2]];
const EVENING = new THREE.Color(.16, .05, .3);
const dice = (x, z) => { const v = Math.sin(x * 91.7 + z * 47.3) * 7919.31; return v - Math.floor(v); };

// From a high edge back over the grass, never down and never through a tree.
export function brookSpots(place, taken = () => false) {
  const { w, d } = place.size, lots = [];
  const free = (x, z) => {
    const c = place.cellAt(x, z);
    return !!c?.walk && (c.wild ? !c.wild.tree && !c.wild.crop && !c.wild.sight && !c.wild.small : '.1234'.includes(c.ch)) && !place.landmarks?.has(x + ',' + z) && !taken(x, z);
  };
  // A tree between the water and the camera.
  const hidden = path => path.reduce((n, { x, z }) => n + VEIL.filter(([a, b]) => place.cellAt(x + a, z + b)?.wild?.tree).length, 0);
  for (let z = 1; z < d - 1; z++) for (let x = 1; x < w - 1; x++) {
    if (!(place.cellAt(x, z)?.h >= 2)) continue;
    for (const [dx, dz] of WAYS) {
      if ([1, 2, 3].some(i => place.cellAt(x + dx * i, z + dz * i)) || !free(x, z)) continue;
      const path = [{ x, z, h: place.cellAt(x, z).h }];
      while (path.length < LONG) {
        const last = path.at(-1), at = { x: last.x - dx, z: last.z - dz };
        if (!free(at.x, at.z)) break;
        at.h = place.cellAt(at.x, at.z).h;
        if (at.h < last.h) break;
        path.push(at);
      }
      if (path.length + path[0].h < ENOUGH) continue; // a short brook may fall from a high edge
      lots.push({ id: landAt(x, z).id, dx, dz, path, score: path.at(-1).h * 1.5 + path.length * .5 + dice(x, z) - hidden(path) - hidden([{ x: x + dx, z: z + dz }]) * 2 });
    }
  }
  lots.sort((a, b) => b.score - a.score);
  const chosen = [];
  for (const s of lots) {
    if (chosen.length === MANY) break;
    if (chosen.every(c => c.id !== s.id && Math.hypot(c.path[0].x - s.path[0].x, c.path[0].z - s.path[0].z) >= APART)) chosen.push(s);
  }
  return chosen;
}

// The water: sixteen columns of blocks. The first is plain white, for the stones beside it; then
// seven of a quiet brook and eight of falling water. It slides along, one block at a time.
const COLUMNS = 16, ROWS = 32;
const INKS = { flow: [0x52bfe6, 0x74d2f0, 0x9fe6f8, 0xf4fdff], ice: [0x9fd4ec, 0xbbe4f6, 0xd6f1fb, 0xffffff] };
function water(kind) {
  const data = new Uint8Array(COLUMNS * ROWS * 4).fill(255);
  for (let x = 1; x < COLUMNS; x++) for (let y = 0; y < ROWS; y++) {
    const run = Math.floor((y + dice(x, 1) * ROWS) % ROWS / (x > 7 ? 5 : 4)), luck = dice(x * 3 + 1, run * 7 + 2);
    const ink = INKS[kind][(x > 7 ? [.14, .34, .62] : [.4, .72, .93]).filter(edge => luck > edge).length], at = (y * COLUMNS + x) * 4;
    data[at] = ink >> 16; data[at + 1] = ink >> 8 & 255; data[at + 2] = ink & 255;
  }
  const map = new THREE.DataTexture(data, COLUMNS, ROWS);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapT = THREE.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}

// Only the water takes the blue of the evening, not the stones. One for every island.
let wet = null;
function mask() {
  if (wet) return wet;
  wet = new THREE.DataTexture(new Uint8Array(COLUMNS * 4).map((_, i) => i < 4 ? 0 : 255), COLUMNS, 1);
  wet.needsUpdate = true;
  return wet;
}

const HALF = .3, REPEAT = 2.4, FAST = 3.6; // half as wide as it is; metres of water in the picture, on the level and falling
const STONE = [0x9aa7ad, 0xb4bfc3, 0x7f8d95];

// One brook as one mesh. `s` runs with the water, `a` across it.
function build(place, { path, dx, dz }) {
  const at = [], uv = [], colour = [], c = new THREE.Color();
  const lip = place.worldPos(path[0].x, path[0].z), base = new THREE.Vector3(lip.x + dx * .5, 0, lip.z + dz * .5);
  // Across is chosen so that the winding is the same for both sides.
  const put = (a, y, s) => at.push(dz ? a : s, y, dz ? s : -a);
  const sheet = (p, q, ink, columns, from, to) => {
    c.set(ink);
    const [l, r] = columns.map(n => n / COLUMNS);
    // p: left and right where it comes from, q: where it goes to.
    for (const [a, y, s, u, v] of [[...p[0], l, from], [...q[0], l, to], [...q[1], r, to], [...p[0], l, from], [...q[1], r, to], [...p[1], r, from]]) {
      put(a, y, s);
      uv.push(u, v);
      colour.push(c.r, c.g, c.b);
    }
  };
  const stone = (a, y, s, w, h, ink) => {
    const [l, r, b, f, u] = [a - w / 2, a + w / 2, s - w / 2, s + w / 2, y + h], still = [.2, .8];
    sheet([[l, u, b], [r, u, b]], [[l, u, f], [r, u, f]], ink, still, 0, 0);
    sheet([[l, u, f], [r, u, f]], [[l, y, f], [r, y, f]], ink, still, 0, 0);
    sheet([[r, u, f], [r, u, b]], [[r, y, f], [r, y, b]], ink, still, 0, 0);
    sheet([[l, u, b], [l, u, f]], [[l, y, b], [l, y, f]], ink, still, 0, 0);
  };
  const top = i => place.worldPos(path[i].x, path[i].z).y + .035;
  // The way of the water winds a little, but it is straight where it falls.
  const middle = s => { const i = Math.floor(-s), k = -s - i; return Math.sin(k * Math.PI) ** 2 * (dice(path[0].x + i, path[0].z) - .5) * .34; };
  const flat = [1, 8], falling = [8, 16];
  let run = 0;
  for (let i = path.length - 1; i >= 0; i--) {
    const y = top(i), end = -i, begin = i === path.length - 1 ? end - .5 : end - 1, parts = begin === end - 1 ? 6 : 3;
    for (let k = 0; k < parts; k++) {
      const [s, e] = [begin + (end - begin) * k / parts, begin + (end - begin) * (k + 1) / parts], [m, n] = [middle(s), middle(e)], next = run + (e - s) / REPEAT;
      sheet([[m - HALF, y, s], [m + HALF, y, s]], [[n - HALF, y, e], [n + HALF, y, e]], 0xffffff, flat, run, next);
      run = next;
      // Stones on the banks, here and there.
      for (const side of [-1, 1]) {
        const luck = dice(path[i].x * 7 + k, path[i].z * 5 + side);
        if (luck > .56) stone((m + n) / 2 + side * (HALF + .05), y - .04, (s + e) / 2, .11 + luck * .1, .06 + (luck - .5) * .16, STONE[Math.floor(luck * 40) % 3]);
      }
    }
    const low = i ? top(i - 1) : SEA + .02;
    if (y - low < .01) continue;
    const next = run + (y - low + .1) / FAST, wide = HALF + (i ? 0 : .06);
    // A rounded edge of white water, and down.
    sheet([[-HALF, y, end], [HALF, y, end]], [[-wide, y - .05, end + .07], [wide, y - .05, end + .07]], 0xffffff, falling, run, run + .03);
    sheet([[-wide, y - .05, end + .07], [wide, y - .05, end + .07]], [[-wide, low, end + .1], [wide, low, end + .1]], 0xffffff, falling, run + .03, next);
    for (const side of [-1, 1]) sheet(...[[[side * wide, y - .05, end - .02], [side * wide, y - .05, end + .07]], [[side * wide, low, end - .02], [side * wide, low, end + .1]]].map(p => side < 0 ? p : p.reverse()), 0xffffff, [8, 9], run, next);
    run = next;
    if (i) for (const side of [-1, 1]) stone(side * (HALF + .08), low - .03, end + .1, .2, .13, STONE[side + 1]);
  }
  // Foam runs out over the sea, between two dark rocks.
  sheet([[-HALF - .06, SEA + .03, .1], [HALF + .06, SEA + .03, .1]], [[-.58, SEA + .02, .85], [.58, SEA + .02, .85]], 0xffffff, falling, run, run + .3);
  for (const [a, s, w, h, ink] of [[-.55, .16, .3, .34, 2], [.56, .2, .26, .27, 0], [-.68, .42, .18, .2, 1], [.66, .46, .15, .17, 2]]) stone(a, SEA - .1, s, w, h, STONE[ink]);
  // The spring, in a ring of stones.
  const s = -path.length + .5, y = top(path.length - 1) - .035;
  for (let i = 0; i < 9; i++) { const a = (i / 9 * 1.5 + .75) * Math.PI, w = .17 + dice(i, path[0].x) * .1; stone(Math.cos(a - .75 * Math.PI + Math.PI) * .37, y, s + .04 - Math.abs(Math.sin(a - .75 * Math.PI)) * .3, w, w * .9, STONE[i % 3]); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geo.computeVertexNormals();
  return { geo, base };
}

// It looks towards +x.
const FISH = shape(11, 5, 3, { O: '#ff8a3d', o: '#ffb066', W: '#fff4e2', E: '#23303f' }, (x, y, z) => {
  if (x < 3) return z === 1 && Math.abs(y - 2) === 2 - x ? 'o' : z === 1 && x > 0 && y === 2 ? 'o' : null; // tail
  const wide = [1, 1.6, 2.1, 2.2, 2.1, 1.7, 1, .6][x - 3];
  if (Math.abs(y - 2) > wide || (z !== 1 && Math.abs(y - 2) > wide - 1)) return null;
  if (x === 8 && y === 3 && z !== 1) return 'E';
  return y < 1 || x === 6 ? 'W' : 'O';
});
const JUMP = 1.05, ALONE = 9, NEAR = 8; // seconds in the air, seconds between two that jump by themselves, tiles

export function falls(place, taken, ring) {
  // Not through a toy of any season.
  const toys = [0, 1, 2, 3].flatMap(salt => openSpots(place, { salt, each: 3 }));
  const spots = brookSpots(place, (x, z) => taken(x, z) || toys.some(t => (t.x - x) ** 2 + (t.z - z) ** 2 < 2.6));
  if (!spots.length) return null;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0, emissiveMap: mask() });
  mat._owned = true;
  // One brook a picture, so that a slow device does not wait for all of them at once.
  const all = [], dig = (spot) => {
    const { geo, base } = build(place, spot), mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(base);
    mesh.receiveShadow = true;
    mesh.userData.alive = true;
    place.group.add(mesh);
    for (const { x, z } of spot.path) { const p = place.worldPos(x, z); place.nearby?.mow({ x: p.x, z: p.z }, .56); }
    all.push({ ...spot, mesh, foot: { x: base.x + spot.dx * .75, z: base.z + spot.dz * .75 } });
  };
  const spot = new THREE.Vector3();
  let fish = null, up = 0, from = null, alone = ALONE, breath = 0, time = 0, drops = null, still = '';
  const frozen = () => place.season === 'winter';
  const splash = (at, many) => { if (!reducedMotion()) (drops ??= bits(place.group)).burst(at, true, many); };
  const jump = (fall) => {
    if (up > 0 || reducedMotion()) return;
    if (!fish) place.group.add(fish = buildVoxelMesh(FISH, { cacheKey: 'falls:fish', castShadow: false }));
    fish.scale.setScalar(.062);
    from = fall;
    up = JUMP;
    alone = ALONE;
    fish.visible = true;
    splash({ x: fall.foot.x, y: SEA, z: fall.foot.z }, 10);
    ring?.add(fall.foot.x, fall.foot.z, 1.7);
  };
  return {
    all,
    get fish() { return up > 0 ? fish : null; },
    // Through the shallow water.
    step(x, z) {
      const fall = all.find(f => f.path.some(p => p.x === x && p.z === z));
      if (!fall) return;
      if (frozen()) { audio.note(96, 0); return; }
      const p = place.worldPos(x, z);
      splash(p, 12);
      audio.sfx('splash', { pitch: 1.7, gain: .3 });
    },
    // A finger on the falling water or on the foam below it. The land is so near that input.js would
    // take it for a tap on the ground.
    touch({ world }, x, y) {
      const fall = all.find(({ foot, mesh: { position: p }, path }) => {
        const [a, b, side] = [[p.x, path[0].h * STEP_H, p.z], [foot.x, SEA, foot.z], [foot.x + .5, SEA, foot.z - .5]].map(at => world.screenPos(spot.set(...at)));
        const [dx, dy] = [b.x - a.x, b.y - a.y], k = Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(a.x + dx * k - x, a.y + dy * k - y) < Math.max(18, Math.abs(side.x - b.x) * .8);
      });
      if (!fall) return false;
      if (frozen()) [91, 96, 100].forEach((n, i) => audio.note(n, i * .09));
      else { audio.sfx('splash', { pitch: 1.3, gain: .7 }); jump(fall); }
      return true;
    },
    update(dt, near) {
      if (spots.length) dig(spots.shift());
      const kind = frozen() ? 'ice' : 'flow';
      if (kind !== still) {
        mat.map?.dispose();
        mat.map = water(still = kind);
        mat.needsUpdate = true;
      }
      // The light of a low sun is orange, and blue water would turn green in it.
      mat.emissive.copy(EVENING).multiplyScalar((place.lamp || 0) * (1 - (place.night || 0)));
      if (kind === 'flow' && !reducedMotion()) {
        time += dt;
        mat.map.offset.y = -Math.floor(time * .42 * ROWS) / ROWS % 1;
        alone -= dt;
      }
      if (kind === 'flow' && near && (breath -= dt) < 0) {
        breath = 1.2;
        const far = ({ foot }) => Math.hypot(foot.x - near.x, foot.z - near.z), close = all.find(fall => far(fall) < NEAR);
        if (close) audio.stream(1 - far(close) / NEAR);
        if (close && alone < 0) jump(close);
      }
      drops?.update(dt);
      if (up <= 0) return;
      up -= dt;
      const k = 1 - Math.max(0, up) / JUMP, { foot, dx, dz } = from, side = k * 1.1 - .55;
      fish.position.set(foot.x + (dz ? side : dx * .1), SEA - .25 + Math.sin(k * Math.PI) * 1.35, foot.z + (dz ? dz * .1 : -side));
      fish.rotation.set(0, dz ? 0 : Math.PI / 2, Math.cos(k * Math.PI) * 1.1);
      if (up > 0) return;
      fish.visible = false;
      splash({ x: foot.x, y: SEA, z: foot.z }, 10);
      ring?.add(fish.position.x, fish.position.z, 1.7);
    },
  };
}
