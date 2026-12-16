import { centre } from '../town/hex.js';
import { corners } from '../town/hex-art.js';
import { address } from '../town/life.js';
import { colours } from '../town/plan.js';
import { routes } from './grove.js';
import { say } from './paper.js';
import { houses } from './strand.js';

// Project the actual walkable world, including the two rebuildable gaps.
// Each strip is a single path. The pin is the explorer's real cell.
const X = x => 18 + x * 7.25, Y = z => 8 + z * 3.95;

function land(place) {
  const paths = ['', '', '', ''];
  place.cells.forEach((row, z) => {
    const kinds = row.slice(0, 55).map(c => !c ? -1 : c.ch === 'V' ? 3 : c.h ? 2 : c.alt || z > 38 ? 1 : 0);
    for (let x = 0; x < kinds.length;) {
      const kind = kinds[x], start = x;
      while (kinds[x] === kind) x++;
      if (kind >= 0) paths[kind] += `M${X(start) - 3.7} ${Y(z) - 2}h${(x - start) * 7.25 + .15}v4.1H${X(start) - 3.7}Z`;
    }
  });
  const fills = ['#93dc70', '#ffe6a4', '#78b2a1', '#c88950'];
  return `<path d="${paths.join('')}" fill="#126c8b" transform="translate(0 3)"/>`
    + paths.map((d, i) => `<path fill="${fills[i]}" d="${d}"/>`).join('');
}

function cottage(x, z) {
  return `<g transform="translate(${X(x)} ${Y(z)})"><path d="M-5 3V-5H5V3Z" fill="#fffae3"/>
    <path d="M-7 -4L0 -11 7 -4Z" fill="#e95d48"/><path d="M-1 3V-2H2V3Z" fill="#885133"/></g>`;
}

function marker(r, b) {
  const colour = '#' + r.colour.toString(16).padStart(6, '0');
  return `<g transform="translate(${X(r.x)} ${Y(34)})">
    <circle r="9" stroke="white" stroke-width="2" fill="${colour}"/>
    <text text-anchor="middle" y="4" font-size="12">${b.plots[r.id].flags ? '🚩' : r.icon}</text></g>`;
}

// The seven houses along the boardwalk. Only a star at sea would tell more, so keep them small.
const roofs = { crab: '#e5484d', mango: '#f2994a', goat: '#9c4fd0', hammock: '#1f8f8a', pier: '#35559f', boats: '#2a7fb8', coconut: '#6b4226' };
function street() {
  return `<path d="M${X(2)} ${Y(45.5)}H${X(36)}M${X(19)} ${Y(39)}V${Y(45)}" stroke="#c88950" stroke-width="5"/>` + houses.map(h => {
    const big = h.id === 'crab' ? 1.45 : 1.1;
    return `<g transform="translate(${X(h.x)} ${Y(h.z - (big > 1.2 ? 1 : .5))}) scale(${big})"><path d="M-5 3V-5H5V3Z" fill="#fffae3"/>
      <path d="M-8 -4L0 -12 8 -4Z" fill="${roofs[h.id]}"/><path d="M-1.5 3V-2H1.5V3Z" fill="#885133"/></g>`;
  }).join('');
}

// The visible cards remain the full-sized keyboard and screen reader controls.
// Tapping the drawing is a second way to reach the same destinations.
function targets() {
  const box = (id, x, y, w, h) => `<rect data-trip="${id}" x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/>`;
  return box('back-home', 17, -8, 283, 92) + box('btn-villages', 42, 84, 236, 34)
    + routes.map(r => box('sail-' + r.id, X(r.x) - 25, 118, 50, 47)).join('') + box('strand', 20, 166, 276, 58);
}

function town(d) {
  if (!d) return '';
  const sites = d.tiles.map((tile, i) => {
    if (!tile) return '';
    const p = address(d.index, i);
    const fill = tile.id === 'road' ? '#3d6171' : colours[tile.paint];
    return `<rect x="${X(p.x) - 6}" y="${Y(p.z) - 3}" width="12" height="6" rx="1" fill="${fill}"/>`;
  }).join('');
  return sites + `<rect data-trip="town-walk" x="314" y="${Y(address(d.index, 0).z) - 20}" width="105" height="72" fill="transparent"/>`;
}

// The eastern shore lies beyond the chart. The inset keeps the main
// island and its four crossing targets large, including on narrow phones.
const east = x => 366 + (x-73)*3, north = z => 26 + (z-24)*2.85;
const crossing = [[410,103],[408,80],[395,60],[368,42],[330,26]];
function inlet({ tiles, coast }) {
  const edges = { r: '#ffd770', v: '#f57952', w: '#109fdf' };
  const cells = coast.board.map((sides, i) => {
    if (!sides) return '';
    const { x, z } = centre(i);
    const ref = coast.links.find(([j]) => j === i)?.[1];
    let art = '<path fill="#8ad659" stroke="#fff1a7" d="M0 -9.5L9 -4.75V4.75L0 9.5L-9 4.75V-4.75Z"/>';
    for (const [j, side] of [...sides].entries()) {
      if (!edges[side]) continue;
      const [a,b] = corners[j], [c,d] = corners[(j+1)%6];
      art += `<path d="M0 0L${(a+c)*1.5} ${(b+d)*1.425}" stroke="${edges[side]}" stroke-width="4"/>`;
    }
    if (i === 7) art += '<path fill="#fffdf3" d="M-3 -7h6v12h-6Z"/><path fill="#ef5941" d="M-4 -8h8v4h-8ZM-3 0h6v3h-6Z"/>';
    if (ref === 'garden') art += '<path fill="#09684e" d="M-6 0H6L0 7Z"/><path fill="#ff4164" stroke="white" d="M-5 -7L0 -4L5 -7V0H-5Z"/>';
    else if (ref === 'district') art += '<path fill="#11678a" stroke="white" d="M-6 5V-2H-1V-7H4V5Z"/>';
    else if (ref != null) art += `<rect x="-4" y="-4" width="8" height="8" rx="1" stroke="white" fill="${colours[tiles[ref].paint]}"/>`;
    return `<g transform="translate(${east(x)} ${north(z)})">${art}</g>`;
  }).join('');
  return `<path d="M${crossing.join('L')}" stroke="#ffedac" stroke-width="3" stroke-dasharray="4 4" fill="none"/>
    ${cells}<rect data-trip="coast" x="309" y="-16" width="115" height="81" fill="transparent"/>`;
}

export function chart(g, book) {
  const { x, z } = g.player, { place } = g;
  const coast = place.district?.coast;
  const position = coast && x >= 58 ? `translate(${east(x)} ${north(z)}) scale(.65) rotate(${z < 18 ? 180 : 0})` :
    coast && x > 54 ? `translate(${crossing[x - 54]}) scale(.65)` : `translate(${X(x)} ${Y(z)})`;
  const pin = `<g transform="${position}"><path fill="#f74056" stroke="white" stroke-width="2"
    d="M0 0Q-10 -10 -10 -15A10 10 0 1 1 10 -15Q10 -10 0 0Z"/><circle cy="-15" r="4" fill="white"/></g>`;
  const icons = [cottage(14, 11), ...place.markers.Q.map(cell => cottage(cell.x, cell.z))].join('');
  return `<svg class="at-chart" viewBox="0 -17 ${place.district ? 427 : 320} 243" role="img"
    aria-label="${say('Je staat bij de rode speld. Vier bruggen liggen ten zuiden van de dorpen. Daarachter ligt het Muziekstrand.',
      'You are at the red pin. Four bridges are south of the villages. Music Beach lies beyond them.')}">
    <path d="M9 34h17M24 39h10M63 109h18m5 0h8M252 72h24m-13 6h7M19 140h12M200 25h10M292 113h11" stroke="#90e2de" stroke-width="2.5" stroke-linecap="round"/>
    ${land(place)}${icons}${street()}${routes.map(r => marker(r, book)).join('')}${targets()}${town(place.district)}
    ${coast ? inlet(place.district) : ''}<g pointer-events="none">${pin}</g></svg>`;
}
