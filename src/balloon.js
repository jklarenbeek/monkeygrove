// The hot-air balloon. It stands on a quiet lawn near the start. A tap or the button, and the explorer
// and the pet jump into the basket (cruise.js, as with the little boats). It rises, the view grows
// wider, and it drifts over all the islands until a tap or a step brings it down. Without a guest it
// floats home by itself. On every tier: a slow device has a balloon of fewer blocks and a view that
// widens less. Nothing is counted, paid or saved.
import * as THREE from 'three';
import { buildVoxelMesh, shape } from './voxel.js';
import { sculptor } from './grove/sculptor.js';
import { makeContactShadow } from './blobshadow.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { lawn, openSpots } from './playthings.js';
import { landAt } from './chamber/land.js';
import { aboard } from './cruise.js';
import { arrow, seaway } from './seaway.js';
import { makeCharacter } from './entities.js';
import { getCreature } from './models.js';

export const HIGH = 4.6; // above the ground, clear of every roof and tree
const LOW = 2.1, REST = .16, NEAR = 3.4, SPEED = 2.3;

// Twelve strips of cloth, a white belt around the middle, narrow at the mouth. `n` blocks wide.
const round = k => k < .36 ? .14 + .345 * Math.sin(k / .36 * Math.PI / 2) ** .9 : .485 * Math.sqrt(Math.max(0, 1 - ((k - .36) / .66) ** 2));
const cloths = {};
const clothOf = n => cloths[n] ??= shape(n, Math.round(n * 1.13), n, { R: '#f2545b', Y: '#ffcf3f', W: '#fff8ea', B: '#3fb4e5', O: '#ff9142' }, (x, y, z) => {
  const mid = (n - 1) / 2, tall = Math.round(n * 1.13), far = Math.hypot(x - mid, z - mid), r = round(y / tall) * n;
  if (far > r || (y > 0 && y < tall - 2 && far < r - 2)) return null;
  if (y === Math.round(tall * .45)) return 'W';
  if (y > tall - 2) return 'R';
  return 'RYRYBYRYRYBY'[Math.floor((Math.atan2(z - mid, x - mid) / Math.PI + 1) * 6) % 12];
});

// Behind the title it is in the air all the time. One slow round for each flight of the parrot
// (flight.js): low where the child looks at it, higher in between, and never close to the parrot.
// From the middle of the island, at even times, with the height of the basket.
export const drift = new THREE.CatmullRomCurve3([
  [8, 32, 2.7], [8, 24, 3.4], [8, 16, 3.8], [8, 8, 4.4], [10, 2, 4.2], [18, 2, 3], [22, -2, 2.6],
  [18, -4, 3.2], [12, -4, 4.2], [12, 0, 4.4], [12, 8, 4.4], [12, 16, 3.8], [12, 24, 3.2], [12, 32, 2.9],
].map(([x, z, y]) => new THREE.Vector3(x, y, z)), true);
function float(at, u, time) {
  drift.getPoint(u, at).y += Math.sin(time * .5) * .12;
  return Math.max(0, Math.sin(time * .5 + 1)) ** 3; // now and then the burner
}

// Two friends in the basket. They wave in turn.
function friends(ship) {
  const two = [['redpanda', ship.seat], ['bunny', ship.beside]].map(([id, seat], i) => {
    const who = makeCharacter(getCreature(id).small, .5, null, 'creature:' + id + ':s');
    who.position.copy(seat);
    who.rotation.y = i ? .9 : -.5;
    ship.mesh.add(who);
    return who;
  });
  return time => two.forEach((who, i) => {
    const glad = Math.max(0, Math.sin(time * .7 + i * Math.PI));
    who.position.y = (i ? ship.beside : ship.seat).y + Math.abs(Math.sin(time * 6)) * .14 * glad;
    who.rotation.z = Math.sin(time * 6) * .12 * glad;
  });
}

// The lawn on the first island with the most room around it, not far from the start, and with nothing
// worth seeing right behind it.
export function mooring(place, taken = () => false) {
  const start = place.markers?.P?.[0], { w, d } = place.size, at = (x, z) => place.cellAt(x, z);
  if (!start) return null;
  const things = [...Object.values(place.portals || {}), ...Object.values(place.buildSpots || {}), ...Object.values(place.markers).flat(), ...(place.npcs || []),
    ...[0, 1, 2, 3, 4].flatMap(salt => openSpots(place, { salt, each: salt === 1 || salt === 3 ? 3 : 1, islands: { home: 1 } })),
    ...[...(place.landmarks?.keys?.() || [])].map(k => k.split(',').map(Number)).map(([x, z]) => ({ x, z, far: 1.4 }))].filter(Boolean);
  let best = null, most = 0;
  for (let z = 1; z < d - 1; z++) for (let x = 1; x < w - 1; x++) {
    const c = at(x, z), off = Math.hypot(x - start.x, z - start.z);
    if (off < 4 || off > 14 || !lawn(c) || landAt(x, z).id !== 'home' || 5 - off * .12 <= most || taken(x, z)) continue; // cannot win, not even with all the room there is
    let room = Infinity;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const n = at(x + a, z + b); if (!lawn(n) || n.h !== c.h) room = 0; }
    if (!room) continue;
    for (const t of things) {
      const a = t.x - x, b = t.z - z;
      if (Math.abs(a) > 7 || Math.abs(b) > 7) continue; // more room than five tiles does not count
      room = Math.min(room, Math.hypot(a, b) - (t.far || 0));
      for (let k = 1; k < 5; k++) if (Math.hypot(a + k, b + k) < 1.4) room = 0; // hidden behind the balloon
      if (room <= 1.8) break;
    }
    const score = Math.min(room, 5) - off * .12;
    if (room > 1.8 && score > most) { most = score; best = { x, z }; }
  }
  return best;
}

function build(place, art, blocks) {
  const mesh = art.group(place.group), b = art.batch(mesh), fire = art.batch(mesh, true);
  mesh.userData.alive = true;
  // The basket, open at the top, with a rim that you can hold on to.
  b.box(0x9a6536, 0, .05, 0, 1.02, .1, 1.02);
  for (const [x, z, w, d] of [[.48, 0, .08, 1.04], [-.48, 0, .08, 1.04], [0, .48, 1.04, .08], [0, -.48, 1.04, .08]]) {
    b.box(0xc98a4b, x, .24, z, w, .3, d);
    b.box(0x8a5530, x, .42, z, w + .05, .08, d + .05);
  }
  for (const x of [-.46, .46]) for (const z of [-.46, .46]) b.box(0xf3e3c0, x, 1.3, z, .045, 1.8, .045);
  b.box(0x5b6672, 0, 2, 0, .34, .1, .34);
  b.finish();
  fire.box(0xffb52e, 0, 2.14, 0, .2, .2, .2);
  fire.box(0xfff0a0, 0, 2.2, 0, .1, .28, .1);
  fire.finish();
  const flame = mesh.children.at(-1);
  const cloth = buildVoxelMesh(clothOf(blocks), { cacheKey: 'charm:balloon' + blocks }), silk = new THREE.MeshLambertMaterial({ vertexColors: true });
  silk._owned = true;
  cloth.material = silk;
  cloth.scale.setScalar(2.68 / blocks);
  cloth.position.y = 2.1;
  mesh.add(cloth);
  // The burner roars on the way up. After dark it makes a lantern of the cloth.
  const glow = (heat, night, time) => {
    flame.visible = heat > .05 || night > .3;
    const burn = Math.max(heat, night * .45) * (.9 + .1 * Math.sin(time * 23));
    flame.scale.set(1, .4 + burn, 1);
    flame.position.y = 2.04 * (.6 - burn);
    silk.color.setScalar(1 + Math.max(heat * .12, night * .8));
    silk.emissive.set(0xff8f3a).multiplyScalar(night * (.3 + heat * .15));
  };
  return { mesh, cloth, glow };
}

// The view widens on the way up, as long as the camera follows the same explorer.
function lens(place, much) {
  let base = 0, wide = 0, guest = null;
  const set = () => {
    const { world } = place;
    if (!guest || world?.followObj !== guest) { guest = null; return; }
    world.span = base * (1 + much * wide);
    world._applyProjection();
    if (!wide) guest = null;
  };
  return {
    start() { base = place.world?.span || 0; guest = place.world?.followObj || null; },
    back() { wide = 0; set(); },
    widen(aim, dt) {
      if (!guest) return;
      wide += (aim - wide) * Math.min(1, dt * 1.6);
      if (!aim && wide < .004) wide = 0;
      set();
    },
  };
}

function point(sign, home, time) {
  sign.visible = !!home;
  if (!home) return;
  sign.position.set(home.x + 1.15, home.y + 1.9 + Math.abs(Math.sin(time * 3)) * .25, home.z - .6);
  sign.rotation.y = time * 2;
}

export function balloon(place, taken, plain = false) {
  const spot = mooring(place, taken);
  if (!spot) return null;
  const home = place.worldPos(spot.x, spot.z), ground = home.y, art = sculptor();
  const { mesh, cloth, glow } = build(place, art, plain ? 10 : 16), view = lens(place, plain ? .16 : .38), sign = arrow(art, place);
  place.nearby?.mow(home, .75);
  const shadow = makeContactShadow({ radius: .8, opacity: .26, moves: true });
  shadow.position.set(home.x, ground + .02, home.z);
  place.group.add(shadow);

  // Halfway between the middle and the coast: over all the islands of the ring.
  const way = seaway(place).filter((_, i) => i % 6 === 0).map(p => p.clone().multiplyScalar(.6));
  const at = home.clone().setY(ground + REST), speed = new THREE.Vector3(), goal = new THREE.Vector3(), want = new THREE.Vector3();
  let state = 'home', next = 0, climb = 0, turn = 0, landing = null, asked = 0, host = false, heat = 0, wave = null, turns = 0;

  const ship = {
    mesh, joy: 0, pace: 1, rider: null,
    // Side by side on the near edge, and they mostly look at the child.
    seat: new THREE.Vector3(-.14, .16, .24), beside: new THREE.Vector3(.29, .22, -.1), face: Math.PI / 4,
    // The view goes up with the basket, so the land below stays in the picture.
    air: () => Math.max(0, at.y - ground - REST) * .72,
    // Down above this place, then `done`.
    land(to, done) { landing = { to, done }; state = 'down'; },
    // Empty again. `now`: something else has begun.
    leave(now) {
      landing = null;
      state = 'back';
      if (now) view.back();
    },
  };
  const steer = (dt, pace, near) => {
    want.set(goal.x - at.x, 0, goal.z - at.z);
    const far = want.length(), fast = near ? Math.min(pace, far * 1.4) : pace;
    speed.lerp(want.multiplyScalar(far ? fast / far : 0), Math.min(1, dt * (near ? 2.4 : .9)));
    at.x += speed.x * dt;
    at.z += speed.z * dt;
    return far;
  };
  const rise = (to, dt) => {
    const pull = Math.max(-1.9, Math.min(1.5, (to - at.y) * 1.3));
    climb += (pull - climb) * Math.min(1, dt * 2);
    at.y += climb * dt;
    heat += ((climb > .25 ? 1 : 0) - heat) * Math.min(1, dt * 4);
  };
  const hail = () => {
    ship.joy = .9;
    [79, 83, 86].forEach((n, i) => audio.note(n, i * .1));
    asked = place.board?.(ship, aboard) ? 0 : .6; // in the middle of a step it waits for the feet
    return !asked;
  };
  const idle = () => state === 'home' && !ship.rider;
  place.registerPickable?.(mesh, () => idle() ? spot : null, { anchorY: 1.2, magnet: 24 });

  return {
    ship, spot,
    get host() { return host; },
    get state() { return state; },
    hail,
    // A tap on the balloon. Too far away: the explorer walks there first.
    tap(x, z) {
      asked = 0;
      if (x !== spot.x || z !== spot.z || !idle() || !place.mayBoard?.() || reducedMotion()) return false;
      if (host) { hail(); return true; }
      asked = 9; // seconds to walk there
      return false;
    },
    update(dt, near, time, night) {
      const calm = reducedMotion(), { rider } = ship;
      host = !calm && idle() && !!near && !!place.mayBoard?.() && !place.routine?.shelter && !place.world?._shotTween && Math.hypot(near.x - home.x, near.z - home.z) < NEAR;
      if (asked) asked = host && place.board?.(ship, aboard) ? 0 : Math.max(0, asked - dt);
      point(sign, host && home, time);
      if (idle() && !host && !place.flight && !ship.joy && (turns = (turns + 1) % 5)) return; // on its lawn and nobody near
      ship.joy = Math.max(0, ship.joy - dt);
      if (rider && ship.pace > 1 && state === 'home') { // everybody is on board
        state = 'tour';
        view.start();
        next = way.reduce((best, p, i) => Math.hypot(p.x - at.x, p.z - at.z) < Math.hypot(way[best].x - at.x, way[best].z - at.z) ? i : best, 0);
        audio.sfx('swoosh');
      }
      if (place.flight) {
        state = 'film';
        heat = float(at, place.flight.u, time);
        if (!plain) (wave ??= friends(ship))(time);
      } else if (state === 'tour') {
        rise(ground + HIGH + Math.sin(time * .5) * .25, dt);
        goal.copy(way[next]);
        const up = Math.min(1, Math.max(0, (at.y - ground - 1) / 2));
        if (steer(dt, SPEED * up, false) < 2.2) next = (next + 1) % way.length;
      } else if (state === 'down') {
        goal.copy(landing.to);
        const far = steer(dt, SPEED * 1.3, true);
        rise(landing.to.y + (far < 2.5 ? LOW : HIGH), dt);
        if (far < .35 && at.y < landing.to.y + LOW + .2) { const { done } = landing; state = 'wait'; speed.set(0, 0, 0); climb = 0; done(); }
      } else if (state === 'back') {
        goal.copy(home);
        const far = steer(dt, near && Math.hypot(near.x - at.x, near.z - at.z) > 24 ? 9 : 3, true);
        const free = !near || Math.hypot(near.x - home.x, near.z - home.z) > 1.3; // nobody on its lawn
        rise(ground + (far > .3 ? HIGH : free ? REST : LOW), dt);
        if (far < .3 && at.y < ground + REST + .06) { state = 'home'; at.copy(home).setY(ground + REST); speed.set(0, 0, 0); climb = 0; }
      }
      view.widen(['tour', 'down'].includes(state) ? Math.min(1, Math.max(0, (at.y - ground - REST) / HIGH)) : 0, dt);
      const sway = calm || state === 'home' ? .25 : 1, hop = Math.sin(Math.min(1, ship.joy / .9) * Math.PI) * (state === 'home' ? .22 : 0);
      mesh.position.set(at.x, at.y + hop + (calm ? 0 : Math.sin(time * 1.3) * .03), at.z);
      const fast = Math.hypot(speed.x, speed.z);
      // The cloth turns slowly in the wind. The guests look a little where they go.
      if (!calm) cloth.rotation.y = turn += dt * Math.min(.16, .03 + fast * .06);
      const look = fast > .4 ? Math.sin(Math.atan2(speed.x, speed.z) - Math.PI / 4) * .9 : 0;
      ship.face += (Math.PI / 4 + look - ship.face) * Math.min(1, dt * 1.5);
      mesh.rotation.set(calm ? 0 : Math.sin(time * .9) * .025 * sway, 0, calm ? 0 : Math.cos(time * .7) * .025 * sway);
      mesh.updateMatrix();
      glow(heat, night, calm ? 0 : time);
      const c = place.cellAt(Math.floor(at.x + place.size.w / 2), Math.floor(at.z + place.size.d / 2)), high = at.y - ground;
      shadow.position.set(at.x, (c ? place.worldPos(Math.floor(at.x + place.size.w / 2), Math.floor(at.z + place.size.d / 2)).y : -.2) + .03, at.z);
      shadow.scale.setScalar(1 + high * .18);
      ship.rider?.();
    },
  };
}
