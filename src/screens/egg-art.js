// The egg that hatches, in blocks like the island. It cracks further with every tap, then the
// shell flies apart and the real animal looks out. The moves are in style.css (.egg-*).
import { getCreature } from '../models.js';
import { voxelSvg } from '../voxelsvg.js';
import { sparks } from './chest-art.js';

const pictures = new Map();
// The figure of an animal as an image, so a page full of them stays light.
export function picture(id) {
  if (!pictures.has(id)) {
    const svg = voxelSvg(getCreature(id)?.full, { turn: .23, tw: 22, th: 6, vh: 10, front: .97 });
    pictures.set(id, svg && 'data:image/svg+xml,' + encodeURIComponent(svg.includes('xmlns=') ? svg : svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')));
  }
  return pictures.get(id);
}

// A friend who cheers in the light of the treasure chest, for the end of a song or a day in the shop.
export const cheer = id => ['div', { class: 'chest-spot opened cheer', 'aria-hidden': 'true' },
  ['span', { class: 'chest-light' }], ['img', { src: picture(id), alt: '' }], ['span', { class: 'chest-sparks', innerHTML: sparks }]];

const ROWS = [30, 50, 64, 76, 84, 92, 96, 100, 100, 96, 90, 78, 58]; // how wide the egg is, from the top
const SPOTS = [[38, 24, '#8fd3ee'], [70, 38, '#ffb3c9'], [28, 58, '#ffb3c9'], [58, 62, '#ffd76a'], [84, 74, '#8fd3ee'], [36, 94, '#ffd76a'], [66, 104, '#ffb3c9']];
const box = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const shell = ROWS.map((w, i) => box(60 - w / 2, 5 + i * 10, w, 10.3, '#fff3dc') + box(60 + w / 2 - w * .2, 5 + i * 10, w * .2, 10.3, '#efd6ad')
  + (i > 0 && i < 8 ? box(60 - w / 2 + 8, 5 + i * 10, 7, 10.3, '#ffffff') : '')).join('') + SPOTS.map(([x, y, fill]) => box(x, y, 12, 10, fill)).join('');
const crack = [[12, 67], [22, 78], [34, 62], [48, 80], [60, 64], [74, 80], [86, 62], [98, 77], [108, 69]];
const line = (from, to) => `<polyline points="${crack.slice(from, to).join(' ')}" fill="none" stroke="#8a5a34" stroke-width="4" stroke-linejoin="bevel"/>`;
const half = (name, edge) => `<clipPath id="egg-clip-${name}"><polygon points="${edge},${[...crack].reverse().join(' ')}"/></clipPath>`;

// `taps` 0 to 3. After the third the egg is open and `id` looks out, or a heart when everybody is home.
export function eggArt(taps, id = null) {
  const src = taps > 2 && id && picture(id);
  const guest = src ? `<image class="egg-guest" href="${src}" x="14" y="-6" width="92" height="104"/>`
    : `<text class="egg-guest" x="60" y="78" font-size="64" text-anchor="middle">💛</text>`;
  return `<svg viewBox="0 -30 120 170" aria-hidden="true"><defs>${half('top', '0,66 0,-5 120,-5 120,68')}${half('low', '0,66 0,140 120,140 120,68')}</defs>
    ${taps > 2 ? guest : ''}<g class="egg-low"><g clip-path="url(#egg-clip-low)">${shell}</g></g><g class="egg-top"><g clip-path="url(#egg-clip-top)">${shell}</g></g>
    ${taps === 1 ? line(3, 6) : taps === 2 ? line(0, 9) : ''}</svg>`;
}
