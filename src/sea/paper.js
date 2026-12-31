import { beacon, corners, landscape } from '../town/hex-art.js';
import { block, model } from '../town/models.js';
import { verge } from '../town/sites.js';
import { col, kits, row } from '../town/plan.js';
import { seasonNow } from '../town/wear.js';
import { meadow } from './isle.js';

// The island on the building table: every cell large enough for a finger, drawn with the land and the
// houses of the walk outside. Two rows overlap by a quarter, as hexagons do.
export const table = { w: 344, h: 302 };
export const seat = i => [42 + 60 * col(i) + (row(i) % 2 ? 30 : 0), 48 + 51.96 * row(i)];
const outline = corners.map(([x, y]) => [x * 10, f(y * 10.392)]).join(' ');
function f(n) { return Math.round(n * 100) / 100; }
const slab = (fill, dy, more = '') => `<polygon points="${outline}" transform="translate(0 ${dy})" fill="${fill}" ${more}/>`;
const mini = (art, scale) => `<g transform="scale(${scale}) translate(-24 -31)">${art}</g>`;

// A single piece of road or river shows what it is before it has a neighbour.
const alone = { road: 'rggrgg', stream: 'wggwgg' };
export const shown = ({ id, sides }) => (sides === meadow && alone[id] || sides);
export function ground(cell) {
  const layers = [];
  landscape(shown(cell), (colour, h, polygon) => layers.push([h, `<polygon fill="${colour}" points="${polygon.map(([x, y]) => f(x * 10) + ',' + f(y * 10.392)).join(' ')}"/>`]), seasonNow());
  return layers.sort(([a], [b]) => a - b).map(([, svg]) => svg).join('');
}
export const post = b => b(26, 26, 0, 6, 6, 26, '#a85b36') + b(12, 27, 20, 34, 4, 14, '#fff4cf') + b(16, 31, 25, 20, 1, 4, '#22958e');
export function aside(sides) {
  const through = [...sides].filter(edge => edge !== 'g').length > 1;
  return { ...(through ? verge(sides) : { x: 0, z: 0 }), through };
}
function house(cell) {
  const { id, sides } = cell;
  if (id === 'beacon') return mini(beacon(true, block), .5);
  if (id === 'sign') return mini(post(block), .6);
  if (id === 'patch') return mini(model({ id: 'garden', paint: 0, style: 1 }), .6);
  if (id === 'road' || !kits.some(k => k.id === id)) return '';
  // A house with only a path to its door stands in the middle. Beside a road that goes on, it makes room.
  const { x, z, through } = aside(sides);
  return `<g transform="translate(${x * 8} ${z * 8})">${mini(model(cell), through ? .5 : .62)}</g>`;
}
export const piece = cell => `<svg aria-hidden="true" viewBox="-34 -42 68 82">${slab('#c77f48', 5)}${ground(cell)}${house(cell)}</svg>`;

const puff = (x, y) => `<g transform="translate(${x} ${y})" fill="#fff"><ellipse rx="19" ry="8" opacity=".34"/><ellipse cx="-7" cy="-5" rx="10" ry="6" opacity=".3"/></g>`;
const plus = '<path d="M-7 0H7M0 -7V7" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/>';
// The bus comes in at the blue flag and goes out at the red one.
const flag = (i, k) => `<g transform="translate(${seat(i)[0] + (k ? 27 : -27)} ${f(seat(i)[1] - 12)}) scale(${k ? 1 : -1} 1)"><path d="M0 14V-20" stroke="#734932" stroke-width="3" stroke-linecap="round"/><path d="M-1 -20H-17L-12 -14L-17 -8H-1Z" fill="${k ? '#ff4a31' : '#018694'}" stroke="#fff" stroke-width="1.5"/></g>`;
// A tap changes one or two cells, so what was drawn before is kept: by cell here, and on the screen in `redraw`.
const drawn = new Map();
function art(cell) {
  const key = [cell.id, cell.paint, cell.style, cell.sides, seasonNow()].join();
  if (drawn.size > 400) drawn.clear();
  if (!drawn.has(key)) drawn.set(key, [ground(cell), house(cell)]);
  return drawn.get(key);
}
function layers(land, { selected = null, raised = null, free = true } = {}) {
  const mist = [], shadow = [], top = [];
  land.forEach((cell, i) => {
    const [x, y] = seat(i), at = `transform="translate(${x} ${f(y)})"`;
    if (!cell) {
      mist.push(`<g ${at}>${slab('#d9fbf6', 0, 'opacity=".2" stroke="#fff" stroke-width="1.5" stroke-dasharray="4 5"')}${free ? plus : ''}</g>` + (i % 3 ? '' : puff(x, f(y))));
      shadow.push('');
      top.push('');
      return;
    }
    const [soil, home] = art(cell);
    mist.push('');
    shadow.push(`<g ${at}>${slab('#0b5f77', 9, 'opacity=".5"')}${slab('#c77f48', 6)}${slab('#ffe6a4', 3)}</g>`);
    top.push(`<g ${at}><g class="${raised === i ? 'sb-pop' : ''}">${soil}${selected === i ? slab('none', 0, 'stroke="#fff" stroke-width="4"') : ''}${home}</g></g>`);
  });
  return [...mist, ...shadow, ...top];
}
export function island(land, options = {}) {
  return `<svg class="sb-sea" aria-hidden="true" viewBox="0 0 ${table.w} ${table.h}">${layers(land, options).map(part => `<g>${part}</g>`).join('')}${(options.flags || []).map((i, k) => flag(i, k)).join('')}</svg>`;
}
// The same picture on the screen, with only the changed cells drawn anew. `before` is what this gave the last time.
export function redraw(svg, before, land, options) {
  const next = layers(land, options);
  next.forEach((part, i) => { if (part !== before?.[i]) svg.children[i].innerHTML = part; });
  return next;
}
