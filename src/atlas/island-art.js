// What you can do on the island, as small scenes for the cards of the map page.
// The figures and the things are the models that stand on the island itself.
import { PROPS } from '../models.js';
import { drawn, stand, tryOn } from '../screens/figures.js';
import { building } from '../screens/build-art.js';
import { eggArt } from '../screens/egg-art.js';

const BOAT = {
  palette: { h: '#c4473f', d: '#a5362f', w: '#fff1da', p: '#8a5230', s: '#fff8e8', r: '#ff8a7a', f: '#ffd166' },
  layers: [
    ['', '..ddddddd', '..ddddddd', '..ddddddd'],
    ['..hhhhhhh', '.hhhhhhhhh', '.hhhhhhhhh', '.hhhhhhhhh', '..hhhhhhh'],
    ['.wwwwwwwww', 'w.........w', 'w....p....w', 'w.........w', '.wwwwwwwww'],
    ['', '', '.....p'],
    ...[6, 5, 5, 4, 3, 2, 1].map((n, y) => ['', '', '.....p' + (y % 3 === 1 ? 'r' : 's').repeat(n)]),
    ['', '', '..fffp'],
  ],
};
// Feet on `y`, the middle on `x`.
export const put = (art, x, y, size) => art.replace('class="figure"', `x="${x - size / 2}" y="${y - size}" width="${size}" height="${size}"`).replace('xMidYMid', 'xMidYMax');
export const prop = (name, ...at) => put(drawn('prop:' + name, () => PROPS[name]), ...at);
export const ferry = (...at) => put(drawn('ferry', () => BOAT), ...at);
export const who = (id, x, y, size) => stand(id, x - size / 2, y, size);
export const fill = (color, d) => `<path fill="${color}" d="${d}"/>`;
const clouds = fill('#fff', 'M16 16h26v5h-26zM22 11h13v5h-13zM118 23h24v5h-24zM-52 28h28v5h-28zM196 14h26v5h-26z');
const meadow = fill('#a4e6fa', 'M-300-90h760v190h-760z') + clouds + fill('#8ad07c', 'M-300 62h760v12h-760z') + fill('#74bf66', 'M-300 72h760v28h-760z') + fill('#86cd78', 'M4 80h16v3h-16zM62 92h20v3h-20zM136 84h18v3h-18z');
export const light = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd166" opacity=".16"/><circle cx="${x}" cy="${y}" r="${r * .6}" fill="#ffe08a" opacity=".26"/>`;

// A paper lantern on its cord, built of blocks: `x` is the middle, `y` the cord.
export const paper = (x, y, k, color, dark) => {
  const box = (c, w, top, h) => fill(c, `M${(x - w * k / 2).toFixed(1)} ${(y + top * k).toFixed(1)}h${w * k}v${h * k}h-${w * k}z`);
  return box('#2a2b55', 1, 0, 6) + box('#ffe9a3', 9, 6, 3) + box(color, 17, 9, 4) + box(color, 23, 13, 14) + box(color, 17, 27, 4)
    + box('#fff3c4', 9, 15, 10) + [-8, 6].map(at => fill(dark, `M${(x + at * k).toFixed(1)} ${(y + 13 * k).toFixed(1)}h${2 * k}v${14 * k}h-${2 * k}z`)).join('') + box('#ffe9a3', 9, 31, 2) + box(dark, 3, 33, 7);
};

export const cord = '<path d="M-300 6Q-150 26 0 8Q80 26 160 8Q310 26 460 6" fill="none" stroke="#2a2b55" stroke-width="1.600"/>';

const scenes = {
  // Dot sails the ferry. The wave in front hides the keel.
  'btn-ferry': () => fill('#a4e6fa', 'M-300-90h760v190h-760z') + clouds + fill('#39b3cc', 'M-300 62h760v38h-760z') + fill('#8fe0e6', 'M-300 62h760v2h-760zM12 70h16v2h-16zM132 74h18v2h-18z')
    + ferry(80, 88, 80) + who('duckling', 60, 70, 27)
    + fill('#4cc3d8', 'M30 84h100v3h12v13h-124v-13h12z') + fill('#c9f3f5', 'M30 84h22v2h-22zM70 84h30v2h-30zM114 84h16v2h-16z'),
  'btn-workshop': () => fill('#3b3f7e', 'M-300-90h760v190h-760z') + fill('#5a5296', 'M-300 34h760v30h-760z') + fill('#8a62a0', 'M-300 50h760v14h-760z') + fill('#ffe9a3', 'M20 14h2v2h-2zM52 24h2v2h-2zM98 10h2v2h-2zM138 20h2v2h-2zM-30 18h2v2h-2zM190 12h2v2h-2z')
    + fill('#3f7a63', 'M-300 62h760v38h-760z') + fill('#356a56', 'M-300 74h760v26h-760z') + light(34, 33, 30) + light(82, 41, 38) + light(130, 33, 30)
    + cord
    + paper(34, 14, 1, '#ff7f6b', '#e05a4d') + paper(82, 17, 1.3, '#ffd166', '#f0a93c') + paper(130, 14, 1, '#7fd4a8', '#4fae86')
    + who('kitten', 52, 95, 34) + who('duckling', 110, 95, 32),
  closet: () => meadow + prop('stall', 52, 90, 82) + put(tryOn(null, 'pirate'), 116, 88, 54),
  worktable: () => meadow + put(building('bridge'), 80, 96, 112) + who('monkey', 28, 74, 34),
  pets: () => meadow + who('turtle', 34, 90, 44) + eggArt(0).replace('<svg', '<svg x="56" y="32" width="46" height="62"') + who('bunny', 126, 90, 50),
  photo: () => meadow + who('bunny', 40, 90, 46) + who('monkey', 78, 92, 50)
    + '<path d="M30 40v-9h9M95 31h9v9M104 84v9h-9M39 93h-9v-9" fill="none" stroke="#fff" stroke-width="3.500"/>'
    + fill('#27455c', 'M112 58h38v28h-38zM122 52h14v7h-14z') + fill('#ffd166', 'M115 61h6v4h-6z') + '<circle cx="131" cy="73" r="9.500" fill="#eaf8ff"/><circle cx="131" cy="73" r="6" fill="#3f8fb5"/><circle cx="129" cy="71" r="2" fill="#fff"/>',
  // Three children, each a little older.
  school: () => meadow + fill('#8a5230', 'M42 10h76v44h-76zM50 54h5v22h-5zM105 54h5v22h-5z') + fill('#2f6d5b', 'M46 14h68v36h-68z')
    + '<text x="80" y="42" text-anchor="middle" font-size="27" font-weight="900" fill="#fff6dc">1 2 3</text>'
    + who('duckling', 40, 92, 30) + who('bunny', 78, 93, 38) + who('monkey', 120, 94, 46),
};
const cache = {};
export const framed = art => `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMax" aria-hidden="true">${art}</svg>`;
export const scenery = id => cache[id] ||= framed(scenes[id]());
