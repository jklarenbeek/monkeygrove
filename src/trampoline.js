// A trampoline in the lawn near the start, level with the grass. Whoever stops on it bounces, higher
// every time, with a somersault or a twirl at the top, and every landing is one note higher. A tap on
// it means: again, or longer. A step ends it at the next landing. On every tier. It fills no cell and
// nothing is counted, paid or saved. With calm motion only the mat gives a little.
import { buildVoxelMesh, shape } from './voxel.js';
import { tween, ease } from './anim.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { landAt } from './chamber/land.js';
import { lawn, openSpots } from './playthings.js';
import { touches } from './tricks.js';

const N = 14, SIZE = 1.9 / N, FLAT = .5;
const STAR = ['..........', '....YY....', '....YY....', '.YYYYYYYY.', '..YYYYYY..', '...YYYY...', '..YYYYYY..', '..YY..YY..', '..Y....Y..', '..........'];
const palette = { R: '#f2545b', W: '#fff8ea', B: '#2b6cb8', Y: '#ffd64a' };
const far = (x, z) => Math.hypot(x - 6.5, z - 6.5);
const RIM = shape(N, 1, N, palette, (x, _, z) => far(x, z) < 7.1 && far(x, z) >= 5.4 && 'RW'[Math.floor((Math.atan2(z - 6.5, x - 6.5) / Math.PI + 1) * 6) % 2]);
const MAT = shape(N, 1, N, palette, (x, _, z) => far(x, z) < 5.4 && (STAR[z - 2]?.[x - 2] === 'Y' ? 'Y' : 'B'));

export const HEIGHTS = [.7, 1.1, 1.6, 2.1, 2.1, 2.1, 1.3, .6];
const TUNE = [60, 64, 67, 72, 76, 79, 72, 67];
const SPARKS = [0xffd64a, 0xffffff, 0xf2545b];

// The nearest level lawn on the first island that is free: no door, friend or toy of any season beside
// it, some room around the clock, and nothing tall in front of it.
export function springSpot(place, taken = () => false) {
  const start = place.markers?.P?.[0], { w, d } = place.size, islands = { home: 1 };
  if (!start) return null;
  const near = [...Object.values(place.portals || {}), ...Object.values(place.buildSpots || {}), ...Object.values(place.markers).flat(), ...(place.npcs || []),
    ...[0, 1, 2, 3].flatMap(salt => openSpots(place, { salt, each: salt % 2 ? 3 : 1, islands }))].filter(Boolean);
  const sights = [...(place.landmarks?.keys() || [])].map(k => k.split(',').map(Number));
  const open = (x, z, h) => { const c = place.cellAt(x, z); return lawn(c) && c.h === h && !place.landmarks?.has(x + ',' + z); };
  let best = null, least = 15;
  for (let z = 1; z < d - 1; z++) for (let x = 1; x < w - 1; x++) {
    const { h } = place.cellAt(x, z) || {}, off = Math.hypot(x - start.x, z - start.z);
    if (off < 3 || off >= least || !open(x, z, h) || landAt(x, z).id !== 'home') continue;
    let free = open(x + 2, z + 2, h) && !taken(x, z);
    for (let a = -1; free && a < 2; a++) for (let b = -1; b < 2; b++) free &&= open(x + a, z + b, h);
    if (free && near.every(t => Math.hypot(t.x - x, t.z - z) >= 2.2) && sights.every(([a, b]) => Math.hypot(a - x, b - z) >= 3.4)) { least = off; best = { x, z }; }
  }
  return best;
}

// Up and down, until the tune is over or the child wants to go on.
export function bounce(game, mat) {
  const { player } = game, m = player?.mesh;
  if (game.mode !== 'hub' || reducedMotion() || !m?.parent || player.hopping || player.locked || player.carrying || player.riding || player.queue.length || player.moveIntent) return false;
  const at = m.position.clone(), size = player.baseScale, yaw = player.facing;
  let n = 0, part = null;
  player.hopping = true; // a step that is asked for meanwhile waits in the queue
  m.userData.rest = at;
  m.rotation.order = 'YXZ';
  mat.more = 0;
  mat.guest = player;
  player.trick = () => {
    part?.cancel();
    player.trick = m.userData.rest = mat.guest = null;
    m.position.copy(at);
    m.scale.setScalar(size);
    m.rotation.set(0, yaw, 0, 'XYZ');
    player.hopping = false;
  };
  const up = () => {
    if (n >= HEIGHTS.length || (n && (player.queue.length || player.moveIntent)) || game.mode !== 'hub' || game.player !== player) {
      player.trick?.();
      if (game.player === player) player._next();
      return;
    }
    const high = HEIGHTS[n], show = high < 2 ? null : ['over', 'round'][(n + mat.more) % 2], r = player.headH / 2;
    mat.push(high);
    audio.note(TUNE[n]);
    if (high > 1.5) game.pet?.celebrate();
    let shone = false;
    part = tween({ ms: 520 * Math.sqrt(high), ease: ease.linear, onUpdate(_, k) {
      const y = 4 * k * (1 - k) * high, turn = show ? ease.inOutQuad(Math.min(1, Math.max(0, (k - .14) / .72))) * Math.PI * 2 : 0;
      const squat = Math.max(0, 1 - Math.min(k, 1 - k) / .1) * .22;
      m.scale.set(size * (1 + squat * .5), size * (1 - squat), size * (1 + squat * .5));
      m.position.set(at.x, at.y + y, at.z);
      m.rotation.set(0, yaw + (show === 'round' ? turn : 0), 0);
      if (show === 'over') { // around the middle of the body
        m.rotation.x = turn;
        m.position.set(at.x - Math.sin(yaw) * Math.sin(turn) * r, at.y + y + r * (1 - Math.cos(turn)), at.z - Math.cos(yaw) * Math.sin(turn) * r);
      }
      if (show && !shone && k > .5) {
        shone = true;
        game.particles?.emit(m.position.clone().setY(at.y + high + r), 6, { colors: SPARKS, speed: 1.1, up: 1, life: 600, spread: .2 });
      }
    }, onDone() {
      n++;
      if (mat.more && n === 6) { mat.more--; n = 4; }
      up();
    } });
  };
  up();
  return true;
}

export function trampoline(place, taken) {
  const spot = springSpot(place, taken);
  if (!spot) return null;
  const at = place.worldPos(spot.x, spot.z), [rim, cloth] = [RIM, MAT].map((model, i) => {
    const mesh = buildVoxelMesh(model, { cacheKey: 'charm:spring' + i, castShadow: false, receiveShadow: true });
    mesh.scale.set(SIZE, SIZE * FLAT, SIZE);
    mesh.position.copy(at);
    place.group.add(mesh);
    return mesh;
  });
  place.nearby?.mow(at, 1.12);
  rim.position.y += .03;
  cloth.rotation.y = Math.PI / 4; // the star stands upright on the screen
  const edge = at.clone();
  let deep = 0, speed = 0, time = 0;
  const mat = {
    spot, more: 0, guest: null, meshes: [rim, cloth],
    push(high) { speed = -1.1 - high * .5; },
    // The explorer lands here. On the way somewhere else it is only a springy step.
    step(x, z) {
      if (x !== spot.x || z !== spot.z || place.board?.(mat, bounce)) return;
      mat.push(0);
      audio.note(TUNE[0]);
    },
    // The explorer is on it, and a finger comes on the mat or on the explorer: again, or a few jumps more.
    touch({ player, world }, x, y) {
      if (player?.x !== spot.x || player.z !== spot.z) return false;
      const a = world.screenPos(at), b = world.screenPos(edge.copy(at).setX(at.x + 1).setZ(at.z - 1));
      if (Math.hypot(a.x - x, (a.y - y) * 1.6) > Math.abs(b.x - a.x) * .7 && !touches(world, player.mesh, player.headH, x, y, 20)) return false;
      if (!mat.guest) return !!place.board?.(mat, bounce);
      if (player.queue.length) return false;
      mat.more = Math.min(3, mat.more + 1);
      return true;
    },
    update(dt) {
      if (!deep && !speed) return;
      for (time += dt; time > .008; time -= .008) { speed += (-deep * 420 - speed * 9) * .008; deep += speed * .008; }
      if (Math.abs(deep) < .0005 && Math.abs(speed) < .01) deep = speed = 0;
      cloth.position.y = at.y + Math.max(-.04, deep);
    },
  };
  return mat;
}
