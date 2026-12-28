// Tap your own monkey, or your pet, and it answers: a twirl, a somersault or a little dance.
// Never in a lesson, a game or beside a sum: `onBody()` of each scene sees to that. It costs nothing, gives nothing and is not saved.
import { Vector3 } from 'three';
import { tween, ease, squashPulse } from './anim.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';

const HEARTS = [0xff7fae, 0xffd1e2, 0xffd966];
const arc = k => Math.sin(k * Math.PI);

// Each trick sets the mesh for the moment k, from 0 to 1. `h` is the height of the body.
const tricks = [
  { ms: 620, sound: 'hop', move(m, at, yaw, h, k) { // a twirl in the air
    m.position.y = at.y + arc(k) * h * .55;
    m.rotation.y = yaw + ease.outQuad(k) * Math.PI * 2;
  } },
  { ms: 680, sound: 'swoosh', move(m, at, yaw, h, k) { // a somersault around the middle of the body
    const turn = Math.min(1, Math.max(0, (k - .2) / .72)) * Math.PI * 2, r = h / 2;
    m.rotation.set(turn, yaw, 0);
    m.position.set(at.x - Math.sin(yaw) * Math.sin(turn) * r, at.y + arc(k) * h * .8 + r * (1 - Math.cos(turn)), at.z - Math.cos(yaw) * Math.sin(turn) * r);
  } },
  { ms: 1100, sound: 'boop', move(m, at, yaw, h, k) { // left, right, left, right
    const step = Math.sin(k * Math.PI * 4);
    m.position.y = at.y + Math.abs(step) * h * .16;
    m.rotation.set(0, yaw + step * .5, step * .2);
  } },
];
let turn = 0;

export function hearts(game, mesh, height) {
  const at = mesh.position.clone();
  at.y += height;
  game.particles?.emit(at, 7, { colors: HEARTS, speed: .9, up: 1.7, life: 700, spread: .2 });
}

function perform(game) {
  const { player } = game, m = player.mesh;
  if (player.hopping || player.locked || player.carrying) return;
  const { ms, sound, move } = tricks[turn++ % tricks.length], calm = reducedMotion();
  const at = m.position.clone(), size = player.baseScale, from = m.rotation.y;
  // First it turns to whoever is watching, the short way round.
  const { camera } = game.world, eye = camera ? camera.getWorldDirection(new Vector3()) : null;
  const to = eye ? Math.atan2(-eye.x, -eye.z) : player.facing;
  const around = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  // A step that is asked for meanwhile waits in the queue, as during a hop.
  player.hopping = true;
  player.facing = to;
  m.userData.rest = at;
  m.rotation.order = 'YXZ';
  player.trick = () => {
    player.trick = m.userData.rest = null;
    m.position.copy(at);
    m.scale.setScalar(size);
    m.rotation.set(0, to, 0, 'XYZ');
    player.hopping = false;
  };
  audio.sfx(calm ? 'pop' : sound);
  tween({
    ms: calm ? 360 : ms, ease: ease.linear,
    onUpdate(_, k) {
      const yaw = from + around * Math.min(1, k / .22);
      if (!calm) return move(m, at, yaw, player.headH, k);
      const s = squashPulse(k, .08);
      m.rotation.y = yaw;
      m.scale.set(size * s.sxz, size * s.sy, size * s.sxz);
    },
    onDone() {
      player.trick?.();
      if (game.player === player) hearts(game, m, player.headH);
      player._next();
    },
  });
  game.pet?.celebrate();
}

// Sit down for a while: in the moon, on a bench, in a boat or by the fire. `seat` is a place in the
// scene, `tune` the notes that sound meanwhile. The next step or tap ends it.
const NEAR = 2.9, SITS = 6400, BEAT = 800;
export function sit(game, { seat, tune = [], rock = 0 }) {
  const { player, world } = game, m = player?.mesh;
  if (!m || player.hopping || player.locked || player.carrying || player.queue.length || !m.parent) return false;
  const home = m.position.clone();
  if (Math.hypot(seat.x - home.x, seat.z - home.z) > NEAR) return false;
  const eye = world.camera?.getWorldDirection(new Vector3()), from = m.rotation.y, calm = reducedMotion();
  const to = eye ? Math.atan2(-eye.x, -eye.z) : player.facing, around = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  let part = null;
  player.hopping = true;
  player.facing = to;
  m.userData.rest = home;
  player.trick = () => {
    part?.cancel();
    player.trick = m.userData.rest = null;
    m.position.copy(home);
    m.rotation.set(0, to, 0);
    player.hopping = false;
  };
  const jump = (a, b, onDone) => {
    audio.sfx('hop');
    part = tween({ ms: 440, ease: ease.linear, onDone, onUpdate(_, k) {
      m.position.lerpVectors(a, b, k).y += arc(k) * .55;
      m.rotation.y = a === home ? from + around * k : to;
    } });
  };
  const leave = () => {
    m.rotation.z = 0;
    jump(seat, home, () => { player.trick?.(); player._next(); });
  };
  let beat = -1;
  jump(home, seat, () => {
    part = tween({ ms: SITS, ease: ease.linear, onDone: leave, onUpdate(_, k) {
      if (player.queue.length || player.moveIntent) { part.cancel(); leave(); return; }
      const now = k * SITS / BEAT;
      if (!calm) {
        const swing = Math.sin(now * Math.PI / 2) * rock;
        m.position.set(seat.x - swing * .5, seat.y + Math.abs(swing) * .2, seat.z + swing * .5);
        m.rotation.z = swing * .6;
      }
      if (Math.floor(now) === beat || k === 1) return;
      beat = Math.floor(now);
      if (tune[beat]) audio.note(tune[beat]);
      if (beat % 2) hearts(game, m, player.headH);
    } });
  });
  game.pet?.celebrate();
  return true;
}

// Is this finger on the body itself? `reach` is the smallest radius in pixels.
const middle = new Vector3(), top = new Vector3();
export function touches(world, mesh, height, x, y, reach) {
  middle.copy(mesh.position).y += height * .55;
  top.copy(mesh.position).y += height;
  const a = world.screenPos(mesh.parent.localToWorld(middle)), b = world.screenPos(mesh.parent.localToWorld(top));
  return Math.hypot(a.x - x, a.y - y) < Math.max(reach, Math.abs(b.y - a.y) * 1.1);
}

// The animals that live here (`place.animals`). One looks up, jumps for joy, gives hearts and
// hops along (parade.js). In its sleep it only stirs.
function touchAnimal(game, x, y) {
  const { world, player, place } = game;
  if (player?.hopping || player?.queue.length) return false;
  const one = place?.animals?.find(a => a.mesh?.parent && touches(world, a.mesh, a.tall, x, y, 16));
  if (!one) return false;
  const known = one.follows, awake = one.cheer();
  audio.sfx(awake ? 'pop' : 'boop');
  if (awake) hearts(game, one.mesh, one.tall);
  return !known; // on whoever hops along already, a tap also remains a tap on the ground
}

export function touchFriend(game, x, y) {
  const { world, player, pet } = game;
  if (player?.mesh.parent && touches(world, player.mesh, player.headH, x, y, 20)) {
    // On the way somewhere, a tap is still a tap on the ground.
    if (player.hopping || player.queue.length) return false;
    perform(game);
    return true;
  }
  if (pet?.mesh.parent && !pet.hopping && touches(world, pet.mesh, .55, x, y, 18)) {
    audio.sfx('pop');
    pet.celebrate();
    hearts(game, pet.mesh, .5);
    return true;
  }
  return touchAnimal(game, x, y);
}
