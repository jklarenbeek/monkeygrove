// In winter a few floes of ice lie in the sea between the islands, with penguins on them. A tap, and
// one slides into the water and hops back on. On Medium and High. Nothing is counted, paid or saved.
import { Group } from 'three';
import { buildVoxelMesh, shape } from './voxel.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';

const MANY = 6, APART = 13, ROOM = 2.1;
const DIVE = .55, UNDER = 1.1, HOP = .6; // seconds
const dice = (x, z) => { const v = Math.sin(x * 53.7 + z * 197.3) * 9317.77; return v - Math.floor(v); };

const ICE = shape(17, 4, 15, { W: '#ffffff', w: '#e3f2fb', B: '#a9d8ee', b: '#7fc0e0' }, (x, y, z) => {
  const a = Math.atan2(z - 7, x - 8), edge = 6.4 + Math.sin(a * 3 + 1) * .9 + Math.sin(a * 5) * .6 - (y < 2 ? .8 : 0);
  if (Math.hypot(x - 8, (z - 7) * 1.12) > edge) return null;
  if (y === 3) return x > 10 && z < 6 ? 'W' : null; // a small drift of snow
  return y === 2 ? (x * 5 + z * 3) % 7 ? 'W' : 'w' : y ? 'B' : 'b';
});
// It looks towards +z.
export const PENGUIN = shape(9, 12, 8, { K: '#2b3650', k: '#3d4b6b', W: '#ffffff', O: '#f59a2f', E: '#141a26', P: '#ffc2cf' }, (x, y, z) => {
  const side = Math.abs(x - 4);
  if (y === 0) return side > 0 && side < 3 && z > 3 && z < 7 ? 'O' : null;
  const wide = [0, 2.6, 3.1, 3.3, 3.2, 3, 2.6, 2.8, 3, 2.9, 2.3, 1.2][y], deep = wide * .85;
  if (side > 3 && side < 5 && y > 2 && y < 7) return z === 3 || (z === 4 && y < 6) ? 'k' : null; // wings
  if ((side / wide) ** 2 + ((z - 3.2) / deep) ** 2 > 1.05) return null;
  const front = z > 3.2 + deep * .45;
  if (y === 8 && side === 0 && front) return 'O';
  if (y === 9 && side === 2 && front) return 'E';
  if (y === 8 && side === 2 && front) return 'P';
  return front && side < 3 && y < 10 && (y < 6 || side > 0) ? 'W' : 'K';
});

// Quiet water close enough to land to be seen, always the same places.
export function floeSpots(place, busy = () => false) {
  const { size: { w, d } } = place, lots = [], chosen = [];
  const land = (x, z) => place.cellAt(Math.floor(x), Math.floor(z));
  const near = (x, z, r) => { for (let i = 0; i < 12; i++) if (land(x + Math.cos(i * Math.PI / 6) * r, z + Math.sin(i * Math.PI / 6) * r)) return true; return false; };
  for (let z = 2; z < d - 2; z++) for (let x = 2; x < w - 2; x++) if (!land(x, z)) lots.push({ x: x + .5, z: z + .5, score: dice(x, z) });
  // Draw lots first: only the places at the top of the list are worth a closer look.
  lots.sort((a, b) => b.score - a.score);
  for (const { x, z } of lots) {
    if (chosen.length === MANY) break;
    const at = { x: x - w / 2, z: z - d / 2 };
    if (chosen.some(c => Math.hypot(c.x - at.x, c.z - at.z) < APART) || near(x, z, 1) || near(x, z, ROOM) || !near(x, z, 5) || busy(at.x, at.z)) continue;
    chosen.push(at);
  }
  return chosen;
}

export function floes(place, ring, sea, busy) {
  let all = null;
  const build = () => floeSpots(place, busy).map(({ x, z }, n) => {
    const group = new Group(), ice = buildVoxelMesh(ICE, { cacheKey: 'charm:floe', castShadow: false });
    ice.scale.setScalar(.17);
    group.position.set(x, sea - .3, z);
    group.rotation.y = dice(z, x) * Math.PI * 2;
    group.userData.alive = true;
    group.add(ice);
    const birds = (n % 2 ? [[.1, .1]] : [[-.45, .15], [.3, .45]]).map(([a, b], i) => {
      const mesh = buildVoxelMesh(PENGUIN, { cacheKey: 'charm:penguin', castShadow: false });
      const high = i ? .052 : .064;
      mesh.scale.setScalar(high);
      mesh.position.set(a, .51, b);
      mesh.rotation.order = 'YXZ';
      // Everybody looks more or less at the child on this side of the screen.
      const face = Math.PI / 4 - group.rotation.y + (i - .3) * .5;
      mesh.rotation.y = face;
      group.add(mesh);
      return { mesh, face, home: mesh.position.clone(), t: -1, late: dice(n, i) * 9 };
    });
    place.group.add(group);
    return { x, z, group, birds };
  });
  const land = (bird) => { bird.mesh.position.copy(bird.home); bird.mesh.rotation.set(0, bird.face, 0); bird.mesh.visible = true; };

  function swim(floe, bird, dt) {
    const was = bird.t, { mesh, home, face } = bird, out = 1.5;
    bird.t += dt;
    const t = bird.t, way = k => mesh.position.set(home.x + Math.sin(face) * out * k, home.y, home.z + Math.cos(face) * out * k);
    const edge = () => { floe.group.updateMatrixWorld(); const p = floe.group.localToWorld(way(1).clone()); ring.add(p.x, p.z, 1.6, 1.1); };
    if (t < DIVE) {
      const k = t / DIVE;
      way(k);
      mesh.position.y = home.y + Math.sin(k * Math.PI) * .5 - k * k * .75;
      mesh.rotation.x = k * 2; // head first
      return;
    }
    if (was < DIVE) { edge(); audio.sfx('splash', { gain: .3, pitch: 1.4 }); }
    mesh.visible = t > DIVE + UNDER;
    if (t < DIVE + UNDER) return;
    if (was < DIVE + UNDER) { edge(); audio.sfx('swoosh', { gain: .5 }); }
    const k = Math.min(1, (t - DIVE - UNDER) / HOP);
    way(1 - k);
    mesh.position.y = home.y + Math.sin(k * Math.PI) * .7 - (1 - k) ** 2 * .75;
    mesh.rotation.x = -(1 - k) * .7;
    if (k < 1) return;
    bird.t = -1;
    land(bird);
    [91, 95].forEach((n, i) => audio.note(n, i * .1));
  }

  return {
    get all() { return all; },
    // True when the tap was meant for a floe.
    greet(x, z) {
      const floe = place.season === 'winter' && all?.find(f => Math.hypot(f.x - x, f.z - z) < 1.5);
      if (!floe) return false;
      const dry = floe.birds.filter(b => b.t < 0);
      if (reducedMotion()) [91, 95].forEach((n, i) => audio.note(n, i * .1));
      else if (dry.length) dry[Math.floor(Math.random() * dry.length)].t = 0;
      return true;
    },
    update(dt, near, time) {
      const winter = place.season === 'winter', calm = reducedMotion();
      if (winter) all ??= build();
      for (const floe of all || []) {
        floe.group.visible = winter;
        if (!winter || !near || Math.hypot(near.x - floe.x, near.z - floe.z) > 22) continue; // out of sight
        const k = calm ? 0 : time + floe.x;
        floe.group.position.y = sea - .3 + Math.sin(k * 1.1) * .03;
        floe.group.rotation.x = Math.sin(k * .8) * .02;
        floe.group.rotation.z = Math.cos(k * .7) * .02;
        for (const bird of floe.birds) {
          if (bird.t >= 0) { if (calm) { bird.t = -1; land(bird); } else swim(floe, bird, dt); continue; }
          if (calm) continue;
          // Waddle on the spot now and then, and look around.
          const beat = (time + bird.late) % 9, busy = beat < 1.6;
          bird.mesh.rotation.z = busy ? Math.sin(beat * 14) * .13 : 0;
          bird.mesh.rotation.y = bird.face + (busy ? 0 : Math.sin((time + bird.late) * .7) * .45);
          bird.mesh.position.y = bird.home.y + (busy ? Math.abs(Math.sin(beat * 14)) * .05 : 0);
        }
      }
    },
  };
}
