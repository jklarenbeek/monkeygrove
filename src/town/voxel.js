import { shadeHex } from '../voxelsvg.js';
import { seasonNow, wear } from './wear.js';

// One oblique camera for the island, the shelf and the editor. Each plot
// occupies 60 units, with the front edge toward the bottom of the screen.
export const point = (x, z, y = 0) => [+(x - z / 5).toFixed(2), +((z * 13 + x * 2) / 15 - y * .82).toFixed(2)];
export const path = (d, c) => `<path fill="${c}" d="${d}"/>`;
export const top = (x, z, h, w, d, c) =>
  path(`M${point(x, z, h)}L${point(x + w, z, h)} ${point(x + w, z + d, h)} ${point(x, z + d, h)}Z`, c);

// `kind` is for what wears the season (wear.js): most blocks have none.
export function block(x, z, y, w, d, h, c, kind) {
  let cap = c;
  if (kind) [c, cap] = wear(kind, c, seasonNow(), x + z + y);
  const high = y + h, near = z + d, right = x + w;
  return path(`M${point(right, z, y)}L${point(right, near, y)} ${point(right, near, high)} ${point(right, z, high)}Z`, shadeHex(c, .67))
    + path(`M${point(x, near, y)}L${point(right, near, y)} ${point(right, near, high)} ${point(x, near, high)}Z`, shadeHex(c, .89))
    + top(x, z, high, w, d, cap);
}
