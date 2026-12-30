import { colours, kits } from '../town/plan.js';
import { character, mainOf, mains, ownOf, seats } from './rings.js';

// The drawn sea. Four main islands lie around the middle, every seat lies outside its own main island,
// and the four islands of that seat lie outside the seat. An island nobody has built on is mist.
const M = 200, f = n => Math.round(n * 10) / 10;
const polar = (turn, r) => [f(M + r * Math.sin(turn * Math.PI / 180)), f(M - r * Math.cos(turn * Math.PI / 180))];
const hues = { palms: ['#a8e57e', '#ffe9a8', '#2fae7a'], meadow: ['#93dc70', '#ffe6a4', '#f78fb0'], orchard: ['#b9df6a', '#ffe0a0', '#f2762e'], forest: ['#6fc45a', '#f3dfa6', '#2f8a57'] };

export const spots = new Map();
mains.forEach((m, a) => {
  spots.set(m, { at: polar(45 + a * 90, 49), size: 24 });
  seats.filter(s => mainOf(s) === m).forEach((s, b) => {
    const turn = 15 + a * 90 + b * 30;
    spots.set(s, { at: polar(turn, 107), size: 17, turn });
    ownOf(s).forEach((o, c) => spots.set(o, { at: polar(turn + [-10.5, -3.5, 3.5, 10.5][c], c % 2 ? 181 : 151), size: 11.5, turn }));
  });
});

// The outline follows the coast of the island: round, with a bay, with a cape, or broken into rocks.
function outline(i, size) {
  const { coast } = character(i), start = i * 137.5, points = [];
  for (let k = 0; k < 16; k++) {
    const a = k * 22.5, off = Math.min(a, 360 - a) / 45;
    let r = size * (1 + .06 * Math.sin((k * 3 + i) * 1.7));
    if (coast === 'bay' && off < 1) r *= .5 + off * .45;
    if (coast === 'cape' && off < .9) r *= 1.38 - off * .38;
    if (coast === 'rocks') r *= k % 4 ? .92 : .74;
    const t = (a + start) * Math.PI / 180;
    points.push([r * Math.cos(t), r * Math.sin(t) * .82]);
  }
  const mid = (p, q) => `${f((p[0] + q[0]) / 2)} ${f((p[1] + q[1]) / 2)}`;
  return `M${mid(points[15], points[0])}` + points.map((p, k) => `Q${f(p[0])} ${f(p[1])} ${mid(p, points[(k + 1) % 16])}`).join('') + 'Z';
}

function rise({ height, green }, size) {
  const [, , leaf] = hues[green], s = size / 12;
  const hill = (x, y, w, h, c) => `<path fill="${c}" d="M${f((x - w) * s)} ${f(y * s)}Q${f(x * s)} ${f((y - h * 2) * s)} ${f((x + w) * s)} ${f(y * s)}Z"/>`;
  const hills = { flat: '', dunes: hill(-3, 1, 4, 2, '#f4d58a') + hill(3, 3, 4, 2, '#f7dd9a'), hills: hill(-3, 1, 5, 4, '#5db24f') + hill(3, 2, 5, 3, '#74c763'),
    peak: hill(0, 2, 6, 8, '#8d9db0') + hill(0, -3.2, 2.2, 2.6, '#fbfdff') }[height];
  const tree = (x, y) => `<path stroke="#8a5530" stroke-width="${f(.9 * s)}" d="M${f(x * s)} ${f(y * s)}v${f(-2.4 * s)}"/><circle cx="${f(x * s)}" cy="${f((y - 3.4) * s)}" r="${f((green === 'meadow' ? 1 : 1.9) * s)}" fill="${leaf}"/>`;
  return hills + [[-5, 3], [4.5, 4.5], [-1, 6], ...(green === 'forest' ? [[1.5, 3], [-3, 5.5]] : [])].map(([x, y]) => tree(x, y)).join('');
}

const green = ['garden', 'wood', 'park', 'patch'];
const tone = c => (c.id === 'road' ? '#3d6171' : c.id === 'stream' ? '#109fdf' : c.id === 'beacon' ? '#ef5941' : green.includes(c.id) ? '#4fb457' : kits.some(k => k.id === c.id) ? colours[c.paint] : null);
const hex = 'M0-5L4.33-2.5V2.5L0 5L-4.33 2.5V-2.5Z', corners = [[4.33, 0], [2.17, 3.75], [-2.17, 3.75], [-4.33, 0], [-2.17, -3.75], [2.17, -3.75]];
// The land a child has made, cell by cell, with its open roads and rivers.
export function built(land, size) {
  const s = Math.round(size / 25 * 100) / 100, seat = i => [f((i % 5 - 2 + (Math.floor(i / 5) % 2 ? .25 : -.25)) * 8.66), (Math.floor(i / 5) - 2) * 7.5];
  let foot = '', top = '';
  land.forEach((c, i) => {
    if (!c) return;
    const [x, y] = seat(i), paint = tone(c);
    foot += `<path transform="translate(${x} ${y + 2.6}) scale(1.24)" d="${hex}"/>`;
    top += `<g transform="translate(${x} ${y})"><path fill="${c.id === 'stream' ? '#8fdcf2' : '#9be276'}" d="${hex}"/>`;
    [...c.sides].forEach((edge, k) => { if (edge !== 'g') top += `<path d="M0 0L${corners[k]}" stroke="${{ r: '#ffd770', w: '#109fdf', v: '#f57952' }[edge]}" stroke-width="2.4"/>`; });
    top += paint && c.id !== 'road' && c.id !== 'stream' ? `<rect x="-2.3" y="-3.4" width="4.6" height="4.6" rx=".9" fill="${paint}" stroke="#fffbe9" stroke-width=".6"/></g>` : '</g>';
  });
  return `<g transform="scale(${s} ${f(s * .9 * 100) / 100})"><g fill="#ffe6a4">${foot}</g>${top}</g>`;
}

const mist = (i, size) => `<g opacity=".62"><path fill="#d9f3f4" opacity=".5" d="${outline(i, size)}"/>
  <g fill="#fff"><ellipse cx="${f(-size * .3)}" cy="${f(size * .1)}" rx="${f(size * .62)}" ry="${f(size * .26)}" opacity=".7"/><ellipse cx="${f(size * .35)}" cy="${f(-size * .2)}" rx="${f(size * .5)}" ry="${f(size * .22)}" opacity=".6"/></g></g>`;

// `isles` gives the land of an island by its number. The main islands are always there.
export function sea({ isles = new Map(), faces = new Map(), label = '' }) {
  let ways = '', out = '';
  for (const [i, { at: [x, y], size }] of spots) {
    const land = isles.get(i), awake = mains.includes(i) || land || faces.has(i), { green: kind } = character(i);
    const up = mains.includes(i) ? null : seats.includes(i) ? mainOf(i) : seats.find(s => ownOf(s).includes(i));
    if (up !== null) ways += `<path d="M${spots.get(up).at}L${x} ${y}" stroke="#fff" stroke-width="${awake ? 1.8 : .9}" opacity="${awake ? .75 : .22}" stroke-dasharray=".1 4"/>`;
    const [grass, sand] = hues[kind], edge = outline(i, size);
    const ground = `<path d="${edge}" fill="#0f5f7f" transform="translate(0 ${f(size * .14)}) scale(1.13)" opacity=".55"/><path d="${edge}" fill="${sand}" transform="scale(1.13)"/>`;
    const art = !awake ? mist(i, size) : ground + (land ? built(land, size) : `<path d="${edge}" fill="${grass}"/>${rise(character(i), size)}`);
    out += `<g data-isle="${i}" transform="translate(${x} ${y})">${art}${faces.get(i) || ''}</g>`;
  }
  return `<svg class="at-chart" viewBox="0 0 400 400" role="img" aria-label="${label}" fill="none" stroke-linecap="round">
    <circle cx="200" cy="200" r="197" fill="#2fb4bd" opacity=".45"/><circle cx="200" cy="200" r="126" fill="#5fd3cf" opacity=".35"/><circle cx="200" cy="200" r="72" fill="#a5f0dd" opacity=".35"/>${ways}${out}</svg>`;
}
