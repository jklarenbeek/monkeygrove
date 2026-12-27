// Little boats sail round the islands, on every quality tier (charm.js, and `plainSea` for Low).
// They keep to the open sea outside the ring, so they never meet a bridge. A tap rings the bell on
// board, and whoever stands close enough sails along (cruise.js). Nothing is counted, paid or saved.
import * as THREE from 'three';
import { sculptor } from './grove/sculptor.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { ripple } from './rustle.js';
import { aboard } from './cruise.js'; // comes with the boats, not with the first download

const STEPS = 144, ROOM = 3, SPEED = .55;
const crews = [
  { hull: 0xe95d48, sail: [0xfffaf0, 0xff8f5c], fur: 0x8a5a34, face: 0xf3c999 },
  { hull: 0x2a9ccb, sail: [0xffd451, 0xfffaf0], fur: 0xf6a13c, face: 0xfff0d6 },
  { hull: 0x57b963, sail: [0xffb3d1, 0xfffaf0], fur: 0x9aa4ad, face: 0xeef2f5 },
  { hull: 0x7d5fc4, sail: [0xa9e07a, 0xfffaf0], fur: 0xfff3e2, face: 0xffc9d6 },
  { hull: 0xf0a030, sail: [0x7fd8e8, 0xfffaf0], fur: 0x5b4636, face: 0xe8d2b0 },
];

// A closed way round everything that is land, in places of the group.
export function seaway(place) {
  const { w, d } = place.size, far = Math.hypot(w, d) / 2 + 2;
  const land = (x, z) => place.cellAt(Math.floor(x + w / 2), Math.floor(z + d / 2))
    || place.moored?.some(b => Math.abs(b.x - x) < b.wide && Math.abs(b.z - z) < .5);
  const shore = Array.from({ length: STEPS }, (_, i) => {
    const a = i / STEPS * Math.PI * 2;
    for (let r = far; r > 0; r -= .5) if (land(Math.cos(a) * r, Math.sin(a) * r)) return r;
    return 0;
  });
  // First as wide as the widest neighbour, then smooth. The mean of maxima never cuts a cape.
  const wide = 6, turn = i => (i + STEPS * 2) % STEPS;
  const near = (list, i, f) => f(Array.from({ length: wide * 2 + 1 }, (_, k) => list[turn(i + k - wide)]));
  const reach = shore.map((_, i) => near(shore, i, l => Math.max(...l)));
  const even = reach.map((_, i) => near(reach, i, l => l.reduce((n, v) => n + v, 0) / l.length));
  return even.map((r, i) => {
    const a = i / STEPS * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * (r + ROOM), 0, Math.sin(a) * (r + ROOM));
  });
}

function build(art, parent, { hull, sail, fur, face }, plain) {
  const boat = art.group(parent), b = art.batch(boat), light = plain ? b : art.batch(boat, true);
  // The bow points to +x.
  for (const [y, w, d] of [[-.06, 1.3, .56], [.08, 1.66, .74], [.2, 1.8, .8]]) b.box(y > .15 ? 0xfffaf0 : hull, 0, y, 0, w, .14, d);
  b.box(hull, 1, .24, 0, .3, .2, .4);
  b.box(0xc98a4b, -.05, .28, 0, 1.5, .05, .56);
  b.box(0x8a5530, .22, 1.2, 0, .09, 2, .09);
  b.box(0x8a5530, -.3, .56, 0, 1.06, .06, .06);
  for (let i = 0; i < 7; i++) {
    b.box(sail[i % 3 === 1 ? 1 : 0], -.32 + i * .07, .72 + i * .2, 0, .98 - i * .14, .2, .05);
    if (i < 5) b.box(sail[0], .46 - i * .03, .66 + i * .2, 0, .4 - i * .07, .2, .05);
  }
  b.box(0xe5484d, .1, 2.24, 0, .26, .14, .03);
  // The sailor sits at the helm.
  b.box(fur, -.68, .46, 0, .28, .3, .3);
  b.box(fur, -.66, .76, 0, .34, .3, .36);
  b.box(face, -.49, .74, 0, .04, .2, .26);
  for (const s of [-1, 1]) {
    b.box(0x2b2320, -.46, .78, s * .08, .02, .07, .05);
    b.box(fur, -.68, .84, s * .22, .1, .14, .1);
  }
  b.box(0xfffaf0, -.66, .95, 0, .3, .08, .32);
  b.box(0x2b4a6b, -.66, 1.02, 0, .2, .08, .22);
  b.box(0x2b4a6b, .92, .56, 0, .05, .5, .05);
  light.box(0xffe27a, .92, .86, 0, .18, .2, .18);
  b.box(0x2b4a6b, .92, .99, 0, .24, .06, .24);
  b.finish();
  if (!plain) light.finish();
  return boat;
}

// A yellow arrow hops above a boat that is close enough to jump aboard.
const INVITES = 6.5;
export function arrow(art, place) {
  const sign = art.group(place.group), b = art.batch(sign, true);
  [[.6, .2, 0], [.42, .14, .14], [.24, .14, .28], [.1, .12, .4]].forEach(([w, h, y]) => {
    b.box(0xfffaf0, 0, -y - .02, 0, w + .1, h + .06, .16);
    b.box(0xffc83d, 0, -y, .03, w, h, .16);
  });
  b.finish();
  sign.visible = false;
  return sign;
}

// The lantern on the bow lights the water after dark: soft in the middle, a little restless.
function shine(place, fleet, sea) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { level: { value: 0 }, time: { value: 0 } },
    vertexShader: `varying vec2 at; varying float turn; void main() {
      at = uv * 2. - 1.; turn = float(gl_InstanceID) * 1.7;
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float level; uniform float time; varying vec2 at; varying float turn; void main() {
      float r = 1. - min(1., length(at));
      float ripple = .86 + .14 * sin(at.y * 16. + time * 1.8 + turn) * sin(at.x * 9. - time * 1.1);
      gl_FragColor = vec4(1., .74, .34, r * r * level * ripple); }`, // laid over: added to blue it would be white
    transparent: true, depthWrite: false,
  });
  mat._owned = true;
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat, fleet.length);
  pools.frustumCulled = pools.visible = false;
  pools.renderOrder = 1;
  place.group.add(pools);
  const m = new THREE.Matrix4(), bow = new THREE.Vector3(), { level, time: now } = mat.uniforms;
  return (time, lamp) => {
    level.value += (lamp * .75 - level.value) * .04;
    pools.visible = level.value > .01;
    if (!pools.visible) return;
    now.value = reducedMotion() ? 0 : time;
    fleet.forEach(({ mesh }, i) => {
      bow.set(.92, 0, 0).applyEuler(mesh.rotation).add(mesh.position);
      pools.setMatrixAt(i, m.makeScale(4.2, 1, 4.2).setPosition(bow.x, sea + .05, bow.z));
    });
    pools.instanceMatrix.needsUpdate = true;
  };
}

export function boats(place, ring, sea, plain = false) {
  const way = seaway(place), art = sculptor(), calm = reducedMotion();
  const fleet = crews.map((crew, i) => ({ mesh: build(art, place.group, crew, plain), at: (i + .3) / crews.length * STEPS, joy: 0, wake: i, pace: 1, speed: 1, aside: 0 }));
  const here = new THREE.Vector3(), next = new THREE.Vector3();
  const spot = (at, out) => {
    const i = Math.floor(at), a = way[i % STEPS], b = way[(i + 1) % STEPS];
    return out.copy(a).lerp(b, at - i);
  };
  const sail = (boat, dt, time) => {
    const i = Math.floor(boat.at);
    boat.speed += (boat.pace - boat.speed) * Math.min(1, dt * 1.6);
    boat.at = (boat.at + dt * SPEED * boat.speed / Math.max(.2, way[i % STEPS].distanceTo(way[(i + 1) % STEPS]))) % STEPS;
    spot(boat.at, here);
    spot((boat.at + 1.5) % STEPS, next);
    // Room for a boat with a guest, which sails faster: the others move out to sea.
    const guest = !boat.rider && fleet.some(b => b.rider && b.mesh.position.distanceToSquared(boat.mesh.position) < 30);
    boat.aside += ((guest ? 2.2 : 0) - boat.aside) * Math.min(1, dt * 1.3);
    const out = 1 + boat.aside / Math.hypot(here.x, here.z);
    here.multiplyScalar(out);
    next.multiplyScalar(out);
    boat.joy = Math.max(0, boat.joy - dt);
    const jump = Math.sin(Math.min(1, boat.joy / .9) * Math.PI) * .3, k = time + boat.wake * 2;
    boat.mesh.position.set(here.x, sea + .1 + (calm ? 0 : Math.sin(k * 1.4) * .04) + jump, here.z);
    boat.mesh.rotation.set(calm ? 0 : Math.sin(k * 1.1) * .06, Math.atan2(here.z - next.z, next.x - here.x), calm ? 0 : Math.sin(k * .9) * .04);
    boat.mesh.updateMatrix();
    boat.rider?.();
  };
  for (const boat of fleet) sail(boat, 0, 0);
  const glow = plain ? null : shine(place, fleet, sea), sign = arrow(art, place);
  let host = null; // the boat that the explorer could jump on now
  let asked = null, patience = 0; // a tap in the middle of a step counts when the feet are down
  const invite = (near, time) => {
    let far = INVITES;
    host = null;
    if (!calm && near && place.mayBoard?.()) for (const boat of fleet) {
      const { x, z } = boat.mesh.position, d = Math.hypot(x - near.x, z - near.z);
      if (d < far) { far = d; host = boat; }
    }
    sign.visible = !!host;
    if (!host) return;
    sign.position.copy(host.mesh.position).y += 3.5 + Math.abs(Math.sin(time * 3)) * .3;
    sign.rotation.y = time * 2;
  };
  const hail = (boat) => {
    if (boat.joy <= 0) {
      boat.joy = .9;
      audio.note(88);
      audio.note(88, .22);
      ring.add(boat.mesh.position.x, boat.mesh.position.z, 3.4, 1.9);
    }
    asked = place.board?.(boat, aboard) ? null : boat;
    patience = .5;
  };
  return {
    fleet,
    // Is this place on the route? The whale comes up beside it.
    crosses: (x, z) => way.some(p => Math.hypot(p.x - x, p.z - z) < 2.6),
    greet(x, z) {
      const boat = fleet.find(({ mesh: { position: p } }) => Math.hypot(p.x - x, p.z - z) < 1.8);
      if (boat) hail(boat);
      return !!boat;
    },
    get host() { return host; },
    hail,
    update(dt, near, time, lamp = 0) {
      glow?.(time, lamp);
      invite(near, time);
      if (asked && ((patience -= dt) < 0 || place.board?.(asked, aboard))) asked = null;
      for (const boat of fleet) {
        sail(boat, calm ? 0 : dt, time);
        const { position: p } = boat.mesh;
        // A small wake, only where somebody can see it.
        if (!calm && near && Math.floor(time / 1.6 + boat.wake * .3) !== Math.floor((time - dt) / 1.6 + boat.wake * .3)
          && Math.hypot(p.x - near.x, p.z - near.z) < 12) ring.add(p.x, p.z, 1.9, 2.2);
      }
    },
  };
}

// The sea of a slow device: the same boats and the same ride, one draw call for each boat in view.
export function plainSea(place, lamps) {
  if (!place.water || place.landmarks === undefined) return lamps;
  const fleet = boats(place, { add() {} }, -.2, true);
  let time = 0;
  return {
    boats: fleet,
    update(dtMs) {
      const dt = Math.min(.05, dtMs / 1000), at = place.playerAt?.();
      time += dt;
      lamps.update(dtMs);
      fleet.update(dt, place.ride || (at && place.worldPos(at.x, at.z)), time);
    },
    touch: (x, z) => fleet.greet(x, z) || ripple(place, x, z),
  };
}
