// Friends who like the trampoline, the slide and the swing as well (charm.js, on Medium and High). A bunny
// bounces while nobody else does, and a red panda swings. A piglet, in winter a penguin, climbs the slide
// from the wrong end, slips now and then, and comes down with a whoosh. When the explorer is near they make
// room and look on. At night and in the rain they sleep beside their toys. They make no sound, fill no cell
// and use no random numbers of the game.
import * as THREE from 'three';
import { makeCharacter } from './entities.js';
import { getCreature } from './models.js';
import { buildVoxelMesh } from './voxel.js';
import { PENGUIN } from './floes.js';
import { reducedMotion } from './a11y.js';
import { resting } from './seasons.js';
import { ROPE, SEAT } from './swing.js';

const SIZE = .5, AWAY = 2.6, SEES = 17;
const WIDE = [.24, .42, .6, .72, .72, .72, .6, .4, .2];
const HIGH = [.45, .8, 1.15, 1.15, 1.15, .7, .35];
// Which way to look when going from a to b: always half towards the child, because from the side they are thin.
const HERE = Math.PI / 4;
const face = (a, b) => { const off = Math.atan2(b.x - a.x, b.z - a.z) - HERE; return HERE + Math.max(-.8, Math.min(.8, Math.atan2(Math.sin(off), Math.cos(off)))); };

function body(id) {
  if (id !== 'penguin') return makeCharacter(getCreature(id).full, SIZE, null, 'creature:' + id + ':f');
  const g = new THREE.Group(), mesh = buildVoxelMesh(PENGUIN, { cacheKey: 'charm:penguin', castShadow: false });
  mesh.scale.setScalar(SIZE / PENGUIN.layers.length);
  g.userData.alive = true;
  return g.add(mesh);
}

// A small animal that makes one move after another. With calm motion it ends its move at once and stands still.
export function friend(place) {
  let mesh = null, who = '', size = 1, move = null, time = 0;
  const from = new THREE.Vector3();
  return {
    at: new THREE.Vector3(), yaw: HERE,
    asleep: false, tall: SIZE, stir: 0,
    get mesh() { return mesh; },
    // A finger on it (tricks.js). True when it was awake.
    cheer() {
      if (this.asleep) this.stir = 1;
      else if (!move) this.go(this.at, { ms: 620, high: .35, turn: 1, yaw: HERE });
      return !this.asleep;
    },
    get busy() { return !!move; },
    be(id, make = body) {
      if (id === who) return;
      who = id;
      mesh?.removeFromParent();
      mesh = make(id);
      mesh.rotation.order = 'YXZ';
      mesh.traverse((o) => { if (o.isMesh) o.castShadow = false; });
      size = mesh.scale.x;
      place.group.add(mesh);
    },
    // `path(k, out)` instead of a straight line, `turn` and `roll` in whole rounds, `lean` backwards (a number, or by `k`).
    go(to, { ms = 340, high = .3, turn = 0, roll = 0, lean = 0, path = null, yaw = null } = {}) {
      from.copy(this.at);
      if (yaw !== null) this.yaw = yaw;
      else if (to.distanceToSquared(from) > .01) this.yaw = face(from, to);
      move = { to: to.clone(), ms, high, turn, roll, lean, path, t: 0 };
    },
    update(dt) {
      if (reducedMotion()) dt = move ? 9 : 0;
      time += dt;
      const p = mesh.position;
      let breath = 1 + Math.sin(time * 4) * .03, squat = 0;
      p.copy(this.at);
      mesh.rotation.set(0, this.yaw, 0);
      if (this.asleep && !move) { mesh.rotation.x = .36; this.stir = Math.max(0, this.stir - dt / .7); breath = .68 + Math.sin(time * 1.4) * .02 + Math.sin(this.stir * Math.PI) * .2; } // like the pets of ambient.js
      if (move) {
        const m = move, k = Math.min(1, (m.t += dt * 1000) / m.ms), a = m.roll * k * Math.PI * 2;
        if (m.path) m.path(k, p); else p.lerpVectors(from, m.to, k);
        p.y += 4 * k * (1 - k) * m.high;
        mesh.rotation.set(a - (m.lean.call ? m.lean(k) : m.lean), this.yaw + m.turn * k * Math.PI * 2, 0);
        p.y += SIZE / 2 * (1 - Math.cos(a));
        squat = m.high ? Math.max(0, 1 - Math.min(k, 1 - k) / .12) * .2 : 0;
        breath = 1;
        if (k === 1) { this.at.copy(m.to); move = null; }
      }
      mesh.scale.set(size * (1 + squat * .5), size * breath * (1 - squat), size * (1 + squat * .5));
    },
  };
}

// Never a copy of the explorer or of their pet (hub.js).
const like = (place, ids) => ids.find(id => !place.mine?.includes(id));

// The corner that is furthest away from the explorer.
const roomy = (corners, near) => corners.reduce((a, b) => near && b.distanceToSquared(near) > a.distanceToSquared(near) ? b : a);

function jumper(place, mat) {
  const pal = friend(place), top = place.worldPos(mat.spot.x, mat.spot.z, .06), corners = [[1, -1], [-1, -1], [-1, 1], [1, 1]].map(([a, b]) => new THREE.Vector3(top.x + a * 1.12, top.y - .06, top.z + b * 1.12));
  let n = -1, wait = 2.5, round = 0;
  pal.be(like(place, ['bunny', 'kitten', 'duckling']));
  (place.animals ||= []).push(pal);
  pal.at.copy(corners[0]);
  return (dt, near, play, asleep) => {
    const free = play && !mat.guest && !(near && Math.hypot(near.x - top.x, near.z - top.z) < AWAY);
    if (!pal.busy) {
      if (n < 0) {
        wait -= dt;
        if (near && pal.at.distanceTo(near) < 1.1) pal.go(roomy(corners, near));
        else if (free && wait < 0) { n = 0; pal.go(top, { high: .5 }); }
      } else if (free && n < HIGH.length) {
        const high = HIGH[n], trick = high > 1 ? (n + round) % 3 : 0;
        mat.push(high * .6);
        pal.go(top, { ms: 500 * Math.sqrt(high), high, turn: trick === 1 ? 1 : 0, roll: trick === 2 ? 1 : 0, yaw: HERE });
        n++;
      } else {
        mat.push(.2);
        n = -1;
        wait = 3 + (++round * 7) % 5;
        pal.go(roomy(corners, near), { high: .5 });
      }
    }
    pal.asleep = asleep;
    pal.update(dt);
  };
}

// It rests where the balloon does not hide it.
function climber(place, slide) {
  const { line, base, end } = slide, pal = friend(place), on = (k, out) => out.copy(line.getPoint(k)).add(base);
  const rests = [[1, 0], [0, 1]].map(([a, b]) => place.worldPos(end.x + a, end.z + b)), foot = on(1, new THREE.Vector3()), to = new THREE.Vector3();
  const STEPS = 10;
  let step = -1, wait = 4, round = 0;
  const down = (k) => {
    step = -2;
    pal.go(foot, { ms: 300 + 900 * (1 - k), high: 0, lean: .5, yaw: 0, path: (q, out) => on(k + (1 - k) * (q * .4 + q * q * .6), out) });
  };
  pal.at.copy(rests[0]);
  (place.animals ||= []).push(pal);
  return (dt, near, play, asleep) => {
    pal.be(place.season === 'winter' ? 'penguin' : like(place, ['piglet', 'redpanda', 'kitten']));
    const free = play && !slide.guest && !(near && Math.abs(near.x - base.x) < AWAY && near.z > base.z - AWAY && near.z < foot.z + AWAY);
    if (!pal.busy) {
      if (step === -1) {
        wait -= dt;
        if (near && pal.at.distanceTo(near) < 1.1) pal.go(roomy(rests, near));
        else if (free && wait < 0) { step = 0; pal.go(foot, { high: .35 }); }
      } else if (step === -2) { // down again: aside, or once more
        step = -1;
        wait = 4 + (++round * 5) % 7;
        pal.go(roomy(rests, near), { ms: 420, high: .45 });
      } else if (!free || (round % 3 === 1 && step === 6)) down(1 - step / STEPS); // slipped, or somebody comes
      else if (step < STEPS) pal.go(on(1 - ++step / STEPS, to), { ms: 300, high: .14, yaw: Math.PI });
      else down(0);
    }
    pal.asleep = asleep;
    pal.update(dt);
  };
}

// It swings while nobody comes near, and lets go at once when somebody else sits down.
function swinger(place, swing) {
  const { x, z } = swing.spot, corners = [[1, -1], [-1, -1], [-1, 1], [1, 1]].filter(([a, b]) => place.cellAt(x + a, z + b)?.walk).map(([a, b]) => place.worldPos(x + a, z + b).clone());
  const pal = friend(place), foot = place.worldPos(x, z).clone(), plank = foot.clone().setY(foot.y + SEAT);
  if (!corners.length) return null;
  let n = -1, wait = 1.5, round = 0;
  pal.be(like(place, ['redpanda', 'duckling', 'kitten']));
  (place.animals ||= []).push(pal);
  pal.at.copy(corners[0]);
  const off = (near) => {
    if (n > 0 && !swing.guest) swing.nudge(swing.angle);
    n = -1;
    wait = 3 + (++round * 5) % 4;
    pal.at.copy(pal.mesh.position);
    pal.go(roomy(corners, near), { ms: 420, high: .4 });
  };
  return (dt, near, play, asleep) => {
    const free = play && !swing.guest && !(near && Math.hypot(near.x - foot.x, near.z - foot.z) < AWAY);
    if (n >= 0 && swing.guest) off(near);
    else if (!pal.busy) {
      if (n < 0) {
        wait -= dt;
        if (near && pal.at.distanceTo(near) < 1.1) pal.go(roomy(corners, near));
        else if (free && wait < 0) { n = 0; pal.go(plank, { high: .35 }); }
      } else if (free && n < WIDE.length) {
        const far = WIDE[n] * (n % 2 ? -1 : 1), angle = k => Math.sin(k * Math.PI) * far;
        pal.go(plank, { ms: 760 + WIDE[n] * 170, high: 0, yaw: Math.PI / 2, lean: angle, path(k, at) {
          const a = angle(k);
          swing.carry(a);
          at.set(plank.x + Math.sin(a) * ROPE, plank.y + (1 - Math.cos(a)) * ROPE, plank.z);
        } });
        n++;
      } else off(near);
    }
    pal.asleep = asleep;
    pal.update(dt);
  };
}

export function playmates(place, { spring, slide, swing }) {
  const seat = swing && swinger(place, swing);
  const all = [seat && [seat, place.worldPos(swing.spot.x, swing.spot.z)], spring && [jumper(place, spring), place.worldPos(spring.spot.x, spring.spot.z)], slide && [climber(place, slide), place.worldPos(slide.spot.x, slide.spot.z + 3)]].filter(Boolean);
  return {
    update(dt, near) {
      const now = place.routine, asleep = !!now && (resting('bunny', now) || now.shelter || now.weather === 'rain');
      const play = !reducedMotion() && !asleep;
      for (const [live, { x, z }] of all) if (place.flight || !near || Math.hypot(near.x - x, near.z - z) < SEES) live(dt, near, play, asleep);
    },
  };
}
