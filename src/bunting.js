// Ropes with little flags and lamps around the square of the great palm, and up into its crown. The
// flags wear the colours of the season, the lamps glow after dark. Each tile below them plays a
// note, so whoever hops around makes a tune, and flags and lamps dance along. On Medium and High.
// Two draws, and the wind is worked out by the graphics card.
import * as THREE from 'three';
import { tagBloom } from './glow.js';
import { reducedMotion } from './a11y.js';
import { GFX } from './gfx.js';
import { audio } from './audio.js';

const KNOT = 1.78, TOP = 1.5, SAG = .3;
const FLAGS = {
  spring: [0xff9ec4, 0xfff6e0, 0x9fe0b0, 0xffe07a],
  summer: [0xff5a4f, 0xffd23f, 0x3fa9f5, 0xffffff],
  autumn: [0xe8772e, 0xfff0d0, 0xb5402c, 0xf2b632],
  winter: [0xe5484d, 0xffffff, 0x2f9e63, 0xffd75a],
};
const LOOK = new THREE.Vector3(.7, 0, -.7);
const LAMPS = [0xffdc5e, 0xff7a55, 0x7fe0ff, 0xff9ad6];

const FIVE = [0, 2, 4, 7, 9]; // these notes sound well in any order

// The note of a tile, counted from the palm: up to the right, and up towards the back.
export function noteAt(x, z) {
  const n = x + 4 - z * 2;
  return 67 + 12 * Math.floor(n / 5) + FIVE[((n % 5) + 5) % 5];
}

// The corners of the square: the largest one with four level corners, as high as the foot of the palm.
export function corners(place, tree) {
  const foot = place.cellAt(tree.x, tree.z)?.h || 0, turns = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const size = [[2, 2], [2, 1], [1, 2]].find(([w, d]) => turns.every(([a, b]) => {
    const c = place.cellAt(tree.x + a * w, tree.z + b * d);
    return c?.walk && (c.h || 0) === foot;
  }));
  return size ? turns.map(([a, b]) => ({ x: a * (size[0] + .42), z: b * (size[1] + .42) })) : [];
}

export function bunting(place) {
  const tree = place.markers?.T?.[0], poles = tree && place.tree ? corners(place, tree) : [];
  if (!poles.length) return null;
  const at = [], colour = [], hang = [], painted = [], lamps = [], c = new THREE.Color();
  // One corner of a triangle. `h` is how far the wind moves it.
  const corner = (x, y, z, h) => { at.push(x, y, z); hang.push(h); colour.push(c.r, c.g, c.b); };
  const sheet = (p, q, r, s) => { for (const v of [p, q, r, p, r, s]) corner(...v); };
  const block = (x, y, z, w, h) => {
    const l = x - w, r = x + w, n = z - w, f = z + w, u = y + h, full = c.clone();
    sheet([l, u, n, 0], [l, u, f, 0], [r, u, f, 0], [r, u, n, 0]);
    c.multiplyScalar(.86); sheet([l, y, f, 0], [r, y, f, 0], [r, u, f, 0], [l, u, f, 0]);
    c.multiplyScalar(.84); sheet([r, y, f, 0], [r, y, n, 0], [r, u, n, 0], [r, u, f, 0]);
    c.copy(full);
  };
  for (const { x, z } of poles) {
    for (let i = 0; i < 5; i++) { c.set(i % 2 ? 0xffffff : 0xe5575c); block(x, i * TOP / 5, z, .055, TOP / 5); }
    c.set(0xffd23f); block(x, TOP, z, .085, .15);
  }
  const from = (x, y, z) => new THREE.Vector3(x, y, z), way = new THREE.Vector3(), tops = poles.map(({ x, z }) => from(x, TOP, z));
  // Along each rope a flag, a lamp, a flag, and so on.
  const rope = (a, b) => {
    const steps = Math.round(a.distanceTo(b) / .21) | 1; // odd: a flag at both ends
    way.subVectors(b, a).setY(0).normalize().multiplyScalar(.015);
    const { x: dz, z: dx } = way, on = k => { const h = 4 * k * (1 - k); return [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - SAG * h, a.z + (b.z - a.z) * k, h]; };
    for (let i = 0; i < steps; i++) {
      const p = on(i / steps), q = on((i + 1) / steps), [x, y, z, h] = on((i + .5) / steps);
      c.set(0xf3e3c0);
      sheet(p, q, [q[0], q[1] + .03, q[2], q[3]], [p[0], p[1] + .03, p[2], p[3]]);
      sheet([p[0] - dx, p[1], p[2] + dz, p[3]], [q[0] - dx, q[1], q[2] + dz, q[3]], [q[0] + dx, q[1], q[2] - dz, q[3]], [p[0] + dx, p[1], p[2] - dz, p[3]]);
      if (i % 2) { lamps.push([x, y - .05, z, h]); continue; }
      painted.push([colour.length, painted.length]);
      // Flags turn a little to the child on this side of the screen.
      way.set(b.x - a.x, 0, b.z - a.z).normalize();
      if (way.x < way.z) way.negate();
      way.add(LOOK).normalize().multiplyScalar(.105);
      corner(x - way.x, y, z - way.z, h); corner(x + way.x, y, z + way.z, h); corner(x, y - .29, z, h + 1.4);
    }
  };
  tops.forEach((top, i) => { rope(from(top.x * .08, KNOT, top.z * .08), top); rope(top, tops[(i + 1) % 4]); });
  const geo = new THREE.BufferGeometry(), ink = new THREE.Float32BufferAttribute(colour, 3);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  // Cloth lets the light through, so both sides are as bright as the ground.
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  geo.setAttribute('color', ink);
  geo.setAttribute('hang', new THREE.Float32BufferAttribute(hang, 1));
  const wind = { value: 0 }, force = { value: 0 };
  const blow = (mat) => {
    mat._owned = true;
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { wind, force });
      shader.vertexShader = 'attribute float hang; uniform float wind, force;\n' + shader.vertexShader.replace('#include <project_vertex>',
        `float gust = hang * force * (sin(wind * 1.7 + position.x * 1.3) + .5 * sin(wind * 2.9 + position.z * 2.1));
        transformed.xz += vec2(.045, -.045) * gust; transformed.y += .012 * gust;
        #include <project_vertex>`);
    };
    return mat;
  };
  const cloth = new THREE.Mesh(geo, blow(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  cloth.castShadow = true;

  const bulb = new THREE.OctahedronGeometry(.065), spots = [], tint = [], swing = [], round = bulb.attributes.position;
  lamps.forEach(([x, y, z, h], n) => {
    c.set(LAMPS[n % LAMPS.length]);
    for (let i = 0; i < round.count; i++) { spots.push(x + round.getX(i), y + round.getY(i), z + round.getZ(i)); tint.push(c.r, c.g, c.b); swing.push(h); }
  });
  bulb.dispose();
  const glass = new THREE.BufferGeometry();
  glass.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  glass.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
  glass.setAttribute('hang', new THREE.Float32BufferAttribute(swing, 1));
  const shine = blow(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));

  const group = new THREE.Group();
  group.position.copy(place.tree.position);
  const lights = new THREE.Mesh(glass, shine);
  tagBloom(lights);
  cloth.lights = tops; // for the pools of light on the ground (lamps.js)
  group.add(cloth, lights);
  group.userData.alive = true;
  place.group.add(group);
  const wide = poles[2].x - .42, deep = poles[2].z - .42;
  let worn = null, glee = 0;
  return {
    group, poles,
    // Somebody lands on (x, z).
    step(x, z) {
      const a = x - tree.x, b = z - tree.z;
      if (Math.abs(a) > wide || Math.abs(b) > deep) return;
      audio.note(noteAt(a, b));
      glee = 1;
    },
    update(dt, time, lamp) {
      glee = Math.max(0, glee - dt * 1.3);
      force.value = reducedMotion() || GFX.ambientScale <= .5 ? 0 : 1 + 2.2 * glee * glee;
      wind.value = time;
      shine.color.setScalar(.66 + .6 * lamp + .5 * glee);
      if (worn === place.season) return;
      worn = place.season;
      const set = FLAGS[worn] || FLAGS.summer;
      for (const [from, n] of painted) { c.set(set[n % set.length]); for (let i = 0; i < 9; i += 3) c.toArray(ink.array, from + i); }
      ink.needsUpdate = true;
    },
  };
}
