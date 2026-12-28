// The Banyan Gem Tree. Its ten gems are the steps in which the table grows: the gem of 7 holds what
// 7 adds, from 1 × 7 to 7 × 7 and back to 7 × 1. It begins small with the first of those, and is
// whole with the last. So 6 × 7 has the colour of 7 × 6, on the island and on the page of the tree.
import * as THREE from 'three';
import { shape } from './voxel.js';

export const GEMS = ['#ffa8a0', '#ffc27a', '#ffe26a', '#c3ea72', '#86e3a2', '#84e2dc', '#94ccff', '#b9baff', '#dcb0ff', '#ffb0dc'];

// Which gem a fact belongs to, and how far each of the ten has grown (0 … 1).
export const gemOf = (a, b) => Math.max(a, b);
export function grown(lit) {
  const n = Array(11).fill(0);
  for (const key of lit) { const [a, b] = key.split('x').map(Number); if (a <= 10 && b <= 10) n[gemOf(a, b)]++; }
  return n.slice(1).map((count, i) => Math.min(1, count / (2 * i + 1)));
}

// The tree of the island, in blocks: a thick stem with roots that hang down beside it, and a wide
// crown. The crown begins above the heads of who walks below.
const N = 14, TALL = 15, REACH = [5.3, 6.6, 7, 6.8, 5.6, 4.1, 2.3];
const ROOTS = new Set(['4,9', '5,4', '9,4', '9,8', '5,9']);
const speck = (x, y, z) => { const v = Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * 43758.5; return v - Math.floor(v); };
export const BANYAN = shape(N, TALL, N, { T: '#9a6b47', t: '#7d5338', L: '#4fa65c', l: '#7cc974', D: '#3c8c50' }, (x, y, z) => {
  const dx = Math.abs(x - 6.5), dz = Math.abs(z - 6.5), far = Math.hypot(dx, dz);
  if (y >= 8) return far + speck(x, y, z) * .9 < REACH[y - 8] && (y > 11 && speck(z, x, y) > .55 || y > 13 ? 'l' : y < 10 ? 'D' : 'L');
  if (dx + dz < 3 || y < 1 && dx + dz < 4 || y > 6 && dx + dz < 4) return (x + z + (y >> 1)) % 3 ? 'T' : 't';
  if (ROOTS.has(x + ',' + z)) return 't';
});

// Where the gems hang, in blocks from the stem, on the two sides that are seen. The title flies
// around the tree: there each has a twin at the back.
const SPOTS = [[-5, 10.2, 4.6], [-2.4, 11.8, 5.4], [-.6, 9.4, 7], [2, 11.4, 6], [1, 13.4, 3.4], [4.6, 9.8, 5.2], [5.4, 11.9, 2.4], [7, 9.6, -.4], [3.4, 13.5, .6], [5.2, 10.6, -4.6]];
const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export function gems(sizes, around = false) {
  const position = [], normal = [], color = [], c = new THREE.Color(), n = new THREE.Vector3();
  const facet = (at, p, q, r) => {
    n.crossVectors(q.clone().sub(p), r.clone().sub(p)).normalize();
    const shade = .72 + .24 * n.y + .2 * n.x + .02 * n.z;
    for (const v of [p, q, r]) { position.push(at.x + v.x, at.y + v.y, at.z + v.z); normal.push(n.x, n.y, n.z); color.push(c.r * shade, c.g * shade, c.b * shade); }
  };
  sizes.forEach((size, i) => {
    if (!size) return;
    const r = size === 1 ? 1.35 : .8 + size * .35, rim = SIDES.map(([x, z]) => new THREE.Vector3(x * r * .8, r * .35, z * r * .8));
    c.set(GEMS[i]);
    for (const side of around ? [1, -1] : [1]) {
      const at = new THREE.Vector3(SPOTS[i][0] * side, SPOTS[i][1], SPOTS[i][2] * side);
      rim.forEach((p, k) => {
        const q = rim[(k + 1) % 4];
        facet(at, new THREE.Vector3(0, r, 0), q, p);
        facet(at, new THREE.Vector3(0, -r * 1.1, 0), p, q);
      });
    }
  });
  const geo = new THREE.BufferGeometry();
  for (const [name, data] of Object.entries({ position, normal, color })) geo.setAttribute(name, new THREE.Float32BufferAttribute(data, 3));
  geo.computeBoundingSphere();
  return geo;
}
