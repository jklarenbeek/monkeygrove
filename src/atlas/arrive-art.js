// The pictures above the first questions. The chase of the title goes on in them: the parrot sees the
// Crab King, the numbers fall out of his sack, and they lie on the beach when the child arrives.
import { CHARS } from '../models.js';
import { figure } from '../digits.js';
import { arm, body, hand, head, mirror, pole, rotor, sack, tail, tub } from '../title-models.js';
import { drawn } from '../screens/figures.js';
import { voxelSvg } from '../voxelsvg.js';
import { fill, framed, prop, put, who } from './island-art.js';

// The bird with both wings out, in one model: [part, x, y, z].
const parts = [[tail, 13, 1, 0], [mirror(hand), 0, 2, 9], [mirror(arm), 7, 2, 9], [body, 13, 0, 8], [head, 13, 1, 14], [arm, 18, 2, 9], [hand, 24, 2, 9]];
function parrot() {
  const layers = Array.from({ length: 6 }, () => Array.from({ length: 19 }, () => Array(31).fill('.')));
  for (const [part, x, y, z] of parts) part.layers.forEach((layer, up) => layer.forEach((row, back) => [...row].forEach((c, i) => {
    if (c !== '.') layers[y + up][z + back][x + i] = c;
  })));
  return { palette: body.palette, layers: layers.map(layer => layer.map(row => row.join(''))) };
}
// Seen more from above than the others, so that the feathers show.
let flying;
const bird = (x, y, size, turn = 0) => {
  flying ||= voxelSvg(parrot(), { turn: .12, tw: 22, th: 26, vh: 9, front: .9 }).replace('class="mg-dev-voxel"', 'class="figure" aria-hidden="true"');
  return `<g transform="rotate(${turn} ${x} ${y})">${put(flying, x, y, size)}</g>`;
};
const number = (n, x, y, size, turn = 0) => `<g transform="rotate(${turn} ${x} ${y - size / 2})">${put(drawn('title:' + n, () => figure(n)), x, y, size)}</g>`;
// He sits in his tub, the sack behind him: `y` is the bottom of the tub.
const king = (x, y, k) => put(drawn('title:pole', () => pole), x, y - 6 * k, 34 * k) + put(drawn('title:rotor', () => rotor), x, y - 36 * k, 40 * k)
  + put(drawn('title:sack', () => sack), x + 14 * k, y - 7 * k, 25 * k) + put(drawn('crabKing', () => CHARS.crabKing), x - 3 * k, y - 6 * k, 34 * k)
  + put(drawn('title:tub', () => tub), x, y, 36 * k);

const wide = (y, h) => `M-300 ${y}h760v${h}h-760z`;
const cloud = (x, y, w) => `M${x} ${y}h${w}v5h-${w}zM${x + 6} ${y - 5}h${w * .5}v5h-${w * .5}z`;
const sky = fill('#8fdcf5', wide(-90, 190)) + fill('#c0eefa', wide(40, 60));
const sea = y => fill('#3cb8d1', wide(y, 100 - y)) + fill('#8fe0e6', wide(y, 2));
const beach = fill('#d9f7f5', wide(74, 3)) + fill('#f1d9a3', wide(77, 23)) + fill('#e4c88c', 'M-34 90h14v3h-14zM10 86h14v3h-14zM70 95h18v3h-18zM138 84h12v3h-12zM186 93h14v3h-14z');

const SCENES = {
  name: () => sky + fill('#fff', cloud(4, 18, 26) + cloud(-66, 34, 30) + cloud(176, 22, 26)) + sea(56) + beach
    + king(126, 54, .8) + number(3, 100, 50, 17, -8) + number(7, 84, 68, 19, 8) + bird(32, 51, 62, -6) + who('mimi', 60, 97, 36) + prop('palm', -34, 88, 70),
  group: () => sky + fill('#fff', cloud(18, 14, 28) + cloud(120, 30, 24) + cloud(-70, 24, 30) + cloud(196, 16, 28)) + sea(70) + fill('#c9f3f5', 'M8 82h20v2h-20zM116 90h26v2h-26zM-60 88h22v2h-22zM188 80h20v2h-20z')
    + king(94, 74, 1.25) + number(1, 136, 46, 19, 8) + number(2, 154, 70, 20, -8) + number(4, 132, 94, 21, 6) + bird(18, 58, 66, 6),
  age: () => sky + fill('#fff', cloud(20, 20, 26) + cloud(-60, 30, 28) + cloud(190, 26, 26)) + sea(56) + beach
    + king(142, 38, .42) + bird(98, 42, 42, -8) + prop('palm', -34, 88, 70) + who('mimi', 26, 94, 40) + number(5, 55, 96, 22, -7) + number(8, 80, 90, 21, 5) + number(6, 105, 97, 22, 8) + who('duckling', 132, 95, 36) + prop('shell', 176, 92, 15),
};
const cache = {};
export const arrival = step => cache[step] ||= framed(SCENES[step]()).replace('<svg', '<svg class="ex-isle at-tale"');
