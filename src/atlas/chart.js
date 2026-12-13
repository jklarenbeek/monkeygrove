import { address } from '../town/life.js';
import { colours } from '../town/plan.js';
import { routes } from './grove.js';
import { say } from './paper.js';

// Project the actual walkable world, including the two rebuildable gaps.
// Each strip is a single path. The pin is the explorer's real cell.
const X = x => 18 + x * 7.25, Y = z => 8 + z * 3.95;

function land(place) {
  const paths = ['', '', '', ''];
  place.cells.forEach((row, z) => {
    const kinds = row.map(c => !c ? -1 : c.ch === 'V' ? 3 : c.h ? 2 : c.alt ? 1 : 0);
    for (let x = 0; x < row.length;) {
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

// The visible cards remain the full-sized keyboard and screen reader controls.
// Tapping the drawing is a second way to reach the same destinations.
function targets() {
  const box = (id, x, y, w, h) => `<rect data-trip="${id}" x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/>`;
  return box('back-home', 17, -8, 283, 92) + box('btn-villages', 42, 84, 236, 34)
    + routes.map(r => box('sail-' + r.id, X(r.x) - 25, 118, 50, 47)).join('');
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

export function chart(g, book) {
  const { x, z } = g.player, { place } = g;
  const pin = `<g transform="translate(${X(x)} ${Y(z)})"><path fill="#f74056" stroke="white" stroke-width="2"
    d="M0 0Q-10 -10 -10 -15A10 10 0 1 1 10 -15Q10 -10 0 0Z"/><circle cy="-15" r="4" fill="white"/></g>`;
  const icons = [cottage(14, 11), ...place.markers.Q.map(cell => cottage(cell.x, cell.z))].join('');
  return `<svg class="at-chart" viewBox="0 -17 ${place.district ? 427 : 320} 182" role="img"
    aria-label="${say('Je staat bij de rode speld. Vier bruggen liggen ten zuiden van de dorpen.',
      'You are at the red pin. Four bridges are south of the villages.')}">
    <path d="M9 34h17M24 39h10M63 109h18m5 0h8M252 72h24m-13 6h7M19 140h12M200 25h10M292 113h11" stroke="#90e2de" stroke-width="2.5" stroke-linecap="round"/>
    ${land(place)}${icons}${routes.map(r => marker(r, book)).join('')}${targets()}${town(place.district)}<g pointer-events="none">${pin}</g></svg>`;
}
