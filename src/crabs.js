// The little crabs of the Crab King. One at a time runs sideways along the shore with a golden number that he
// took. Whoever jumps on it, or only bumps into it, has the number back: it flies up, the crab turns a
// somersault and digs itself in, and a little later the next one comes out somewhere else. Five numbers make a
// row: 2, 4, 6, 8, 10, and the row after it goes in fives. It asks nothing, no move is wrong, nothing is paid
// or saved, and it uses no random numbers of the game. Two draws on every tier.
import { MeshBasicMaterial, Vector3 } from 'three';
import { makeCharacter } from './entities.js';
import { CHARS } from './models.js';
import { buildVoxelMesh } from './voxel.js';
import { rimmed } from './digits.js';
import { ease } from './anim.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { landAt } from './chamber/land.js';
import { lawn, reach } from './playthings.js';
import { touches } from './tricks.js';

const LONG = 5, TALL = .46, CLOSE = .62; // cells of a walk, size of a crab, and how near is a catch
const CALM = .8, FAST = 2.3, TIRED = .5, BREATH = 1.6; // cells in a second, and the seconds it can run
const SEES = 2.8, FAR = 17, PAUSE = 2.6, PARTY = 14;
const ROWS = [2, 5, 10, 3, 4], ROW = 5, TUNE = [67, 71, 74, 79, 83];
const HERE = Math.PI / 4, WET = [-4, -2, -1, 0, 1, 2, 4]; // the edge itself is mostly planted
const gold = new MeshBasicMaterial({ vertexColors: true }); // to be read by night as well

// Pieces of level shore on the first island that the explorer can walk to: a few steps from the sea, no
// door, friend, sight or toy near them, and nothing tall (`tall`) in front. The nearest first.
export function crabWalks(place, taken = () => false, tall = [], most = 3) {
  const start = place.markers?.P?.[0], { w, d } = place.size;
  if (!start) return [];
  const { d: loose, P, ...marks } = place.markers;
  const doors = [...Object.values(place.portals || {}), ...Object.values(place.buildSpots || {}), ...Object.values(marks).flat(), ...(place.npcs || [])].filter(Boolean);
  const sights = [...(place.landmarks?.keys() || [])].map(k => k.split(',').map(Number)), ways = reach(place, start);
  const open = (x, z) => lawn(place.cellAt(x, z)) && landAt(x, z).id === 'home' && ways.has(z * 1000 + x) && !place.landmarks?.has(x + ',' + z) && !taken(x, z);
  const low = (x, z, h) => { const c = place.cellAt(x, z); return !c || (c.h <= h && !c.wild?.tree && !c.wild?.sight); };
  // As the camera sees it: somewhere behind the blocks, the balloon or the tree on the water.
  const hidden = (x, z) => tall.some(t => t && Math.abs((x - t.x) - (z - t.z)) < 2.5 && x + z < t.x + t.z && x + z > t.x + t.z - 7);
  const beach = new Map();
  for (let z = 2; z < d - 2; z++) for (let x = 2; x < w - 2; x++) {
    const off = Math.hypot(x - start.x, z - start.z);
    if (off < 3 || off > 20 || !open(x, z) || hidden(x, z)) continue;
    const { h } = place.cellAt(x, z), sea = WET.some(a => WET.some(b => !place.cellAt(x + a, z + b)));
    if (h > 1 || !sea || !low(x + 1, z + 1, h) || !low(x + 2, z + 2, h + 1)) continue;
    if (doors.some(t => Math.hypot(t.x - x, t.z - z) < 1.9) || sights.some(([p, q]) => Math.hypot(p - x, q - z) < 2.5)) continue;
    beach.set(z * 1000 + x, { x, z, h, off });
  }
  // Along the bends of the shore, without a step up or down and never past the same place twice.
  const along = (row) => {
    if (row.length === LONG) return row;
    const { x, z, h } = row.at(-1);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = beach.get((z + b) * 1000 + x + a);
      if (!next || next.h !== h || row.slice(0, -1).some(s => Math.abs(s.x - next.x) + Math.abs(s.z - next.z) < 2)) continue;
      const whole = along([...row, next]);
      if (whole) return whole;
    }
    return null;
  };
  const chosen = [];
  for (const first of [...beach.values()].sort((a, b) => a.off - b.off)) {
    if (chosen.length === most) break;
    const row = along([first]);
    if (row && chosen.every(one => one.row.every(s => row.every(t => Math.hypot(s.x - t.x, s.z - t.z) >= 2)))) chosen.push({ row, mid: row[LONG >> 1], off: first.off });
  }
  return chosen;
}

let won = 0; // numbers that came back, until the page is closed
const numberAt = n => ROWS[Math.floor(n / ROW) % ROWS.length] * (n % ROW + 1);

function golden(n) {
  const mesh = buildVoxelMesh(rimmed(n), { cacheKey: 'blocks:n' + n, castShadow: false });
  mesh.material = gold;
  mesh.userData.alive = true;
  mesh.rotation.set(-.6, HERE, 0, 'YXZ');
  return mesh;
}

// Flat for a moment, a somersault, and into the ground. The number goes up meanwhile, large enough to be read,
// and `grow` is 0 when it is over.
function escape(t, calm) {
  const k = Math.min(1, t / .95), j = calm ? 0 : Math.min(1, Math.max(0, (k - .16) / .56)), rise = Math.min(1, t / .3);
  return {
    flat: k < .16 ? Math.sin(k / .16 * Math.PI) * .55 : 0,
    up: Math.sin(j * Math.PI) * .75,
    roll: j * Math.PI * 2,
    deep: Math.max(0, (k - .72) / .28) * TALL * 1.4,
    lift: calm ? .35 : ease.outBack(rise) * .75,
    grow: Math.max(0, (1 + rise * .7) * (1 - Math.max(0, (t - 1.25) / .3))),
  };
}

export function crabs(place, taken, tall) {
  const walks = crabWalks(place, taken, tall).map(({ row }) => ({ row, line: row.map(({ x, z }) => place.worldPos(x, z).clone()) }));
  if (!walks.length) return null;
  for (const { row } of walks) for (const { x, z } of row) place.mow?.(place.worldPos(x, z), .5);
  const crab = makeCharacter(CHARS.crab, TALL, null, 'char:crab'), at = new Vector3(), size = crab.scale.x;
  crab.rotation.order = 'YXZ';
  crab.visible = false;
  place.group.add(crab);
  let state = 'away', t = 0, wait = 4, walk = null, s = 0, dir = 1, breath = BREATH, dazed = 0, feet = 0, number = null, leap = 0;
  const middle = ({ line }, p) => Math.hypot(line[LONG >> 1].x - p.x, line[LONG >> 1].z - p.z);
  // The place on the walk: 0 is the first tile, 1 the last.
  const stand = (k, out) => { const i = Math.min(LONG - 2, Math.floor(k * (LONG - 1))); return out.lerpVectors(walk.line[i], walk.line[i + 1], k * (LONG - 1) - i); };
  const ahead = new Vector3(), behind = new Vector3();
  const free = () => !place.ride && (place.mayBoard?.() ?? false); // not for the monkey of the title, before the first task, on board or under the ground (trunks.js)
  const hide = () => {
    state = 'away';
    crab.visible = false;
    number.removeFromParent();
    number = null;
  };
  // Out of the ground at the end that is furthest from the explorer, on another piece of shore than before.
  const comeOut = (near) => {
    const others = walks.filter(one => one !== walk && middle(one, near) < FAR), next = others[0] || (walk && middle(walk, near) < FAR ? walk : null);
    if (!next) return;
    walk = others.reduce((a, b) => middle(b, near) < middle(a, near) ? b : a, next);
    const back = walk.line[0].distanceToSquared(near) < walk.line[LONG - 1].distanceToSquared(near);
    s = reducedMotion() ? .5 : back ? 1 : 0;
    dir = back ? -1 : 1;
    breath = BREATH;
    dazed = t = 0;
    state = 'run';
    place.group.add(number = golden(numberAt(won)));
  };
  const caught = () => {
    state = 'caught';
    t = 0;
    leap = reducedMotion() ? 0 : s < .5 ? .3 : -.3; // aside, along its walk: the explorer stands before it
    const last = won % ROW === ROW - 1;
    audio.sfx('crab');
    audio.note(TUNE[won % ROW]);
    won++;
    wait = last ? PARTY : PAUSE;
    const top = at.clone().setY(at.y + .5);
    if (last) {
      audio.sfx('chest');
      place.fx?.emit(top, 34, { speed: 2.4, up: 3, life: 1000, spread: .5 });
    } else place.fx?.emit(top, 8, { colors: [0xffd23f, 0xffffff], speed: 1.2, up: 1.6, life: 600, spread: .3 });
  };
  return {
    walks, crab,
    get state() { return state; },
    get number() { return number; },
    get next() { return numberAt(won); },
    get cell() { return state === 'run' ? walk.row[Math.round(s * (LONG - 1))] : null; },
    // A finger on the crab or on its number: it is so startled that it stands still, and the explorer goes there.
    touch(game, x, y) {
      const { player, world } = game;
      if (state !== 'run' || !free() || !player?.mesh || !touches(world, crab, TALL * 2, x, y, 18)) return false;
      dazed = 1.6;
      const { x: a, z: b } = this.cell;
      return player.pathTo(a, b);
    },
    update(dt, near) {
      const calm = reducedMotion();
      t += dt;
      if (state === 'away') {
        if ((wait -= dt) <= 0 && near && free() && !place.routine?.shelter) comeOut(near);
        if (state === 'away') return;
      }
      let up = 0, flat = 0, roll = 0, deep = 0, lift = 0, grow = 1;
      if (state === 'run') {
        if (near && middle(walk, near) > FAR + 4) return hide(); // it comes out again near the explorer
        const body = place.heroes?.()[0]?.mesh?.position;
        stand(s, at);
        const far = body && free() ? Math.hypot(body.x - at.x, body.z - at.z) : Infinity;
        dazed = Math.max(0, dazed - dt);
        const scared = far < SEES;
        breath = scared ? breath - dt : Math.min(BREATH, breath + dt * .5);
        if (!calm && !dazed && t > .5) {
          if (scared && breath > 0) {
            // To the side that is further away from the explorer.
            const a = stand(Math.min(1, s + .12), ahead).distanceTo(body), b = stand(Math.max(0, s - .12), behind).distanceTo(body);
            if (Math.abs(a - b) > .1) dir = a > b ? 1 : -1;
          } else if (s <= 0) dir = 1; else if (s >= 1) dir = -1;
          const pace = scared ? (breath > 0 ? FAST : TIRED) : CALM, was = s;
          s = Math.min(1, Math.max(0, s + dir * pace * dt / (LONG - 1)));
          feet += Math.abs(s - was) * (LONG - 1);
        }
        stand(s, at);
        up = Math.abs(Math.sin(feet * 9)) * .05;
        roll = calm ? 0 : Math.sin(feet * 9) * .1 + (dazed ? Math.sin(t * 34) * .05 : 0);
        const out = Math.min(1, t / .4);
        deep = calm ? 0 : (1 - out) * TALL * 1.3;
        grow = calm ? 1 : ease.outBack(out);
        if (t > .4 && far < CLOSE) caught();
      }
      crab.visible = true;
      if (state === 'caught') {
        ({ flat, up, roll, deep, lift, grow } = escape(t, calm));
        stand(s + leap * roll / Math.PI / 2, at);
        crab.visible = t < .95;
        if (!grow) return hide();
      }
      crab.position.set(at.x, at.y + up - deep, at.z);
      crab.rotation.set(0, HERE + (calm ? 0 : dir * .18), roll);
      crab.scale.set(size * (1 + flat * .4), size * (1 - flat), size * (1 + flat * .4));
      if (state === 'caught') stand(s, at);
      number.position.set(at.x, at.y + TALL + .12 + lift + (state === 'run' ? up - deep : 0), at.z);
      number.scale.setScalar(.085 * grow);
    },
  };
}
