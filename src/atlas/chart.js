import { centre, crossing } from '../town/hex.js';
import { corners } from '../town/hex-art.js';
import { address } from '../town/life.js';
import { colours } from '../town/plan.js';
import { hidden, placeOf, places } from './dial.js';
import { islandAt, landAt, reach } from '../chamber/land.js';
import { at } from './origin.js';
import { say } from './paper.js';
import { mix } from '../town/wear.js';
import { within } from '../screens/figures.js';

// The map is a clock. Every island is drawn from its real cells and sits at its own hour, whatever its
// size in the world. `scale` is one cell on paper. The pin is the explorer's real cell.
const M = 200, f = n => Math.round(n * 10) / 10;
export const polar = (hour, r) => [f(M + r * Math.sin(hour * Math.PI / 6)), f(M - r * Math.cos(hour * Math.PI / 6))];
// Grass, sand, stone, planks, green hills and woods.
const fills = ['#93dc70', '#ffe6a4', '#78b2a1', '#c88950', '#6fc45a', '#2f9e57', '#f4c95d'];
// Grass, green hills, woods and the crown of the tree at home wear the season, as the island does (climate.js).
const wear = {
  spring: ['#a5e67c', '#82cf68', '#f59abb', '#f7a3c1'], summer: [fills[0], fills[4], fills[5], fills[5]],
  autumn: ['#c3cd68', '#a3b859', '#e8893a', '#ef8b35'], winter: ['#eef8ff', '#d3e9f6', '#6aa898', '#8cc3b4'],
};
const dress = place => wear[place.season] || wear.summer;
// After dark the land, the boats and the bridges turn blue, as outside. The icons, the hours and the pin stay bright.
// The lamps also burn on a grey day (climate.js), and then the map keeps its daylight.
export const evening = place => (place.lamp > .5 ? Math.round(place.lamp * 10) / 10 : 0);
const door = '#885133', glow = '#ffdc78';
const dusk = (art, dark) => (dark ? art.replace(/#[0-9a-f]{6}/g, c => (c === door ? glow : mix(c, '#1f3f9a', dark * .44))) : art);
const lamp = ([x, y], r = 1.8) => `<circle cx="${x}" cy="${y}" r="${r * 3.6}" fill="${glow}" opacity=".34"/><circle cx="${x}" cy="${y}" r="${r}" fill="${glow}"/>`;
const stars = [[14, 22], [40, 8], [28, 58], [372, 70], [388, 24], [345, 12], [10, 340], [36, 382], [70, 394], [362, 350], [390, 378], [330, 392]];
const fit = (land, [wide, deep]) => ({ ...land, scale: [wide / (land.w + .5), deep / (land.d + .5)] });
const home = { hour: 0, ...fit(reach('home'), [66, 37]), seat: [M, M], hit: 0 };
const patches = [home, ...places.map(p => {
  const beach = p.id === 'strand';
  return { ...p, ...(beach ? { w: 19, d: 7, scale: [2.25, 2.7] } : fit(reach(p.id), [26, 24])), seat: polar(p.hour, beach ? 143 : 136), hit: 32 };
}), { ...hidden, w: 4, d: 3, scale: [4.6, 4.6], seat: [366, 34], hit: 30 }];

const spot = ({ x, z, scale, seat }, cell) => [f(seat[0] + (cell.x - x) * scale[0]), f(seat[1] + (cell.z - z) * scale[1])];

function land(place, patch) {
  const [grass, hill, wood] = dress(place), paint = [grass, ...fills.slice(1, 4), hill, wood, fills[6]];
  const paths = fills.map(() => ''), [sx, sy] = patch.scale;
  const west = Math.floor(patch.x - patch.w), east = Math.ceil(patch.x + patch.w);
  for (let z = Math.floor(patch.z - patch.d); z <= Math.ceil(patch.z + patch.d); z++) {
    const kind = x => {
      const c = x >= west && x <= east && place.cellAt(x, z);
      if (c && patch.id && patch.id !== 'strand' && patch.id !== 'hour' && patch.id !== 'town' && landAt(x, z).id !== patch.id) return -1;
      if (c && !patch.hour && landAt(x, z).id !== 'home') return -1;
      return !c ? -1 : c.ch === 'V' ? (patch.hour ? -1 : 3) : c.wild ? (c.wild.tree ? 5 : c.wild.crop ? 6 : 4) : c.h ? 2 : c.alt || patch.id === 'strand' ? 1 : 0;
    };
    for (let x = west; x <= east;) {
      const k = kind(x), start = x;
      do x++; while (x <= east && kind(x) === k);
      if (k < 0) continue;
      const [a, b] = spot(patch, { x: start - .5, z: z - .5 });
      paths[k] += `M${a} ${b}h${f((x - start) * sx + .2)}v${f(sy + .3)}H${a}Z`;
    }
  }
  return `<path d="${paths.join('')}" fill="#0f5f7f" transform="translate(0 4)"/>`
    + paths.map((d, i) => d && `<path fill="${paint[i]}" d="${d}"/>`).join('');
}

const cottage = ([x, y], s = 1, roof = '#e95d48') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5 3V-5H5V3Z" fill="#fffae3"/>
  <path d="M-7 -4L0 -11 7 -4Z" fill="${roof}"/><path d="M-1 3V-2H2V3Z" fill="${door}"/></g>`;
const line = (a, b, colour, width, more = '') => `<path d="M${a}L${b}" stroke="${colour}" stroke-width="${width}" ${more}/>`;
const bridge = (a, b, bright) => line(a, b, bright ? '#fff3b0' : '#7d4a28', 6.5) + line(a, b, bright ? '#ffd451' : '#e0a869', 4.5, 'stroke-dasharray="2.4 1.6"');

// The little boats (boats.js) where they sail now, in the ring of sea outside the islands.
const crews = [['#e95d48', '#ff8f5c'], ['#2a9ccb', '#ffd451'], ['#57b963', '#ffb3d1'], ['#7d5fc4', '#a9e07a'], ['#f0a030', '#7fd8e8']];
const afloat = ({ x, z, aloft }) => polar(Math.atan2(x, -z) * 6 / Math.PI, aloft ? Math.min(150, Math.hypot(x, z) * 5.4) : 161); // the balloon flies over the islands
const regatta = fleet => (fleet || []).map(({ mesh }, i) => {
  const [X, Y] = afloat(mesh.position), [hull, sail] = crews[i % 5];
  return `<g transform="translate(${X} ${Y}) scale(1.35)"><path fill="${hull}" d="M-6 2H6L4 5H-4Z"/><path fill="#fffdf3" d="M-6 1H6V2.4H-6Z"/><path fill="${sail}" d="M-.5 .4V-8L-5.5 .4ZM.8 .4V-6.5L4.8 .4Z"/></g>`;
}).join('');

// The hot-air balloon stands on its lawn, or hangs in the air where it is now.
const aloft = (air, seat) => {
  if (!air) return '';
  const { x, z } = air.ship.mesh.position, [X, Y] = air.state === 'home' ? seat(air.spot) : afloat({ x, z, aloft: true });
  return `<g data-balloon transform="translate(${X} ${Y})"><path d="M-3-6L-2.4 0M3-6L2.4 0" stroke="#8a5530" stroke-width=".9"/><rect x="-2.8" y="-.6" width="5.6" height="3.8" rx=".8" fill="#a8703f"/>
    <circle cy="-14" r="8.6" fill="#ffcf3f"/><path d="M0-22.6Q-4.6-14 0-5.4 4.6-14 0-22.6M-6.2-20A8.6 8.6 0 0 0-6.2-8Q-9-14-6.2-20M6.2-20A8.6 8.6 0 0 1 6.2-8Q9-14 6.2-20" fill="#f2545b"/><circle cy="-14" r="8.6" fill="none" stroke="#fffbe9" stroke-width="1.1"/></g>`;
};

// Your own street and coast keep the colours you gave them. The lots still free are lawns.
function street(d, [X, Y], grass) {
  const top = address(d.index, 0);
  const lots = d.tiles.map((tile, i) => {
    const p = address(d.index, i);
    return `<rect x="${f(X - 19 + (p.x - top.x) * 4)}" y="${f(Y - 17 + (p.z - top.z) * 3.6)}" width="6.6" height="6" rx="1" fill="${!tile ? grass : tile.id === 'road' ? '#3d6171' : colours[tile.paint]}"/>`;
  }).join('');
  return `<rect x="${X - 24}" y="${Y - 17}" width="48" height="43" rx="5" fill="#0f5f7f"/><rect x="${X - 24}" y="${Y - 22}" width="48" height="43" rx="5" fill="#ffe6a4"/>${lots}`;
}

function inlet({ tiles, coast }, [X, Y], grass) {
  const edges = { r: '#ffd770', v: '#f57952', w: '#109fdf' }, mid = centre(9);
  return coast.board.map((sides, i) => {
    if (!sides) return '';
    const c = centre(i), ref = coast.links.find(([j]) => j === i)?.[1];
    let art = `<path fill="${grass}" stroke="#fff1a7" d="M0 -9.5L9 -4.75V4.75L0 9.5L-9 4.75V-4.75Z"/>`;
    for (const [j, side] of [...sides].entries()) {
      if (!edges[side]) continue;
      const [a, b] = corners[j], [e, g] = corners[(j + 1) % 6];
      art += `<path d="M0 0L${(a + e) * 1.5} ${(b + g) * 1.425}" stroke="${edges[side]}" stroke-width="4"/>`;
    }
    if (i === 7) art += '<path fill="#fffdf3" d="M-3 -7h6v12h-6Z"/><path fill="#ef5941" d="M-4 -8h8v4h-8ZM-3 0h6v3h-6Z"/>';
    if (ref === 'garden') art += '<path fill="#ff4164" stroke="white" d="M-5 -7L0 -4L5 -7V0H-5Z"/>';
    else if (ref != null) art += `<rect x="-4" y="-4" width="8" height="8" rx="1" stroke="white" fill="${ref === 'district' ? '#11678a' : colours[tiles[ref].paint]}"/>`;
    return `<g transform="translate(${f(X + (c.x - mid.x) * 1.75)} ${f(Y + (c.z - mid.z) * 1.65)}) scale(.58)">${art}</g>`;
  }).join('');
}

// Day above, night below, sixty minutes and twelve lamps.
function rim({ told }) {
  let out = `<circle cx="${M}" cy="${M}" r="184" stroke="#0a3d56" stroke-width="17" opacity=".6"/>
    <circle cx="${M}" cy="${M}" r="176" fill="#3cc4c4" opacity=".32"/><circle cx="${M}" cy="${M}" r="96" fill="#8ff0dc" opacity=".2"/>
    <path d="M16 ${M}A184 184 0 0 1 384 ${M}" stroke="#f9c85b" stroke-width="11"/><path d="M384 ${M}A184 184 0 0 1 16 ${M}" stroke="#4454b4" stroke-width="11"/>`;
  let ticks = '';
  for (let i = 0; i < 60; i++) if (i % 5) ticks += `M${polar(i / 5, 180)}L${polar(i / 5, 185)}`;
  out += `<path d="${ticks}" stroke="#fffbe9" stroke-width="1.3" opacity=".9"/>`;
  return out + told.map((on, i) => {
    const [x, y] = polar(i + 1, 184);
    return `<g data-hour="${i + 1}"${on ? ' class="lit"' : ''}><circle cx="${x}" cy="${y}" r="12.5" fill="${on ? '#ffe27a' : '#174b5c'}" stroke="#fffbe9" stroke-width="2"/>
      <text x="${x}" y="${y + 4.8}" font-size="13.5" font-weight="800" text-anchor="middle" fill="${on ? '#6d4200' : '#c4e6ea'}">${i + 1}</text></g>`;
  }).join('');
}

// Which destination does an island open? The cards below the drawing are the same destinations.
const trips = { coast: 'coast', strand: 'strand', stars: 'vz-open', moon: 'walk-moon', mill: 'walk-mill', bloom: 'walk-bloom', cape: 'walk-cape', hour: 'walk-hour' };
const trip = (id, d) => trips[id] || (id === 'town' ? (d ? 'town-walk' : 'town') : 'sail-' + id);

// Where is the explorer? On an island, or between home and the island they are near.
export function pinAt(player) {
  if (player.x >= crossing.x) {
    const mid = centre(9), [X, Y] = polar(2, 136);
    return [f(X + (player.x - mid.x) * 1.75), f(Y + (player.z - mid.z) * 1.65)];
  }
  const patch = patches.find(p => p.hour === islandAt(player));
  const [x, y] = spot(patch, player);
  if (!patch.hour) return [x, y];
  const [X, Y] = patch.seat, dx = x - X, dy = y - Y, far = Math.hypot(dx, dy), most = patch.id === 'strand' ? 46 : 27;
  return far > most ? [f(X + dx / far * most), f(Y + dy / far * most)] : [x, y];
}

// The red pin shows who is here: the explorer of the child, as it looks today.
export const self = p => `<path fill="#f74056" stroke="white" stroke-width="2" d="M0 0Q-17 -15 -17 -26A17 17 0 1 1 17 -26Q17 -15 0 0Z"/>
  <circle cy="-26" r="13.5" fill="#fffbe9"/>${p?.avatar ? within(p, 0, -26, 23) : ''}`;

export function chart(g, book, state, now = new Date()) {
  const { place } = g, d = place.district, dark = evening(place);
  const pin = place.ride ? afloat(place.ride) : pinAt(g.player), away = !place.ride && islandAt(g.player);
  const hour = now.getHours() % 12 + now.getMinutes() / 60;
  const roads = ['stump', 'town', 'moon', 'vines', 'strand', 'tide', 'bloom', 'garden', 'stars'].map(id => placeOf(id).hour);
  const spokes = roads.map(h => bridge(polar(h, 24), polar(h, 120))).join('') + [[1, 2], [7, 8], [8, 9], [9, 10], [10, 11]].map(([a, b]) => bridge(polar(a, 136), polar(b, 136))).join('')
    + (d?.coast ? bridge(polar(2, 136), polar(3, 136)) : '') + (state.struck ? bridge(polar(1, 136), [352, 48], true) : '');
  const isles = patches.filter(p => p.hour && (p.hour < 13 || state.struck)).map(p => {
    const [x, y] = p.seat, flag = book.plots[p.id]?.flags, lit = p.hour > 12 || state.told[p.hour - 1];
    const art = p.id === 'town' && d ? street(d, p.seat, dress(place)[0]) : p.id === 'coast' && d?.coast ? inlet(d, p.seat, dress(place)[0]) : land(place, p);
    const extra = p.id === 'strand' ? ['#f2994a', '#9c4fd0', '#1f8f8a', '#2a7fb8'].map((c, i) => cottage([x - 33 + i * 22, y + (i % 3 ? -3 : 3)], .95, c)).join('') :
      ['mill', 'bloom', 'cape'].includes(p.id) ? cottage([x - 13, y + 1], .8) + cottage([x + 13, y + 1], .8) : '';
    return `${lit ? `<circle cx="${x}" cy="${y}" r="32" fill="#ffe27a" opacity=".42"/>` : ''}${dusk(art + extra, dark)}
      <text x="${x}" y="${y + (p.id === 'strand' ? 1 : 7)}" font-size="${p.id === 'strand' ? 19 : 21}" text-anchor="middle" fill="#000">${flag ? '🚩' : p.icon}</text>
      <circle data-trip="${trip(p.id, d)}" cx="${x}" cy="${y}" r="${p.hit}" fill="transparent"/>`;
  }).join('');
  const lamps = dark ? roads.map(h => [58, 80, 102].map(r => lamp(polar(h, r))).join('')).join('') : '';
  const centreArt = land(place, home) + cottage(spot(home, at(14, 10)), .9)
    + `<g transform="translate(${spot(home, at(15, 7))})"><path d="M-2 3V-8H2V3Z" fill="#8a5530"/><path d="M-10 -7h20v-6h-4v-5h-4v-4h-4v4h-4v5h-4z" fill="${dress(place)[3]}"/>
      <path d="M-5 -11l2 -2 2 2 -2 2zM3 -13l2 -2 2 2 -2 2z" fill="#ffd451"/><path d="M-1 -17l2 -2 2 2 -2 2z" fill="#ff8fb0"/></g>`;
  const beam = line([M, M], polar(hour, 108), '#fff3b0', 13, 'opacity=".5"') + line([M, M], polar(hour, 106), '#ffd451', 6);
  return `<svg class="at-chart" viewBox="0 0 400 400" role="img" stroke-linecap="round" fill="none"
    aria-label="${say('De eilanden vormen een klok. Jij staat bij de rode speld. Je huis ligt in het midden.',
      'The islands form a clock. You are at the red pin. Your home is in the middle.')}">
    <circle data-trip="clock" cx="${M}" cy="${M}" r="197" fill="transparent"/><g pointer-events="none">${dark ? stars.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${1 + i % 3 * .5}" fill="#fff6d0" opacity="${dark}"/>`).join('') : ''}${rim(state)}${dark ? `<circle cx="${M}" cy="${M}" r="176" fill="#0b2468" opacity="${f(dark * 6) / 10}"/>` : ''}${dusk(regatta(place.charm?.boats?.fleet) + spokes, dark)}${lamps}</g>
    <g pointer-events="none">${dusk(centreArt, dark)}${beam}${away ? line([M, M], pin, '#fff', 3, 'stroke-dasharray=".1 7"') : ''}
      <circle cx="${M}" cy="${M}" r="6" fill="#ffd451" stroke="#fffbe9" stroke-width="2"/></g>
    <ellipse data-trip="back-home" cx="${M}" cy="${M}" rx="62" ry="38" fill="transparent"/>
    ${isles}<g pointer-events="none">${aloft(place.charm?.air, pinAt)}</g><g pointer-events="none" class="at-pin" transform="translate(${place.ride?.aloft ? [pin[0], pin[1] - 22] : pin})">${self(g.profile)}</g></svg>`;
}
