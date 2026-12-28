// The Banyan Gem Tree as a drawing above its page, with the gems of gemtree.js.
import { GEMS, grown } from '../gemtree.js';

const box = (c, x, y, w, h) => `<path fill="${c}" d="M${x} ${y}h${w}v${h}h-${w}z"/>`;

const spots = [[52, 66], [84, 40], [90, 82], [122, 58], [130, 22], [160, 88], [168, 42], [204, 66], [212, 30], [244, 58]];
const gem = (part, i) => {
  const [x, y] = spots[i], r = part ? 7 + 6 * part : 6;
  const cut = (k, dx = 0, dy = 0) => `M${x - k + dx} ${y - k * .5 + dy}l${k * .5} -${k * .5}h${k}l${k * .5} ${k * .5}v${k * .7}l-${k} ${k}l-${k} -${k}z`;
  if (!part) return `<path d="${cut(r)}" fill="#1f5f3d" opacity=".55"/>`;
  return (part === 1 ? `<circle cx="${x}" cy="${y}" r="21" fill="${GEMS[i]}" opacity=".35"/>` : '') + `<path d="${cut(r)}" fill="${GEMS[i]}" stroke="#fff" stroke-width="1.5"/><path d="M${x - r * .5} ${y - r * .75}h${r * .7}l-${r * .7} ${r}z" fill="#fff" opacity=".6"/>`
    + `<text x="${x}" y="${y + r * .42}" text-anchor="middle" font-size="${(r * .95).toFixed(1)}" font-weight="900" fill="#173451">${i + 1}</text>`;
};

export const gemTree = (lit) => {
  const leaf = [['#2f7d4a', [[34, 50, 228, 46], [62, 26, 172, 30], [104, 6, 90, 24]]], ['#3f9a58', [[40, 44, 216, 42], [68, 20, 160, 30], [110, 2, 78, 24]]],
    ['#57b56a', [[52, 44, 44, 10], [118, 6, 34, 8], [74, 24, 36, 8], [178, 26, 38, 8], [196, 50, 46, 9], [112, 46, 40, 8]]]];
  return `<svg viewBox="0 0 296 150" aria-hidden="true" class="gem-tree">${box('#a4e6fa', 0, 0, 296, 150)}${box('#fff', 14, 22, 30, 6)}${box('#fff', 22, 16, 14, 6)}${box('#fff', 250, 14, 32, 6)}${box('#fff', 258, 8, 15, 6)}
    ${box('#8ad07c', 0, 124, 296, 26)}${box('#74bf66', 0, 134, 296, 16)}${box('#7a4d30', 124, 84, 48, 48)}${box('#8f5d3b', 130, 84, 16, 48)}${box('#6a4128', 112, 122, 72, 10)}
    ${[58, 78, 100, 192, 214, 236].map((x, i) => box(i % 2 ? '#8f5d3b' : '#7a4d30', x, 84, 6, 44 + i % 3 * 3)).join('')}
    ${leaf.map(([c, boxes]) => boxes.map(b => box(c, ...b)).join('')).join('')}${grown(lit).map(gem).join('')}</svg>`;
};
