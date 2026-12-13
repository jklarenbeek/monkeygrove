import { shadeHex } from '../voxelsvg.js';
import { colours } from './plan.js';

// One oblique camera for the island, the shelf and the editor. Each plot
// occupies 60 units, with the front edge toward the bottom of the screen.
export const point = (x, z, y = 0) => [+(x - z / 5).toFixed(2), +((z * 13 + x * 2) / 15 - y * .82).toFixed(2)];
export const group = (x, y, body, cls = '') => `<g transform="translate(${x} ${y})"><g class="${cls}">${body}</g></g>`;
export const path = (d, c) => `<path fill="${c}" d="${d}"/>`;
export const top = (x, z, h, w, d, c) =>
  path(`M${point(x, z, h)}L${point(x + w, z, h)} ${point(x + w, z + d, h)} ${point(x, z + d, h)}Z`, c);

export function block(x, z, y, w, d, h, c) {
  const high = y + h, near = z + d, right = x + w;
  return path(`M${point(right, z, y)}L${point(right, near, y)} ${point(right, near, high)} ${point(right, z, high)}Z`, shadeHex(c, .67))
    + path(`M${point(x, near, y)}L${point(right, near, y)} ${point(right, near, high)} ${point(x, near, high)}Z`, shadeHex(c, .89))
    + top(x, z, high, w, d, c);
}

const cream = '#fff4cf', blue = '#285774', gold = '#ffcc3e', timber = '#a85b36';
const glass = '#a9eff6', milk = '#fffced';
// The same shapes draw the paper editor and real blocks on the island.
const paper = { b: block, top };
const shade = (x, z, w, d) => top(x, z, 0, w, d, '#23744b55');


function tree(b, x, z, h, c, snowy = false) {
  let art = shade(x - 10, z - 7, 23, 18) + b(x - 2, z - 2, 0, 5, 5, h, timber);
  for (let i = 0; i < 3; i++) {
    const r = 11 - i * 2;
    art += b(x - r, z - r, h + i * 7, 2 * r, 2 * r, 9, snowy && i === 2 ? milk : shadeHex(c, .89 + i * .1));
  }
  return art;
}

function house(id, c, style, live, { b }) {
  const shop = id === 'shop', flat = id === 'flat', hut = id === 'tree';
  const base = hut ? 13 : 1, high = flat ? 45 : shop ? 20 : 19;
  const wall = [cream, '#ffdb91', '#b3f6eb'][style];
  let out = shade(8, 15, 50, 39);
  if (hut) out += tree(b, 16, 16, 16, '#69c347') + tree(b, 43, 18, 19, '#49b568') +
    b(21, 21, 0, 16, 18, base, timber) + b(5, 11, base - 4, 50, 37, 5, timber);
  out += b(9, 12, base, 40, 32, high, wall);
  for (let i = 0; i < (flat ? 3 : 1); i++) {
    const y = base + 5 + i * 13;
    for (const x of i ? [13, 25, 37] : [13, 37]) {
      out += b(x - 1, 44, y - 1, 10, 1, 11, blue) + b(x, 45, y, 8, 1, 9, live ? '#ffe472' : glass);
      out += b(x, 46, y + 5, 4, 2, 4, milk);
    }
    out += b(49, 18, y, 1, 11, 9, blue) + b(50, 19, y + 1, 1, 9, 7, glass);
  }
  out += b(24, 44, base, 10, 3, 14, c) + b(31, 47, base + 6, 2, 2, 2, gold);
  const y = high + base;
  if (shop || flat) {
    out += b(6, 10, y, 46, 37, 5, c) + b(10, 13, y + 5, 38, 29, 2, milk);
    if (shop) {
      for (let i = 0; i < 7; i++) out += b(8 + 6 * i, 41, y - 5, 6, 10, 5, i % 2 ? milk : c);
      out += b(25, 25, y + 6, 8, 8, 12, gold) + b(20, 20, y + 14, 18, 18, 11, c)
        + b(23, 23, y + 25, 12, 12, 7, milk) + b(28, 27, y + 32, 5, 5, 4, '#fa482c');
    } else out += b(14, 15, y + 7, 17, 15, 6, c) + b(39, 24, y + 5, 6, 6, 12, blue);
  } else {
    out += b(37, 17, y, 8, 8, 23, '#b35740') + b(36, 16, y + 23, 10, 10, 3, cream);
    for (let i = 0; i < 5; i++) {
      const dx = (style === 1 ? 2 : 5) * i, dz = (style === 2 ? 3 : 0) * i;
      out += b(4 + dx, 9 + dz, y + i * 4, 50 - 2 * dx, 39 - 2 * dz, 5, shadeHex(c, .93 + i * .035));
    }
  }
  if (hut) {
    for (const x of [23, 34]) out += b(x, 49, 0, 2, 3, 17, timber);
    for (const n of [3, 8, 13]) out += b(23, 51, n, 13, 2, 2, gold);
  } else {
    out += b(22, 47, 0, 15, 6, 2, '#fff0bd');
    for (const x of [9, 42]) out += b(x, 47, 0, 9, 6, 6, '#55b748') + b(x + 2, 48, 6, 4, 4, 3, '#fc6642');
  }
  return out;
}

function power(c, style, live, { b, top }) {
  if (style === 1) {
    let panels = '';
    for (const x of [6, 32]) for (const z of [6, 32]) {
      panels += b(x + 8, z + 6, 0, 5, 5, 10, c) + b(x, z, 10, 21, 20, 3, milk);
      for (const i of [1, 11]) for (const j of [1, 11]) panels += top(x + i, z + j, 13, 9, 8, '#2871a9');
    }
    return panels;
  }
  let out = shade(12, 23, 35, 18) + b(20, 19, 0, 19, 19, 6, c);
  out += b(25, 24, 6, 9, 9, 33, milk) + b(20, 16, 35, 19, 21, 12, c);
  let blades = '';
  for (let i = 0; i < (style === 2 ? 4 : 3); i++) blades +=
    `<g transform="rotate(${(style === 2 ? 90 : 120) * i + 19})"><path fill="#165472" d="M-3 0v-24h8V0Z"/>
    <path fill="#fffdf3" d="M-3 0v-25h7V0Z"/><path fill="${c}" d="M-3 -23h7v5h-7Z"/></g>`;
  return out + group(22, 2, blades, live ? 'bt-spin' : '') + group(22, 2, path('M-4 -4h9v9h-9Z', gold));
}

function factory(c, live, { b }) {
  let out = shade(7, 10, 51, 41);
  for (const x of [12, 38]) {
    out += b(x, 10, 0, 10, 10, 39, c);
    for (const h of [32, 40]) out += b(x - 1, 9, h, 12, 12, 4, cream);
    if (live) out += group(...point(x + 5, 15, 49), path('M-6 0v-7h4v-3h8v8h-4v2Z', milk), 'bt-steam');
  }
  out += b(6, 21, 0, 46, 26, 22, c);
  for (let i = 0; i < 3; i++) {
    const x = 7 + 15 * i;
    out += b(x, 20, 22, 15, 28, 4, cream) + b(x, 20, 26, 8, 28, 4, gold);
    out += b(x + 1, 47, 9, 10, 1, 8, blue) + b(x + 2, 48, 10, 8, 1, 6, glass);
  }
  return out + b(19, 48, 0, 21, 5, 7, timber) + b(21, 49, 7, 6, 5, 5, gold);
}

function bath(id, c, style, live, { b, top }) {
  const shower = id === 'shower', jet = id === 'fountain', spa = id === 'spa';
  const r = spa ? 18 : shower ? 15 : 23;
  let out = shade(6, 9, 50, 48) + b(30 - r, 30 - r, 0, r * 2, r * 2, spa ? 11 : 4, spa ? timber : c);
  if (spa) out += b(11, 11, 5, 38, 38, 4, c);
  const y = spa ? 11 : 4;
  out += b(28 - r, 28 - r, y, r * 2 + 4, r * 2 + 4, 3, milk);
  out += top(32 - r, 32 - r, y + 3, 2 * r - 4, 2 * r - 4, live ? '#39dcf1' : '#62b2cd');
  if (shower) {
    out += b(12, 12, 0, 5, 34, 36, c) + b(15, 16, 32, 17, 5, 4, gold) + b(25, 14, 29, 11, 12, 4, blue);
  } else if (jet) out += b(25, 25, 7, 10, 10, 16, c) + b(20, 20, 22, 20, 20, 5, cream) + b(27, 27, 27, 6, 6, 9, '#84e7ef');
  else out += b(12, 10, y + 3, 12, 8, 5, c) + b(37, 10, y + 3, 10, 8, 5, c);
  if (!shower && !jet && style > 0) {
    for (const x of style === 1 ? [11] : [11, 45]) {
      out += b(x, 14, y, 3, 3, 27, gold) + b(x - 9, 6, y + 24, 21, 19, 4, c) + b(x - 5, 9, y + 28, 13, 13, 4, milk);
    }
  }
  if (live || jet) {
    let drops = '';
    for (let i = 0; i < 6; i++) drops += b((shower ? 24 : 17) + i * (shower ? 2 : 5),
      (shower ? 21 : 30) + i % 2 * 6, (jet || shower ? 18 : y + 4) + i % 3 * 2, 3, 3, shower ? 9 : 3, '#edffff');
    out += group(0, 0, drops, jet || shower ? 'bt-drop' : 'bt-steam');
    if (!jet && !shower) out += duck(26 + style * 3, 24, y + 4, b);
  }
  return out;
}

export function duck(x, z, y, b = block) {
  return b(x, z, y, 10, 9, 6, gold) + b(x + 3, z + 4, y + 6, 8, 8, 7, gold)
    + b(x + 6, z + 12, y + 7, 7, 3, 2, '#f9792c') + b(x + 8, z + 12, y + 10, 2, 1, 2, blue);
}

function park(id, c, style, { b, top }) {
  if (id === 'wood') return tree(b, 28, 14, 17, c, style === 2) + tree(b, 15, 35, 9, '#4eae51', style === 2)
    + tree(b, 43, 39, 12, style === 1 ? '#ffa533' : '#9ad94c', style === 2);
  if (id === 'garden') {
    let out = '';
    for (const z of [9, 25, 41]) {
      out += b(9, z, 0, 43, 12, 4, timber) + top(11, z + 2, 4, 39, 8, '#613d30');
      for (const x of [13, 24, 36, 44]) {
        out += b(x, z + 4, 4, 3, 3, 5 + style * 2, '#479946')
          + b(x - 2, z + 2, 9 + style * 2, 7, 7, 5, z === 25 ? gold : c);
      }
    }
    return out;
  }
  let out = id === 'park' ? tree(b, 17, 20, 13, '#40b46c') + tree(b, 39, 15, 10, '#7acc4a') :
    b(6, 10, 0, 48, 42, 4, timber);
  if (id === 'porch') {
    for (const x of [9, 47]) for (const z of [11, 44]) out += b(x, z, 4, 4, 4, 22, '#ffda94');
    for (let i = 0; i < 7; i++) out += b(5 + i * 7, 9, 26, 7, 43, 4, i % 2 ? cream : c);
  }
  return out + b(16, 32, 4, 28, 5, 11, c) + b(16, 35, 7, 28, 9, 3, '#fdb361')
    + b(17, 40, 0, 3, 3, 7, timber) + b(40, 40, 0, 3, 3, 7, timber);
}

function wheel(c, live, { b }) {
  let rim = '<circle r="22" stroke="#fff9cd" stroke-width="4" fill="none"/>';
  for (let i = 0; i < 8; i++) rim += `<g transform="rotate(${i * 45})"><path d="M-1 0v-22h2V0Z" fill="#ffefac"/>`
    + path('M-5 -27h10v10h-10Z', i % 2 ? c : '#f3583a') + '</g>';
  return b(11, 24, 0, 38, 12, 5, '#3084bd') + b(26, 26, 5, 7, 7, 30, milk)
    + group(24, 2, rim, live ? 'bt-spin' : '') + group(24, 2, path('M-5 -5h10v10h-10Z', blue));
}

export const asphalt = ['#546978', '#b5683b', '#22958e'];

export function model({ id, paint, style }, live = true, art = paper) {
  const c = colours[paint];
  if (id === 'road') return art.top(4, 12, 0, 52, 36, cream) + art.top(4, 15, 1, 52, 30, asphalt[style]) +
    art.top(7, 28, 2, 17, 4, gold) + art.top(34, 28, 2, 18, 4, gold);
  if (id === 'wind') return power(c, style, live, art);
  if (id === 'factory') return factory(c, live, art);
  if (id === 'wheel') return wheel(c, live, art);
  if (['park', 'porch', 'garden', 'wood'].includes(id)) return park(id, c, style, art);
  if (['home', 'shop', 'flat', 'tree'].includes(id)) return house(id, c, style, live, art);
  return bath(id, c, style, live, art);
}

export const thumbnail = tile =>
  `<svg aria-hidden="true" viewBox="-12 -32 72 92">${model(tile)}</svg>`;
