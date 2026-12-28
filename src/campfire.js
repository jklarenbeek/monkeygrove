// The campfire on Music Beach. Whoever stops beside it holds a marshmallow above the flames: it turns
// golden, then brown. A tap eats it, at any moment. Without a tap the explorer eats it by itself once it is
// golden. Only a player who has tapped can let it burn, for the fun of it: puff, and there is the next one.
// A step ends it. On every tier. Nothing is counted, paid or saved.
import { BoxGeometry, Color, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, Vector3 } from 'three';
import { buildVoxelMesh, shape } from './voxel.js';
import { ease, squashPulse } from './anim.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { makeGlowPlane, makeGlowSprite } from './glow.js';
import { pastime } from './pastime.js';
import { touches } from './tricks.js';

export const ROUNDS = 4; // then the explorer looks at the fire, until the next visit or tap
const ROAST = 9000, GOLD = .42, BROWN = .74; // how long until it burns, and from where on it is golden and brown
const LOOKS = [[0, '#fffaf0'], [.22, '#fff3d8'], [GOLD, '#f6c466'], [BROWN, '#d98a35'], [.88, '#8a4d23'], [1, '#3a251b']].map(([k, c]) => [k, new Color(c)]);
const CRUMBS = { soft: [0xffffff, 0xfff3d8], gold: [0xffe27a, 0xffc02e, 0xffffff], brown: [0xd98a35, 0xf6c466], black: [0x3b3634, 0x6b6460, 0x8d8682] };

// Logs like a star in a ring of stones.
const HEARTH = shape(13, 4, 13, { S: '#a9a39b', s: '#8e8880', L: '#8a5230', l: '#6f3f24', G: '#ff9a3c', g: '#e2571f' }, (x, y, z) => {
  const a = x - 6, b = z - 6, far = Math.hypot(a, b);
  if (far > 5.1 && far < 6.5) return y < ((x * 5 + z * 3) % 4 ? 2 : 1) && ((x * 3 + z * 7) % 5 ? 'S' : 's');
  const log = Math.min(Math.abs(a), Math.abs(b)) < 1 || Math.abs(Math.abs(a) - Math.abs(b)) < 1;
  if (y === 0) return far < 3.2 ? ((x + z) % 2 ? 'G' : 'g') : far < 5 && log && 'L';
  return log && far < 4.6 - y * 1.1 && ((x + y) % 2 ? 'L' : 'l');
});
// Two flames, one inside the other, that lick up at a different pace.
const flame = (r, high, key) => shape(r * 2 + 1, high, r * 2 + 1, { O: '#ff7a1f', R: '#f2501c', Y: '#ffd23f', W: '#fff2a8' }, (x, y, z) => {
  const a = x - r, b = z - r, k = y / high, wide = (r + .4) * (k < .25 ? .72 + k * 1.1 : Math.cos((k - .25) * 2)) + ((x * 3 + z * 5) % 3) * .3 - .3;
  return Math.hypot(a, b) <= wide && (key === 'in' ? (k < .5 ? 'W' : 'Y') : k < .45 ? 'O' : (x + z + y) % 3 ? 'O' : 'R');
});
const SWEET = new BoxGeometry(.24, .24, .24), TUNE = [67, 71, 74];
SWEET._cached = true; // shared, never freed with a place
const STICK = shape(1, 1, 1, { B: '#8a5a34' }, () => 'B');

export const doneness = k => (k >= 1 ? 'black' : k >= BROWN ? 'brown' : k >= GOLD ? 'gold' : 'soft');
export function crust(k, out = new Color()) {
  const i = Math.max(1, LOOKS.findIndex(([at]) => k <= at)), [a, from] = LOOKS[i - 1], [b, to] = LOOKS[i];
  return out.lerpColors(from, to, Math.min(1, (k - a) / (b - a)));
}

export function toast(game, fire) {
  const { player } = game, m = player?.mesh, calm = reducedMotion();
  if (!m) return false;
  const at = m.position.clone(), size = player.baseScale ?? m.scale.x;
  let treat = null, left = ROUNDS, own = false; // whether this player taps
  const drop = () => { treat?.gone(); treat = null; };
  const play = pastime(game, fire, () => {
    m.position.copy(at);
    m.scale.setScalar(size);
    m.rotation.y = player.facing;
    drop();
  });
  if (!play) return false;
  const { phase, end } = play;
  const mouth = at.clone().addScaledVector(fire.dir, .26).setY(at.y + (player.headH || 1) * .62);
  const hand = at.clone().addScaledVector(fire.dir, .3).setY(at.y + .34), above = fire.at.clone().addScaledVector(fire.dir, -.12).setY(fire.at.y + .74);
  fire.tapped = false;
  function next() {
    if (!left--) return end();
    treat = fire.serve();
    audio.sfx('pick', { gain: .4 });
    phase(calm ? 200 : 420, k => { treat.hold(hand, at.clone().lerp(above, ease.outQuad(k)).setY(hand.y + (above.y - hand.y) * k)); }, roast);
  }
  function roast() {
    const ready = GOLD + .06 + fire.random() * (BROWN - GOLD - .12); // when an explorer without taps takes a bite
    let done = 0;
    fire.tapped = false;
    phase(ROAST, k => {
      done = k;
      treat.look(k);
      if (!calm) treat.hold(hand, above, Math.sin(k * 40) * .035);
      if (fire.tapped) own = true;
      return (fire.tapped || (!own && k >= ready)) && (() => eat(done));
    }, burn);
  }
  function eat(k) {
    const how = doneness(k), from = treat.mesh.position.clone();
    phase(calm ? 160 : 300, t => {
      treat.mesh.position.lerpVectors(from, mouth, t);
      treat.mesh.scale.setScalar(1 - t * .5);
    }, () => {
      drop();
      audio.sfx('pop');
      if (how === 'gold') TUNE.forEach((note, i) => audio.note(note, .05 + i * .1));
      game.particles?.emit(mouth.clone(), how === 'gold' ? 16 : 6, { colors: CRUMBS[how], speed: .9, up: 1.3, life: 700, spread: .2 });
      if (how === 'gold') game.pet?.celebrate();
      phase(760, t => { // it chews
        if (calm) return;
        const { sy, sxz } = squashPulse((t * 3) % 1, .07);
        m.scale.set(size * sxz, size * sy, size * sxz);
      }, () => { m.scale.setScalar(size); next(); });
    });
  }
  // It was left too long.
  function burn() {
    const from = treat.mesh.position.clone();
    drop();
    audio.sfx('boop');
    game.particles?.emit(from, 16, { colors: CRUMBS.black, speed: .7, up: 1.9, life: 1000, spread: .22 });
    phase(900, t => { if (!calm) m.rotation.y = player.facing + Math.sin(t * Math.PI * 6) * .3 * (1 - t); }, () => { m.rotation.y = player.facing; next(); });
  }
  next();
  return true;
}

// The fire stands on x, z. `seats` are the cells beside it where the explorer stops.
export function campfire(place, x, z, seats, random = Math.random) {
  const group = new Group(), over = new Vector3(), at = place.worldPos(x, z), tint = new Color();
  group.position.copy(at);
  place.group.add(group);
  const hearth = buildVoxelMesh(HEARTH, { cacheKey: 'campfire:hearth', receiveShadow: true });
  hearth.scale.setScalar(.92 / 13);
  hearth.embers = [[0, 5, 0]]; // sparks on Medium and High (smoke.js)
  group.add(hearth);
  const burning = new MeshBasicMaterial({ vertexColors: true, fog: false }); // fire needs no light
  burning._owned = true;
  const flames = [flame(3, 9, 'out'), flame(2, 7, 'in')].map((what, i) => {
    const mesh = buildVoxelMesh(what, { cacheKey: 'campfire:flame' + i, castShadow: false });
    mesh.material = burning;
    mesh.position.set(i ? .07 : 0, .12, i ? .07 : 0); // the inner one a little towards the viewer
    mesh.userData.alive = true;
    group.add(mesh);
    return mesh;
  });
  const pool = makeGlowPlane(0xff9d45, 4.4, .44), halo = makeGlowSprite(0xffa04a, 1.1, .3);
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = .09;
  pool.renderOrder = 1;
  halo.position.set(.4, .6, .4);
  group.add(pool, halo);
  let time = 0, glow = -1, here = null, sat = false;
  const flicker = () => flames.forEach((mesh, i) => {
    const s = (i ? .068 : .074), lick = reducedMotion() ? 0 : Math.sin(time * (i ? 11 : 7.3)) * .1 + Math.sin(time * (i ? 5.1 : 3.7) + 1) * .09;
    mesh.scale.set(s * (1 - lick * .4), s * (1 + lick), s * (1 - lick * .4));
    mesh.rotation.y = lick * 1.6;
  });
  const fire = {
    at, seats, random, spot: { x, z }, dir: new Vector3(0, 0, 1), guest: null, tapped: false, group,
    serve() {
      const mesh = new Mesh(SWEET, new MeshLambertMaterial({ emissiveIntensity: .6 })), stick = buildVoxelMesh(STICK, { cacheKey: 'campfire:stick', castShadow: false });
      mesh.material._owned = true;
      place.group.add(mesh, stick);
      const treat = {
        mesh, look: k => mesh.material.emissive.copy(mesh.material.color.copy(crust(k, tint))), // the fire shines on it, also at night
        gone() { mesh.removeFromParent(); stick.removeFromParent(); mesh.material.dispose(); },
        hold(hand, tip, sway = 0) {
          mesh.position.set(tip.x + sway, tip.y, tip.z - sway);
          stick.position.copy(hand).add(mesh.position).multiplyScalar(.5);
          stick.scale.set(.045, .045, Math.max(.05, hand.distanceTo(mesh.position)));
          stick.lookAt(place.group.localToWorld(over.copy(mesh.position)));
        },
      };
      treat.look(0);
      return treat;
    },
    // A finger on the fire or on the explorer beside it.
    touch({ player, world }, px, py) {
      if (!player || !seats.some(s => s.x === player.x && s.z === player.z) || player.queue.length) return false;
      const foot = world.screenPos(over.copy(at)), top = world.screenPos(over.set(at.x, at.y + .9, at.z)), wide = Math.max(26, (foot.y - top.y) * .6);
      const on = Math.abs(px - foot.x) <= wide && py >= top.y - 14 && py <= foot.y + wide * .6;
      if (!on && !touches(world, player.mesh, player.headH, px, py, 20)) return false;
      if (!fire.guest) return !!place.board?.(fire, toast);
      return fire.tapped = true;
    },
    update(ms) {
      time += Math.min(.05, ms / 1000);
      flicker();
      const dark = place.lamp || 0;
      if (dark !== glow) {
        glow = dark;
        pool.visible = halo.visible = dark > .05;
        pool.material.opacity = pool.userData.baseOpacity * dark;
        halo.material.opacity = halo.userData.baseOpacity * dark;
      }
      const p = place.playerAt?.(), seat = p && seats.find(s => s.x === p.x && s.z === p.z);
      if (seat !== here) { here = seat; sat = false; }
      if (!seat || sat || !place.mayBoard?.()) return; // not for the monkey of the title
      fire.dir.set(Math.sign(x - seat.x), 0, Math.sign(z - seat.z));
      sat = !!place.board?.(fire, toast);
    },
  };
  // From afar a tap walks to it.
  place.registerPickable?.(group, () => {
    const p = place.playerAt?.();
    return !p || seats.some(s => s.x === p.x && s.z === p.z) ? null : [...seats].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
  }, { anchorY: .4, magnet: 22 });
  flicker();
  place.addEntity(fire);
  return fire;
}
