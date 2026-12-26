// A small snowball on every island in winter. Whoever walks into it rolls it on, and it grows on the
// way. When it is big enough it jumps up and is a snowman (snowmen.js). A while later a new one lies
// there. Nothing is counted, paid or saved.
import * as THREE from 'three';
import { makeContactShadow } from './blobshadow.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { bits, lawn, openSpots } from './playthings.js';

export const SMALL = .25, BIG = .54;
const MORE = .036, SNOW = [0xffffff, 0xd6e8fa, 0xadcdee], EXTRA = 2, LATER = 20;

function globe() {
  const geo = new THREE.IcosahedronGeometry(1, 2), { position } = geo.attributes, colour = new Float32Array(position.count * 3), c = new THREE.Color();
  for (let i = 0; i < position.count; i++) c.set(SNOW[Math.floor(i / 3) * 7 % 5 % 3]).toArray(colour, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  mat._owned = true;
  return [geo, mat];
}

// `snow` are the snowmen. `taken` says where something else lies.
export function snowballs(place, snow, taken = () => false) {
  let balls = null, dust = null;
  const empty = (x, z) => !taken(x, z) && !snow.men?.some(m => m.x === x && m.z === z);
  const size = (ball, r) => {
    ball.r = r;
    ball.mesh.scale.setScalar(r);
    ball.mesh.position.y = r * .94;
    ball.shadow.scale.setScalar(r / SMALL);
  };
  const build = () => {
    const [geo, mat] = globe(), there = new Set();
    return openSpots(place, { salt: 6, each: 12, apart: 1 }).filter(({ id, x, z }) => {
      if (there.has(id) || taken(x, z) || snow.men.some(m => Math.hypot(m.x - x, m.z - z) < 2)) return false;
      return there.add(id);
    }).map(({ id, x, z }) => {
      const holder = new THREE.Group(), mesh = new THREE.Mesh(geo, mat), shadow = new THREE.Group();
      mesh.castShadow = true;
      shadow.add(makeContactShadow({ radius: SMALL * .95 }));
      holder.add(mesh, shadow);
      holder.position.copy(place.worldPos(x, z));
      holder.userData.alive = true;
      place.group.add(holder);
      const ball = { id, x, z, home: { x, z }, holder, mesh, shadow, roll: null, made: 0, wait: 0 };
      size(ball, SMALL);
      return ball;
    });
  };
  const free = (x, z, h) => {
    const c = place.cellAt(x, z);
    return lawn(c) && c.h === h && empty(x, z) && !balls.some(b => !b.wait && b.x === x && b.z === z);
  };
  const puff = (at, count) => { if (!reducedMotion()) (dust ??= bits(place.group)).burst(at, true, count, SNOW); };
  const rest = (ball) => {
    if (ball.r < BIG) return;
    puff(ball.holder.position, 30);
    snow.welcome(ball);
    audio.sfx('sparkle');
    ball.made++;
    ball.wait = ball.made < EXTRA ? LATER : Infinity;
    ball.holder.visible = false;
  };
  const axis = new THREE.Vector3(), spin = new THREE.Quaternion();
  return {
    get balls() { return balls; },
    update(dt) {
      const winter = place.season === 'winter';
      if (winter && snow.men) balls ??= build();
      for (const ball of balls || []) {
        ball.holder.visible = winter && !ball.wait;
        if (ball.wait) {
          ball.wait = Math.max(.001, ball.wait - dt);
          const { x, z } = ball.home, at = place.playerAt?.();
          if (ball.wait > .001 || !empty(x, z) || (at && Math.hypot(at.x - x, at.z - z) < 2)) continue;
          Object.assign(ball, { x, z, wait: 0 });
          ball.holder.position.copy(place.worldPos(x, z));
          size(ball, SMALL);
        }
        if (!ball.roll) continue;
        const r = ball.roll;
        r.k = Math.min(1, r.k + dt / r.took);
        const k = 1 - (1 - r.k) ** 1.8;
        ball.holder.position.lerpVectors(r.from, r.to, k);
        size(ball, r.small + (r.large - r.small) * k);
        ball.mesh.quaternion.copy(r.start).premultiply(spin.setFromAxisAngle(axis.set(r.way[1], 0, -r.way[0]).normalize(), r.turn * k));
        if (r.k === 1) { ball.roll = null; rest(ball); }
      }
      dust?.update(dt);
    },
    // The explorer lands on (x, z), coming from `from`.
    step(x, z, from) {
      const ball = place.season === 'winter' && balls?.find(b => !b.wait && b.x === x && b.z === z), c = place.cellAt(x, z);
      if (!ball || !c) return false;
      const [dx, dz] = from ? [Math.sign(x - from.x), Math.sign(z - from.z)] : [0, 1];
      const way = [[dx, dz], [dz, -dx], [-dz, dx]].find(([a, b]) => (a || b) && free(x + a, z + b, c.h));
      if (!way) return false;
      // A big one is heavy.
      const most = ball.r < .34 ? 3 : 2;
      let far = 1;
      while (far < most && free(x + way[0] * (far + 1), z + way[1] * (far + 1), c.h)) far++;
      ball.x = x + way[0] * far;
      ball.z = z + way[1] * far;
      const to = place.worldPos(ball.x, ball.z).clone(), small = ball.r, large = Math.min(BIG, small + far * MORE);
      audio.sfx('sand', { pitch: 1.3 - large, gain: 1.1 });
      if (reducedMotion()) {
        ball.holder.position.copy(to);
        size(ball, large);
        ball.roll = null;
        rest(ball);
      } else {
        puff(place.worldPos(x, z), 8);
        ball.roll = { k: 0, took: .35 + far * .24, from: ball.holder.position.clone(), to, small, large, way, start: ball.mesh.quaternion.clone(), turn: Math.hypot(...way) * far * 2 / (small + large) };
      }
      return true;
    },
  };
}
