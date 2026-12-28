// A swing on the open lawn of Star Sea. Whoever stops there sits down and goes higher and higher, a note at
// every top, and lower again. A tap gives a push, a step jumps off. On every tier. It fills no cell and
// nothing is counted, paid or saved. With calm motion it hangs still.
import { Group } from 'three';
import { buildVoxelMesh, shape } from './voxel.js';
import { tween, ease } from './anim.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { landAt } from './chamber/land.js';
import { placeOf } from './atlas/dial.js';
import { lawn, openSpots, reach } from './playthings.js';
import { touches } from './tricks.js';

const S = .1, TALL = 20;
export const ROPE = 1.6, SEAT = (TALL - .5) * S - ROPE; // the length of the ropes and the height of the plank
export const SWINGS = [.24, .42, .6, .78, .94, 1.04, 1.04, .8, .52, .24]; // how far, in half swings
const TUNE = [60, 64, 67, 69, 72, 76, 79, 72, 67, 60];
const SPARKS = [0xffd64a, 0xffffff, 0x9fb4ff];

const wood = { B: '#8a5230', L: '#a86a3c', Y: '#ffd23f', R: '#e5484d', W: '#fff4dc' };
// Two pairs of legs, a rung between the legs of each pair, and the beam on top.
const FRAME = shape(13, TALL, 17, wood, (x, y, z) => {
  if (y === TALL - 1) return x === 6 && (z % 16 ? 'L' : 'Y');
  if (z % 16) return null;
  const apart = Math.round((TALL - 1 - y) * .32);
  return Math.abs(x - 6) === apart ? 'B' : y === 6 && Math.abs(x - 6) < apart && 'L';
});
const HANG = shape(8, 32, 15, wood, (x, y, z) => (y === 0 ? (x % 7 ? 'R' : 'W') : (z === 1 || z === 13) && (x === 3 || x === 4) && y < 32 && 'W'));

// The nearest open lawn to the middle of the island: level ground below, no tree beside the way of the
// swing, nothing tall in front of it, and no toy of any season against its legs.
export function swingSpot(place, taken = () => false) {
  const middle = placeOf('stars'), { w, d } = place.size, islands = { stars: 1 };
  if (!place.cellAt(middle.x, middle.z)) return null;
  const near = [...Object.values(place.portals || {}), ...Object.values(place.markers || {}).flat(), ...(place.npcs || []),
    ...[0, 1, 2, 3].flatMap(salt => openSpots(place, { salt, each: salt % 2 ? 3 : 1, islands }))].filter(Boolean);
  const sights = [...(place.landmarks?.keys() || [])].map(k => k.split(',').map(Number)), way = reach(place, middle, 'stars');
  const flat = (x, z, h) => { const c = place.cellAt(x, z); return lawn(c) && c.h === h; };
  const low = (x, z, h) => { const c = place.cellAt(x, z); return !c || (c.h <= h && !c.wild?.tree && !c.wild?.sight && !place.landmarks?.has(x + ',' + z)); };
  let best = null, least = 9;
  for (let z = 1; z < d - 1; z++) for (let x = 2; x < w - 2; x++) {
    const off = Math.hypot(x - middle.x, z - middle.z);
    if (off >= least || landAt(x, z).id !== 'stars' || !way.has(z * 1000 + x)) continue;
    const { h } = place.cellAt(x, z);
    let free = !taken(x, z) && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => flat(x + a, z + b, h));
    for (let a = -2; free && a < 4; a++) for (let b = -1; b < 4; b++) if ((b < 2 && a < 3) || (a > 0 && Math.abs(a - b) < 2)) free &&= low(x + a, z + b, h);
    if (free && near.every(t => Math.hypot(t.x - x, t.z - z) >= 1.9) && sights.every(([a, b]) => Math.hypot(a - x, b - z) >= 2.4)) { least = off; best = { x, z }; }
  }
  return best;
}

// Sit down, swing until the tune is over or somebody steps off, and back on the lawn.
export function sway(game, swing) {
  const { player } = game, m = player?.mesh;
  if (game.mode !== 'hub' || reducedMotion() || !m?.parent || player.hopping || player.locked || player.carrying || player.riding || player.queue.length || player.moveIntent) return false;
  const at = m.position.clone(), size = player.baseScale, from = m.rotation.y;
  let n = 0, part = null;
  player.hopping = true; // a step that is asked for meanwhile waits in the queue
  player.face(1, 0);     // towards the viewer
  const yaw = player.facing, turn = Math.atan2(Math.sin(yaw - from), Math.cos(yaw - from));
  m.userData.rest = at;  // the camera does not swing along
  m.rotation.order = 'YXZ';
  swing.more = 0;
  swing.guest = player;
  swing.lay(0);
  player.trick = () => {
    part?.cancel();
    player.trick = m.userData.rest = swing.guest = null;
    swing.nudge(swing.angle);
    m.position.copy(at);
    m.scale.setScalar(size);
    m.rotation.set(0, yaw, 0, 'XYZ');
    player.hopping = false;
  };
  const over = () => player.queue.length || player.moveIntent || game.mode !== 'hub' || game.player !== player;
  const end = () => {
    player.trick?.();
    if (game.player === player) player._next();
  };
  const sit = a => {
    swing.lay(a);
    m.position.set(at.x + Math.sin(a) * ROPE, at.y + SEAT + (1 - Math.cos(a)) * ROPE, at.z);
    m.rotation.set(-a, yaw, 0);
  };
  // The way up to the plank, and down from it.
  const step = (up, then) => {
    part = tween({ ms: 260, ease: ease.linear, onUpdate(_, k) {
      const on = up ? k : 1 - k;
      m.position.set(at.x, at.y + SEAT * on + Math.sin(k * Math.PI) * .22, at.z);
      m.rotation.set(0, up ? from + turn * k : yaw, 0);
    }, onDone: then });
  };
  const half = () => {
    if (over()) return end();
    if (n >= SWINGS.length) return step(false, end);
    const far = SWINGS[n], way = n % 2 ? -1 : 1;
    let top = false;
    if (far > .7) audio.sfx('swoosh', { gain: .16, pitch: .8 + far * .3 });
    part = tween({ ms: 760 + far * 170, ease: ease.linear, onUpdate(_, k) {
      sit(Math.sin(k * Math.PI) * far * way);
      if (top || k < .5) return;
      top = true;
      audio.note(TUNE[n]);
      if (far < 1 || way < 0) return;
      game.pet?.celebrate();
      game.particles?.emit(m.position.clone().setY(m.position.y + player.headH), 9, { colors: SPARKS, speed: .9, up: 1, life: 1100, spread: .35 });
    }, onDone() {
      n++;
      if (swing.more && n === 7) { swing.more--; n = 5; }
      half();
    } });
  };
  step(true, half);
  return true;
}

export function starSwing(place, taken) {
  const spot = swingSpot(place, taken);
  if (!spot) return null;
  const at = place.worldPos(spot.x, spot.z), root = new Group(), rope = new Group();
  const make = (what, name, scale, parent) => {
    const mesh = buildVoxelMesh(what, { cacheKey: 'charm:swing:' + name, castShadow: true, receiveShadow: true });
    mesh.scale.setScalar(scale);
    parent.add(mesh);
    return mesh;
  };
  make(FRAME, 'frame', S, root);
  make(HANG, 'seat', .05, rope).position.y = -ROPE;
  root.position.copy(at);
  rope.position.y = SEAT + ROPE;
  root.add(rope);
  place.group.add(root);
  place.nearby?.mow(at, 1);
  // From afar a tap walks to it. Beside it the finger means a push: touch().
  place.registerPickable?.(root, () => { const who = place.playerAt?.(); return who?.x === spot.x && who.z === spot.z ? null : spot; }, { anchorY: .9, magnet: 24 });
  let force = 0, time = 0;
  const swing = {
    spot, root, rope, more: 0, guest: null, angle: 0,
    lay(a) { swing.angle = a; rope.rotation.z = a; },
    // A playmate moves it (playmates.js).
    carry(a) { force = 0; swing.lay(a); },
    // The empty seat goes on for a moment, from where it is.
    nudge(a) { force = Math.min(.5, Math.max(.12, Math.abs(a))) * (a < 0 ? -1 : 1); time = 0; },
    // Whoever stops here sits down. On the way somewhere else it is only a touch.
    step(x, z) {
      if (x !== spot.x || z !== spot.z || place.board?.(swing, sway)) return;
      swing.nudge(.2);
      audio.note(TUNE[0]);
    },
    // A finger on the swing or on the explorer: again, or a push.
    touch({ player, world }, x, y) {
      if (player?.x !== spot.x || player.z !== spot.z || player.queue.length) return false;
      const a = world.screenPos(rope.getWorldPosition(at.clone())), b = world.screenPos(at);
      const beside = Math.abs(a.x - x) < Math.max(34, Math.abs(b.y - a.y) * .6) && y > a.y - 14 && y < b.y + 24;
      if (!beside && !touches(world, player.mesh, player.headH, x, y, 24)) return false;
      if (!swing.guest) return !!place.board?.(swing, sway);
      swing.more = Math.min(3, swing.more + 1);
      return true;
    },
    update(dt) {
      if (!force || swing.guest) return;
      time += dt;
      const a = force * Math.exp(-time * 1.1) * Math.cos(time * 3.4);
      if (time > 4.5 || reducedMotion()) force = 0;
      swing.lay(force ? a : 0);
    },
  };
  return swing;
}
