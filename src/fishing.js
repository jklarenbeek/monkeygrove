// A fishing rod on the shore of the first island. Whoever stops beside it casts the line. The float
// bobs, then dips, and something leaps out of the sea: a fish, a boot, a bottle, once in a while a
// golden fish. It always leaps back. A tap brings it up sooner, and without one it comes by itself, so nobody
// can be too late. A step ends it. On every tier. It fills no cell and nothing is counted, paid or saved.
import { Group, Vector3 } from 'three';
import { buildVoxelMesh, shape } from './voxel.js';
import { tween, ease } from './anim.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { landAt } from './chamber/land.js';
import { lawn, openSpots } from './playthings.js';
import { ripple } from './rustle.js';
import { touches } from './tricks.js';

const SEA = -.14, OUT = 2.2; // the surface, and how many tiles the float lies from the explorer
export const CASTS = 4;      // then the explorer looks around, until the next visit or tap
const SPARKS = [0xffffff, 0xbdf3ff, 0x7fd9f5], GOLD = [0xffe27a, 0xffc02e, 0xffffff];

const art = {
  fish: ['.....F....', 'T...FFFF..', 'TT.FFFFFF.', 'TTFFFFFKF.', 'TT.WWWWWW.', 'T...WWWW..'],
  boot: ['.BBBB...', '.CCCC...', '.BBBB...', '.BBBBBB.', '.BBBBBBB', '.SSSSSSS'],
  duck: ['...YYY..', '...YYKOO', 'Y..YYY..', 'YYYYYYY.', '.YYYYYY.', '..YYYY..'],
  star: ['....A....', '...ACA...', 'AAAACAAAA', '.ACCCCCA.', '..AACAA..', '.AAA.AAA.', '.A.....A.'],
  bottle: ['.EEEEEE....', 'EEWWWWEE...', 'EWWWWWWEEOO', 'EWWWWWWEEOO', 'EEWWWWEE...', '.EEEEEE....'],
};
const base = { K: '#2a2420', W: '#fff4dc', B: '#7a4a2c', C: '#e8b04a', S: '#4a3428', Y: '#ffd84a', O: '#ff9d2e', A: '#ff8a5c', E: '#4fbf8b' };
const fish = (F, T) => ({ rows: art.fish, F, T });
// The first ones come most often.
const CATCH = [fish('#ff8a3d', '#ffb45e'), fish('#4aa8e8', '#8fd0ff'), fish('#e86aa6', '#ffa9cf'), { rows: art.star }, { rows: art.boot }, { rows: art.duck }, { rows: art.bottle }];
const TREASURE = { ...fish('#ffc02e', '#ffe27a'), gold: true };
const RARE = .06;

function model({ rows, F = '#fff', T = '#fff' }) {
  const w = rows[0].length;
  return shape(w, rows.length, 2, { ...base, F, T }, (x, y) => { const c = rows[rows.length - 1 - y][x]; return c !== '.' && c; });
}

// Every tile that the explorer can walk to from here. A bridge may still have to be built.
function reach(place, start) {
  const seen = new Set([start.z * 1000 + start.x]), queue = [start];
  for (const { x, z } of queue) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const to = { x: x + a, z: z + b }, key = to.z * 1000 + to.x, c = place.cellAt(to.x, to.z);
    if (!c?.walk || seen.has(key) || landAt(to.x, to.z).id !== 'home' || !place.canWalk(place.cellAt(x, z), c)) continue;
    seen.add(key);
    queue.push(to);
  }
  return seen;
}

// The nearest low lawn or beach with open sea in front of it, on the side of the viewer.
export function shoreSpot(place, taken = () => false) {
  const start = place.markers?.P?.[0], { w, d } = place.size;
  if (!start) return null;
  const near = [...Object.values(place.portals || {}), ...Object.values(place.buildSpots || {}), ...Object.values(place.markers).flat(), ...(place.npcs || []),
    ...[0, 1, 2, 3].flatMap(salt => openSpots(place, { salt, each: salt % 2 ? 3 : 1, islands: { home: 1 } }))].filter(Boolean);
  const sights = [...(place.landmarks?.keys() || [])].map(k => k.split(',').map(Number)), low = Math.min(...near.map(t => place.cellAt(t.x, t.z)?.h ?? 9), 1);
  // Nothing tall between here and the viewer.
  const seen = (x, z, h) => [[1, 1], [2, 2], [3, 3], [1, 2], [2, 1], [2, 3], [3, 2]].every(([a, b]) => { const c = place.cellAt(x + a, z + b); return !c || (c.h <= h + 1 && !c.wild?.tree && !place.landmarks?.has((x + a) + ',' + (z + b))); });
  const way = reach(place, start);
  let best = null, least = 24;
  for (let z = 1; z < d - 5; z++) for (let x = 1; x < w - 5; x++) {
    const off = Math.hypot(x - start.x, z - start.z), c = place.cellAt(x, z);
    if (off < 3 || off >= least || !way.has(z * 1000 + x) || !(lawn(c) || (c?.walk && c.ch === ',')) || c.h > low || landAt(x, z).id !== 'home' || !seen(x, z, c.h)) continue;
    for (const [dx, dz] of [[0, 1], [1, 0]]) {
      let open = !taken(x + dx * OUT, z + dz * OUT);
      for (let far = 1; open && far < 4; far++) for (let side = -1; side < 2; side++) if (side === 0 || far > 1) open &&= !place.cellAt(x + dx * far + dz * side, z + dz * far + dx * side);
      if (open && near.every(t => Math.hypot(t.x - x, t.z - z) >= 1.9) && sights.every(([a, b]) => Math.hypot(a - x, b - z) >= 2.6)) { least = off; best = { x, z, dx, dz }; }
    }
  }
  return best;
}

const UP = new Vector3(0, 1, 0), LONG = 1.5, LEAN = .82;
const ROD = shape(1, 12, 1, { B: '#8a5230', R: '#e5484d', G: '#ffd23f' }, (x, y) => (y === 11 ? 'R' : y === 2 ? 'G' : 'B'));
const BUCKET = shape(5, 4, 5, { B: '#4aa8d8', D: '#2f86b5', W: '#d8f4ff' }, (x, y, z) => {
  const edge = Math.abs(x - 2) === 2 || Math.abs(z - 2) === 2, corner = Math.abs(x - 2) === 2 && Math.abs(z - 2) === 2;
  return !corner && (y === 0 ? 'D' : edge ? (y === 3 ? 'W' : 'B') : y === 2 && 'W');
});
const FLOAT = shape(3, 4, 3, { R: '#f2545b', W: '#fff8ea' }, (x, y, z) => (y === 3 ? x === 1 && z === 1 && 'R' : !(x !== 1 && z !== 1 && y === 0) && (y ? 'R' : 'W')));
const THREAD = shape(1, 1, 1, { W: '#ffffff' }, () => 'W');

// The game of the explorer who stands beside the rod: cast, wait, bite, up, and back into the sea.
export function angle(game, line) {
  const { player, place } = game, m = player?.mesh;
  if (game.mode !== 'hub' || !m?.parent || player.hopping || player.locked || player.carrying || player.riding || player.queue.length || player.moveIntent) return false;
  const { rest, water, dir, random } = line, calm = reducedMotion(), at = m.position.clone();
  let part = null, prey = null, left = CASTS;
  player.hopping = true; // a step that is asked for meanwhile waits in the queue
  player.face(dir.x, dir.z);
  m.rotation.y = player.facing;
  line.guest = player;
  line.pull = false;
  player.trick = () => {
    part?.cancel();
    player.trick = line.guest = null;
    player.hopping = false;
    line.bend = 0;
    line.float.position.copy(rest);
    if (prey) back();
  };
  const over = () => player.queue.length || player.moveIntent || game.mode !== 'hub' || game.player !== player;
  const end = () => { player.trick?.(); if (game.player === player) player._next(); };
  // One part of the game. `move` may end it early by returning the next part.
  const phase = (ms, move, then) => {
    part = tween({ ms, ease: ease.linear, onUpdate(_, k) {
      const next = over() ? end : move(k);
      if (!next) return;
      part.cancel();
      next();
    }, onDone: then });
  };
  const { position: f } = line.float;
  function cast() {
    if (!left--) return end();
    line.pull = false;
    audio.sfx('swoosh', { gain: .3 });
    phase(calm ? 260 : 640, k => {
      f.lerpVectors(rest, water, k);
      if (!calm) f.y += Math.sin(k * Math.PI) * 1.1;
    }, wait);
  }
  function wait() {
    ripple(place, water.x, water.z);
    phase(1300 + random() * 2300, k => {
      f.y = water.y + (calm ? 0 : Math.sin(k * 26) * .025);
      return line.pull && bite;
    }, bite);
  }
  // Three times it dips. Whoever taps has it at once.
  function bite() {
    let dips = 0;
    line.pull = false;
    phase(1900, k => {
      const dip = Math.abs(Math.sin(k * Math.PI * 3));
      f.y = water.y - dip * .2;
      line.bend = dip * .16;
      if (k * 3 >= dips) { dips++; audio.sfx('drop', { gain: .5 }); }
      return line.pull && land;
    }, land);
  }
  function land() {
    const thing = random() < RARE ? TREASURE : CATCH[Math.floor(random() ** 1.3 * CATCH.length)], high = at.clone();
    high.x += dir.x * .75;
    high.z += dir.z * .75;
    high.y += player.headH + .35;
    prey = line.show(thing);
    line.bend = 0;
    ripple(place, water.x, water.z);
    phase(calm ? 200 : 620, k => {
      prey.position.lerpVectors(water, high, ease.outQuad(k));
      if (!calm) { prey.position.y += Math.sin(k * Math.PI) * .7; prey.rotation.z = (1 - k) * 5; }
      f.lerpVectors(water, rest, k);
    }, () => {
      prey.rotation.z = 0;
      audio.sfx(thing.gold ? 'chest' : 'pop');
      if (thing.gold) for (const [i, n] of [72, 76, 79, 84].entries()) audio.note(n, i * .11);
      game.particles?.emit(high.clone().setY(high.y + .3), thing.gold ? 26 : 9, { colors: thing.gold ? GOLD : SPARKS, speed: 1.2, up: 1.6, life: 800, spread: .3 });
      game.pet?.celebrate();
      phase(thing.gold ? 1700 : 1150, k => { if (!calm) prey.rotation.z = Math.sin(k * 24) * .16 * (1 - k); }, () => { back(); phase(420, () => {}, cast); });
    });
  }
  // It leaps back on its own, also when the explorer has gone.
  function back() {
    const free = prey, from = prey.position.clone(), to = water.clone();
    prey = null;
    to.x += dir.x * .5;
    to.z += dir.z * .5;
    tween({ ms: calm ? 160 : 560, ease: ease.linear, onUpdate(_, k) {
      free.position.lerpVectors(from, to, k);
      if (calm) return;
      free.position.y += Math.sin(k * Math.PI) * .5;
      free.rotation.z = -k * 3;
    }, onDone() {
      free.removeFromParent();
      if (!place.disposed) ripple(place, to.x, to.z);
    } });
  }
  cast();
  return true;
}

// `fleet` are the boats, `others` what else floats or stands here ({ spot } in tiles).
export function fishing(place, fleet, others = [], random = Math.random) {
  const spot = shoreSpot(place, (x, z) => {
    const { x: a, z: b } = place.worldPos(x, z);
    return fleet?.crosses(a, b) || place.moored?.some(m => Math.hypot(m.x - a, m.z - b) < m.wide + 1)
      || others.some(o => o?.spot && Math.hypot(o.spot.x - x, o.spot.z - z) < 3);
  });
  if (!spot) return null;
  const make = (what, name, size, parent) => {
    const mesh = buildVoxelMesh(what, { cacheKey: 'charm:fishing:' + name, castShadow: false });
    mesh.scale.setScalar(size);
    parent.add(mesh);
    return mesh;
  };
  const dir = new Vector3(spot.dx, 0, spot.dz), side = dir.clone().cross(UP), ground = place.worldPos(spot.x, spot.z);
  const stand = new Group(), rod = new Group(), tip = new Vector3();
  stand.position.copy(ground);
  rod.position.copy(dir).multiplyScalar(.44).addScaledVector(side, .34);
  rod.rotation.order = 'YXZ';
  rod.rotation.y = Math.atan2(dir.x, dir.z);
  stand.add(rod);
  const pole = make(ROD, 'rod', .06, rod), bucket = make(BUCKET, 'bucket', .07, stand);
  pole.scale.y = LONG / 12;
  bucket.position.copy(dir).multiplyScalar(.2).addScaledVector(side, -.4);
  const float = make(FLOAT, 'float', .075, place.group), thread = make(THREAD, 'thread', .02, place.group);
  place.group.add(stand);
  // From afar a tap walks to it. Beside it the finger means the game itself: touch().
  place.registerPickable?.(stand, () => { const at = place.playerAt?.(); return at?.x === spot.x && at.z === spot.z ? null : spot; }, { anchorY: .5, magnet: 20 });
  place.nearby?.mow(ground, .7);
  const line = {
    spot, dir, random, float, bend: 0, guest: null, pull: false,
    rest: new Vector3(), water: ground.clone().addScaledVector(dir, OUT).setY(SEA),
    show(thing) {
      const mesh = make(model(thing), CATCH.indexOf(thing), .11, place.group);
      mesh.position.copy(line.water);
      mesh.rotation.y = Math.PI / 4; // broadside to the viewer
      return mesh;
    },
    // On the way somewhere else nobody goes fishing: angle() sees to that.
    step(x, z) { if (x === spot.x && z === spot.z) place.board?.(line, angle); },
    // A finger on the float, the rod, the bucket or the explorer.
    touch({ player, world }, x, y) {
      if (!player || player.x !== spot.x || player.z !== spot.z || player.queue.length) return false;
      const by = (thing, reach) => { const a = world.screenPos(thing.getWorldPosition(tip)); return Math.hypot(a.x - x, a.y - y) <= reach; };
      if (!by(float, 48) && !by(rod, 30) && !by(bucket, 30) && !touches(world, player.mesh, player.headH, x, y, 24)) return false;
      if (!line.guest) return !!place.board?.(line, angle);
      return line.pull = true;
    },
    update() {
      rod.rotation.x = LEAN + line.bend;
      tip.set(0, LONG, 0).applyEuler(rod.rotation).add(rod.position).add(stand.position);
      if (!line.guest) float.position.copy(line.rest);
      // The thread runs from the tip to the float.
      thread.position.copy(tip).add(float.position).multiplyScalar(.5);
      thread.position.y += .13;
      thread.scale.set(.02, .02, Math.max(.05, Math.hypot(tip.x - float.position.x, tip.y - float.position.y - .26, tip.z - float.position.z)));
      thread.lookAt(place.group.localToWorld(tip.setY(tip.y)));
    },
  };
  rod.rotation.x = LEAN;
  line.rest.set(0, LONG, 0).applyEuler(rod.rotation).add(rod.position).add(ground);
  line.rest.y -= .75;
  float.position.copy(line.rest);
  line.update();
  return line;
}
