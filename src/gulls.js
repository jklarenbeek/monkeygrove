// Gulls that travel with the little boats (boats.js), on Medium and High. By day they turn above a
// sail, now flapping and now gliding. At night, in bad weather and with calm motion they sit on the
// mast and on the bow lantern. A tap on their boat sends them up for a round. Two draw calls.
import * as THREE from 'three';
import { voxelMaterial } from './voxel.js';
import { reducedMotion } from './a11y.js';

const SIDES = [-1, 1], FAR = 15, ROUND = 5; // seconds of a round after a tap
// boat, seat on that boat, width and height of the round, its pace
const FLOCK = [
  [0, [.22, 2.2, 0], 1.5, 3.1, 1.1], [0, [.92, 1.02, 0], 2, 2.6, -.85],
  [1, [.22, 2.2, 0], 1.7, 3, -1],
  [2, [.22, 2.2, 0], 1.6, 3.2, .95], [2, [.92, 1.02, 0], 1.9, 2.5, 1.15],
  [4, [.22, 2.2, 0], 1.8, 2.9, -1.05],
];

function blocks(list) {
  const at = [], normal = [], colour = [], index = [], cube = new THREE.BoxGeometry(), hue = new THREE.Color();
  for (const [hex, x, y, z, w, h, d] of list) {
    const base = at.length / 3, from = cube.attributes;
    hue.set(hex);
    for (let i = 0; i < from.position.count; i++) {
      at.push(x + w * from.position.getX(i), y + h * from.position.getY(i), z + d * from.position.getZ(i));
      normal.push(from.normal.getX(i), from.normal.getY(i), from.normal.getZ(i));
      colour.push(hue.r, hue.g, hue.b);
    }
    for (const i of cube.index.array) index.push(base + i);
  }
  cube.dispose();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geo.setIndex(index);
  return geo;
}

// The beak points to +x and the feet stand on 0.
const body = () => blocks([
  [0xfdfbf5, 0, .16, 0, .4, .17, .19], [0xfdfbf5, .2, .29, 0, .18, .18, .17], [0xf2a02c, .33, .27, 0, .12, .06, .07],
  [0xdfe5ec, -.04, .25, 0, .3, .05, .17], [0x39404d, -.25, .19, 0, .14, .06, .13],
  [0x20242e, .23, .32, .088, .04, .05, .01], [0x20242e, .23, .32, -.088, .04, .05, .01],
  [0xf2a02c, .02, .04, .05, .04, .09, .03], [0xf2a02c, .02, .04, -.05, .04, .09, .03],
]);
// From the shoulder to +z. The other wing is the same one turned round: a mirrored instance would be
// inside out, so it has no front or back edge.
const wing = () => blocks([[0xf1f3f5, 0, 0, .17, .24, .045, .34], [0xcdd5df, 0, 0, .42, .19, .04, .2], [0x39404d, 0, 0, .56, .12, .035, .1]]);

export function gulls(place, fleet) {
  const bodies = new THREE.InstancedMesh(body(), voxelMaterial(), FLOCK.length);
  const wings = new THREE.InstancedMesh(wing(), voxelMaterial(), FLOCK.length * 2);
  for (const mesh of [bodies, wings]) { mesh.frustumCulled = false; place.group.add(mesh); }
  const flock = FLOCK.map(([boat, seat, wide, high, pace], i) => ({
    boat: fleet[boat], seat: new THREE.Vector3(...seat), wide, high, pace, turn: i * 2.4, up: 0, stir: 0, at: new THREE.Vector3(),
  }));
  const seat = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), size = new THREE.Vector3(1, 1, 1);
  const q = new THREE.Quaternion(), lift = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  const m = new THREE.Matrix4(), arm = new THREE.Matrix4(), shoulder = new THREE.Vector3();

  function pose(gull, i, time) {
    const { boat: { mesh }, wide, high, pace, turn, at } = gull;
    const a = turn, k = gull.up * gull.up * (3 - 2 * gull.up), side = Math.sign(pace);
    mesh.updateMatrix();
    seat.copy(gull.seat).applyMatrix4(mesh.matrix);
    at.set(mesh.position.x + Math.cos(a) * wide, mesh.position.y + high + Math.sin(time * .7 + i) * .25, mesh.position.z + Math.sin(a) * wide);
    at.lerpVectors(seat, at, k);
    // Along the round in the air, along the boat on its seat.
    const ahead = Math.atan2(-Math.cos(a) * side, -Math.sin(a) * side), boat = mesh.rotation.y;
    const yaw = boat + Math.atan2(Math.sin(ahead - boat), Math.cos(ahead - boat)) * k;
    q.setFromEuler(e.set(side * .3 * k, yaw, 0));
    bodies.setMatrixAt(i, m.compose(at, q, one));
    // A few strokes, then a glide. A folded wing lies short along the back.
    const busy = Math.max(1 - k, Math.min(1, Math.max(0, Math.sin(time * .9 + i * 1.9) * 2 + .4)));
    const beat = k * (.14 + Math.sin(time * 11 + i * 2) * .6 * (gull.up < 1 ? 1 : busy));
    size.set(1, 1, .3 + .7 * k);
    SIDES.forEach((s, j) => {
      lift.setFromEuler(e.set(-beat, s < 0 ? Math.PI : 0, 0));
      arm.compose(shoulder.set(0, .23, s * .07), lift, size);
      wings.setMatrixAt(i * 2 + j, arm.premultiply(m));
    });
  }
  const still = reducedMotion();
  flock.forEach((gull, i) => pose(gull, i, 0));
  return {
    flock,
    update(dt, near, time, rest) {
      const seen = !near || flock.some(({ boat: { mesh: { position: p } } }) => Math.hypot(p.x - near.x, p.z - near.z) < FAR);
      bodies.visible = wings.visible = seen;
      if (still) return;
      flock.forEach((gull, i) => {
        gull.stir = gull.boat.joy > 0 ? ROUND : Math.max(0, gull.stir - dt);
        gull.up = Math.max(0, Math.min(1, gull.up + (rest && !gull.stir ? -dt : dt) * .7));
        gull.turn += dt * gull.pace;
        if (seen) pose(gull, i, time);
      });
      bodies.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
    },
  };
}
