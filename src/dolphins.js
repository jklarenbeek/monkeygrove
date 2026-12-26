// Whoever sails along on a little boat (cruise.js) gets company: now and then three dolphins leap
// beside it, on the side of the open sea. On Medium and High. They are only there to look at.
import { Group } from 'three';
import { buildVoxelMesh, shape } from './voxel.js';
import { audio } from './audio.js';

const HOPS = 5, BEAT = 1.35, PAUSE = 11; // leaps in a row, seconds of a leap, seconds of rest
// The nose points to +x.
const model = () => shape(17, 9, 9, { B: '#a9cfe6', b: '#86b4d4', W: '#ffffff', E: '#1d2433' }, (x, y, z) => {
  const side = Math.abs(z - 4), long = (x - 8) / 7, fat = 2.7 * Math.sqrt(Math.max(0, 1 - long * long)), up = y - 3.4;
  if (x < 3) return y === 3 && side < 4 - x && side > x - 2 ? 'b' : null; // the tail lies flat
  if (x > 13) return side < 1 && (y === 2 || y === 3) ? (y === 2 ? 'W' : 'B') : null; // the beak
  if (y > 5) return z === 4 && x > 6 && x < 11 - (y - 6) && x > 5 + (y - 6) * .5 ? 'b' : null; // the fin on its back
  if (x > 8 && x < 11 && y === 2 && side === 3) return 'b';
  if (side * side + up * up > fat * fat) return null;
  if (x === 12 && y === 4 && side > 0) return 'E';
  return y < 3 ? 'W' : y > 4 ? 'b' : 'B';
});

export function dolphins(place, ring, sea) {
  const group = new Group(), pod = [];
  group.visible = false;
  place.group.add(group);
  let rest = 4, time = 0, was = null, course = { x: 1, z: 0 };
  // Built at the first ride only: most visits have none.
  const build = () => {
    const kind = model();
    for (let i = 0; i < 3; i++) {
      const mesh = buildVoxelMesh(kind, { cacheKey: 'charm:dolphin', castShadow: false });
      mesh.scale.setScalar([.118, .106, .08][i]);
      mesh.rotation.order = 'YXZ';
      group.add(mesh);
      pod.push({ mesh, ahead: [1.8, .1, -1.7][i], out: [2.8, 4.2, 3.3][i], late: i * .42, leap: 0, wet: true });
    }
  };
  return {
    group,
    get leaping() { return group.visible; },
    update(dt, ride) {
      // Whoever steps ashore sees them finish this leap, out where they are.
      const guest = !!ride;
      if (!guest) {
        if (!group.visible) { rest = 4; was = null; return; }
        ride = was;
      }
      if (was) {
        const dx = ride.x - was.x, dz = ride.z - was.z, d = Math.hypot(dx, dz);
        if (d > 1e-4) { course.x += (dx / d - course.x) * .1; course.z += (dz / d - course.z) * .1; }
      }
      was = { x: ride.x, z: ride.z };
      if (rest > 0) { rest -= dt; time = 0; return; }
      if (!pod.length) build();
      group.visible = true;
      time += dt;
      // Away from the islands: they lie around the middle.
      const far = Math.hypot(ride.x, ride.z) || 1, ox = ride.x / far, oz = ride.z / far;
      for (const fish of pod) {
        const t = time - fish.late, turn = t / BEAT, k = turn - Math.floor(turn);
        if (guest) fish.leap = Math.floor(turn);
        const on = t > 0 && turn < HOPS && turn < fish.leap + 1;
        const { mesh, ahead, out } = fish;
        mesh.visible = on;
        if (!on) continue;
        const high = Math.sin(k * Math.PI * 2 - .5), wet = high < .12;
        mesh.position.set(ride.x + course.x * (ahead + time * .25) + ox * out, sea - .7 + high * 1.75, ride.z + course.z * (ahead + time * .25) + oz * out);
        mesh.rotation.set(0, Math.atan2(-course.z, course.x), Math.cos(k * Math.PI * 2 - .5) * 1.05);
        if (wet !== fish.wet) {
          ring.add(mesh.position.x, mesh.position.z, 1.5, 1);
          if (wet && fish === pod[0]) audio.sfx('splash', { gain: .16 });
        }
        fish.wet = wet;
      }
      if (time > HOPS * BEAT + 1 || (!guest && !pod.some(({ mesh }) => mesh.visible))) { rest = PAUSE; group.visible = false; }
    },
  };
}
