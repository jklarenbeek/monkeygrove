// Two places on the home island where a page opens: the stall of the hat shop and the nest with
// the egg. Each fills its own tile and no more.
import { shape } from './voxel.js';

const PLUM = '#8a5bc4', CREAM = '#fff3d6';
const ring = (x, z, cx, cz, r) => Math.hypot(x - cx, z - cz) < r;

// Twelve blocks wide, open towards the viewer: a counter with a silk hat and a crown, a striped
// roof, and on top of it a straw hat, so that anyone can see from afar what is sold here.
export const HATSTALL = shape(12, 18, 10, {
  W: '#c9985f', w: '#a87a45', P: PLUM, C: CREAM, N: '#2f3560', R: '#e5484d', G: '#ffcf3f', g: '#e0a52c', S: '#f2d58a', s: '#dcb865', L: '#ffdf8a',
}, (x, y, z) => {
  const stripe = (x >> 1) % 2 ? 'C' : 'P', post = (x === 0 || x === 11) && (z === 1 || z === 8);
  if (y > 13) { // the straw hat: a brim, a red ribbon, a round top
    if (y === 14) return ring(x, z, 5.5, 4.5, 4.4) && 'S';
    return ring(x, z, 5.5, 4.5, y === 17 ? 1.6 : 2.6) && (y === 15 ? 'R' : 's');
  }
  if (y > 10) return z >= [6, 3, 0][y - 11] && z < [10, 7, 4][y - 11] && stripe;
  if (y === 10 && z === 9) return stripe === 'P' && 'P'; // the hem
  if (post) return y === 9 ? 'L' : 'w';
  if (x < 1 || x > 10) return;
  if (y < 5) return z > 4 && z < 9 && (y === 4 ? 'W' : z === 8 ? stripe : 'w');
  if (x < 5) { // the silk hat
    if (y === 5) return z > 4 && z < 9 && 'N';
    return y < 9 && x > 1 && x < 4 && z > 5 && z < 8 && (y === 6 ? 'R' : 'N');
  }
  const edge = x === 6 || x === 9 || z === 5 || z === 8; // the crown
  return x > 5 && x < 10 && z > 4 && z < 9 && edge && (y < 7 ? (y === 6 && x + z === 14 ? 'R' : 'G') : y === 7 && (x + z) % 2 && 'g');
});

// Straw, laid around the egg.
export const NEST = shape(13, 4, 13, { S: '#e3bd6a', s: '#c4964a', d: '#a87a3c' }, (x, y, z) => {
  const far = Math.hypot(x - 6, z - 6), loose = (x * 7 + z * 5 + y * 3) % 4;
  if (y === 0) return far < 5.6 && 'd';
  return far < [0, 6.2, 6.5, 6.2][y] && far > 3.9 && (y < 3 || loose > 1) && 'Sssd'[loose];
});
