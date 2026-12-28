// A picture of every story for its card on the shelf: the friend, the things and the hour of the
// day that the scene itself shows (cutscene/). The figures are the models of the island.
import { CHARS } from '../models.js';
import { cord, ferry, fill, framed, light, paper, prop, put, who } from '../atlas/island-art.js';
import { drawn } from './figures.js';

const wide = (y, h) => `M-300 ${y}h760v${h}h-760z`;
const cloud = (color, ...at) => fill(color, at.map(([x, y, w]) => `M${x} ${y}h${w}v5h-${w}zM${x + 6} ${y - 5}h${w * .5}v5h-${w * .5}z`).join(''));
const stars = fill('#ffe9a3', 'M20 14h2v2h-2zM52 24h2v2h-2zM98 10h2v2h-2zM138 20h2v2h-2zM-30 18h2v2h-2zM190 12h2v2h-2zM74 6h2v2h-2zM118 30h2v2h-2z');
const sun = (x, y, color = '#fff3b8') => fill(color, `M${x - 7} ${y - 11}h14v4h4v14h-4v4h-14v-4h-4v-14h4z`);

// The sky at an hour of the day: two bands, and what hangs in it.
const DAY = { morning: ['#bdeaf7', '#e8f6e4'], noon: ['#8fdcf5', '#c0eefa'], golden: ['#ffdf9e', '#ffc58f'], fog: ['#b9c6cf', '#d3dadd'], night: ['#2f3570', '#5a5296'] };
const sky = hour => fill(DAY[hour][0], wide(-90, 190)) + fill(DAY[hour][1], wide(40, 60)) + (hour === 'night' ? stars
  : hour === 'golden' ? sun(128, 30) + cloud('#fff1d8', [16, 22, 28], [-60, 30, 26], [196, 20, 26])
    : cloud(hour === 'fog' ? '#dfe5e8' : '#fff', [18, 20, 26], [112, 28, 26], [-56, 28, 28], [198, 18, 26]) + (hour === 'morning' ? sun(84, 18) : ''));
const ground = (top, rim, spots) => fill(rim, wide(62, 12)) + fill(top, wide(65, 35)) + fill(spots, 'M4 82h16v3h-16zM62 93h20v3h-20zM136 86h18v3h-18z');
const GRASS = ground('#7fc970', '#9adb8a', '#92d583'), DARK = ground('#3a7560', '#4b8a70', '#46826a');
// The beach with the sea behind it.
const shore = (sea, foam, sand, spots) => fill(sea, wide(50, 30)) + fill(foam, 'M-300 68h760v3h-760zM8 57h18v2h-18zM120 55h20v2h-20zM66 61h14v2h-14z') + fill(sand, wide(71, 29)) + fill(spots, 'M10 84h14v3h-14zM70 94h18v3h-18zM138 80h12v3h-12z');
const BEACH = shore('#3cb8d1', '#d9f7f5', '#f1d9a3', '#e4c88c');
const digit = (what, x, y, size, turn, color) => `<text x="${x}" y="${y}" transform="rotate(${turn} ${x} ${y})" text-anchor="middle" font-size="${size}" font-weight="900" fill="${color}" stroke="#fff" stroke-width="3" paint-order="stroke">${what}</text>`;
const coin = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="#e9a62c"/><circle cx="${x}" cy="${y - 1}" r="5" fill="#ffd166"/>` + fill('#e9a62c', `M${x - 1} ${y - 4}h2v6h-2z`);
const note = (x, y, color) => fill(color, `M${x} ${y}h3v13h-3zM${x} ${y}h9v3h-9zM${x - 5} ${y + 10}h8v5h-8z`);
const spark = (x, y, color = '#fff7cf') => fill(color, `M${x - 1.500} ${y - 5}h3v3.500h3.500v3h-3.500v3.500h-3v-3.500h-3.500v-3h3.500z`);
const king = (...at) => put(drawn('crabKing', () => CHARS.crabKing), ...at);
// A lantern on a post, with its foot on `y`.
const lamp = (x, y, k, color = '#ffd166', dark = '#f0a93c') => light(x, y - 34 * k, 26 * k) + fill('#7d5540', `M${x - 13 * k} ${y - 56 * k}h${4 * k}v${56 * k}h-${4 * k}zM${x - 13 * k} ${y - 56 * k}h${17 * k}v${3 * k}h-${17 * k}z`) + paper(x + 2 * k, y - 53 * k, .8 * k, color, dark);
const kitchen = name => () => sky('morning') + GRASS + prop(name + 'Building', 62, 90, 88) + prop('flowerYellow', 16, 92, 18) + who('bunny', 122, 94, 46);

const SCENES = {
  intro: () => sky('golden') + GRASS + prop('palm', 24, 80, 72) + who('mimi', 44, 94, 46) + king(112, 92, 54)
    + digit(7, 78, 34, 19, -14, '#d8344f') + digit(3, 104, 28, 16, 10, '#2f7fb5') + digit(5, 134, 40, 18, 18, '#2b7a62'),
  dot: () => sky('morning') + BEACH + prop('rockA', 134, 84, 32) + prop('shell', 30, 92, 17) + prop('shell', 116, 95, 14) + who('duckling', 78, 90, 48),
  reveal: () => sky('fog') + ground('#8da79a', '#a2b9ad', '#9bb3a7') + lamp(56, 70, .62) + lamp(112, 70, .62) + lamp(26, 92, 1.1) + lamp(142, 92, 1.1) + who('mimi', 82, 95, 46),
  kiki: () => sky('noon') + GRASS + [0, 1, 2].map(row => [0, 1, 2, 3].map(i => prop(['flowerPink', 'flowerYellow', 'flowerBlue'][row], 88 + 18 * i - row * 3, 74 + 11 * row, 16)).join('')).join('') + who('kitten', 42, 93, 50) + note(70, 20, '#d8344f') + note(96, 32, '#2f7fb5'),
  sighting: () => sky('fog') + shore('#8ea6b0', '#c9d5d9', '#cfcabd', '#bfb9aa') + king(116, 80, 46) + prop('rockA', 134, 90, 40) + prop('shell', 84, 88, 14) + prop('shell', 62, 92, 14) + who('mimi', 30, 95, 42),
  mo: () => sky('golden') + GRASS + prop('stump', 116, 92, 34) + prop('basket', 82, 94, 26) + prop('palm', 146, 78, 64) + who('piglet', 44, 94, 50),
  olli: () => sky('night') + DARK + light(80, 60, 44) + prop('vineArch', 80, 88, 78) + who('owl', 80, 90, 40) + prop('crystal', 24, 92, 24) + prop('crystal', 138, 90, 20),
  gray: () => sky('night') + ground('#565b86', '#6a6f9b', '#62678f') + light(80, 54, 48) + prop('portal', 80, 88, 74) + prop('crystal', 26, 92, 34) + prop('crystal', 134, 92, 34),
  finale: () => sky('golden') + BEACH + ferry(122, 82, 58) + lamp(22, 92, .9) + king(70, 95, 54),
  festival: () => sky('night') + DARK + cord + light(34, 33, 28) + light(130, 33, 28) + paper(34, 14, .9, '#ff7f6b', '#e05a4d') + paper(82, 17, .9, '#ffd166', '#f0a93c') + paper(130, 14, .9, '#7fd4a8', '#4fae86')
    + who('piglet', 24, 92, 32) + who('kitten', 136, 92, 32) + who('duckling', 108, 95, 32) + who('owl', 52, 95, 32) + who('mimi', 80, 97, 42),
  homecoming: () => sky('golden') + GRASS + fill('#7a4a2c', 'M52 80h56v14h-56z') + fill('#93603c', 'M52 80h56v4h-56z') + prop('sprout', 80, 88, 40) + prop('flowerPink', 58, 92, 18) + prop('flowerBlue', 102, 92, 18) + who('mimi', 28, 94, 42) + spark(80, 34) + spark(106, 46) + spark(56, 48),
  bakery: kitchen('bakery'),
  pizzeria: kitchen('pizzeria'),
  echo: () => sky('noon') + GRASS + prop('gong', 44, 92, 56) + who('dragon', 112, 94, 56) + note(74, 18, '#8a4fb5') + note(92, 34, '#d8344f') + prop('crystal', 146, 90, 22),
  beacon: () => sky('fog') + shore('#7f9fb0', '#c9d5d9', '#d9cfae', '#c9be9b') + fill('#fff3b8', 'M66 24L-300 -30V60Z').replace('/>', ' opacity=".55"/>') + prop('lighthouse', 70, 88, 86) + who('owl', 120, 93, 40),
  splash: () => sky('noon') + BEACH + king(54, 92, 54) + who('duckling', 112, 95, 38) + fill('#e2f8fb', 'M22 40h6v6h-6zM34 26h5v5h-5zM74 28h6v6h-6zM86 44h5v5h-5zM12 58h5v5h-5zM98 56h4v4h-4z'),
  refund: () => sky('morning') + GRASS + prop('stall', 54, 92, 72) + who('turtle', 118, 94, 44) + coin(94, 40) + coin(110, 30) + coin(126, 42),
  sprig: () => sky('morning') + GRASS + prop('bush', 104, 92, 50) + prop('sprout', 74, 94, 26) + prop('flowerPink', 142, 92, 20) + who('mimi', 38, 95, 48) + spark(104, 34) + spark(84, 48) + spark(126, 46),
};
const cache = {};
export const filmArt = id => cache[id] ||= framed(SCENES[id]());
