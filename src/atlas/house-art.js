// The houses of Music Beach as pictures: the boxes of the real houses, seen from the boardwalk.
import { CHARS } from '../models.js';
import { drawn as figure } from '../screens/figures.js';
import { shadeHex } from '../voxelsvg.js';
import { build } from './facades.js';

const EDGE = .02;
// Does `a` stand behind, below or to the left of `b`? Boxes that touch go by their front.
const before = (a, b) => a.near <= b.far + EDGE || a.top <= b.low + EDGE || a.right <= b.left + EDGE;

function layers(boxes) {
  boxes.sort((a, b) => a.near - b.near || a.top - b.top);
  const after = boxes.map(() => []), waits = boxes.map(() => 0), order = [];
  boxes.forEach((a, i) => boxes.forEach((b, j) => {
    if (i !== j && before(a, b) && !before(b, a)) { after[i].push(j); waits[j]++; }
  }));
  while (order.length < boxes.length) {
    let i = waits.indexOf(0);
    if (i < 0) i = waits.findIndex(n => n > 0); // boxes in a ring: take the farthest
    waits[i] = -1;
    order.push(boxes[i]);
    for (const j of after[i]) if (waits[j] > 0) waits[j]--;
  }
  return order;
}

const cache = {};
export function portrait(id) {
  if (cache[id]) return cache[id];
  const boxes = [], big = id === 'crab', k = big ? 15 : 19.5;
  const b = { box: (c, x, y, z, w, h, d) => boxes.push({ c: '#' + c.toString(16).padStart(6, '0'), left: x - w / 2, right: x + w / 2, low: y - h / 2, top: y + h / 2, far: z - d / 2, near: z + d / 2 }) };
  build[id](b, b);
  const at = (x, y, z) => `${(80 + (x - z * .28) * k).toFixed(1)} ${(83 + (z * .3 - y) * k).toFixed(1)}`;
  const side = (c, ...p) => `<path fill="${c}" d="M${p.join('L')}z"/>`;
  // A thin plate, as a window or a stripe, shows only its front. Nobody sees its sides.
  const drawn = layers(boxes).map(({ c, left, right, low, top, far, near }) => (near - far < .13 ? ''
    : (top - low > .06 ? side(shadeHex(c, .74), at(right, low, near), at(right, low, far), at(right, top, far), at(right, top, near)) : '')
      + side(shadeHex(c, 1.08), at(left, top, near), at(right, top, near), at(right, top, far), at(left, top, far)))
    + side(c, at(left, low, near), at(right, low, near), at(right, top, near), at(left, top, near))).join('');
  return cache[id] = `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMax" aria-hidden="true"><path fill="#a4e6fa" d="M-300-90h760v190h-760z"/><path fill="#fff" d="M16 18h26v5h-26zM22 13h13v5h-13zM121 26h24v5h-24zM-52 30h28v5h-28zM196 14h26v5h-26z"/><path fill="#39b3cc" d="M-300 58h760v14h-760z"/><path fill="#8fe0e6" d="M-300 58h760v2h-760zM6 65h12v2h-12zM138 64h14v2h-14z"/><path fill="#f7dc9c" d="M-300 71h760v29h-760z"/><path fill="#d99a5b" d="M-300 86h760v14h-760z"/><path fill="#c98649" d="M-300 92h760v1.500h-760z"/>${drawn}${big ? figure('club:crab', () => CHARS.crab).replace('class="figure"', 'x="66" y="8" width="28" height="28"') : ''}</svg>`;
}
