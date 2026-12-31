// The child's own plot as a small picture: the house, the flowers and the crop exactly as
// they stand in the save. Drawn with the blocks of the building plans, still, and only when asked.
import { block, group, model, point } from '../town/models.js';
import { shadeHex } from '../voxelsvg.js';
import { flowers, gardenArt, plantShape } from './garden.js';
import { crops } from './grove.js';

const timber = '#a85b36', soil = '#6b412d';
const grown = [0, 7, 2].map(i => flowers[i]); // tulips, carrots, strawberries

// As many plants as the question counts: sprouts until the water comes, then the crop.
function field(plot) {
  let art = block(3, 5, 0, 54, 50, 4, timber) + block(6, 8, 4, 48, 44, 1, soil);
  for (const z of [18, 40]) art += block(8, z + 6, 5, 44, 3, 1, shadeHex(soil, 1.3));
  const crop = crops[plot.crop - 1];
  if (!crop) return art;
  const across = crop.count / 2;
  for (let i = 0; i < crop.count; i++) {
    const x = 6 + 48 / across * (i % across + .5), z = i < across ? 18 : 40;
    const part = (dx, dz, y, w, d, h, c) => { art += block(x + dx * .95, z + dz * .95, 5 + y, w * .95, d * .95, h, c); };
    if (plot.watered) plantShape(grown[plot.crop - 1], part);
    else {
      part(-.8, -.8, 0, 1.6, 1.6, 4, '#398f45');
      part(-3, -1, 3, 3, 2, 2, '#73be51');
      part(.6, -1, 4, 3, 2, 2, '#8fd35f');
    }
  }
  return art;
}

const homes = [{ id: 'home', paint: 0, style: 0 }, { id: 'wind', paint: 2, style: 0 }, { id: 'shop', paint: 1, style: 0 }];
// The land around the plot wears the season: sky, far land, three hills, lawn, small flowers and trees.
const wear = {
  spring: [['#7fd3f5', '#f1f8ea'], '#b4e3a2', ['#afdfa8', '#9fd6a8', '#c2e8b0'], '#98d868', ['#ff85a5', '#ffd23f', '#ffc2d6'], { paint: 4, style: 0 }],
  summer: [['#7fd3f5', '#e9f8ea'], '#a9dc9c', ['#a5d9a3', '#97d0a5', '#b7e2a9'], '#8fd05c', ['#ff85a5', '#ffd23f', '#fff6e4'], { paint: 2, style: 0 }],
  autumn: [['#8ecbe6', '#fbeed3'], '#d9cf8b', ['#e3b06a', '#d59a5b', '#e8c57f'], '#bcc25c', ['#f08a2c', '#ffd23f', '#d9542b'], { paint: 0, style: 1 }],
  winter: [['#9fcfe8', '#f4f9fc'], '#dcebf4', ['#cfe3f0', '#bfd8e8', '#e2eff7'], '#eef6fb', ['#ffffff', '#cfe0ff', '#fff6e4'], { paint: 5, style: 2 }],
};
const cloud = (x, y, k) => `<path fill="#fff" fill-opacity=".85" transform="translate(${x} ${y}) scale(${k})" d="M0 6h6V3h7V0h12v3h8v3h9v4H0Z"/>`;
const hill = (x, w, h, c) => {
  let out = '';
  for (let i = 0; i < 5; i++) out += `<path fill="${c}" d="M${x + w * i * .1} ${2 - h * i / 5}h${w * (1 - i * .2)}v${-h / 5 - .3}h${-w * (1 - i * .2)}Z"/>`;
  return out;
};

// The light of the hour: a sky of its own and a veil over the land. After dark there are a moon and stars, the house has
// light in its windows, and a lantern shines on the field: its colours stay bright, so that every plant is easy to count.
const hours = { dusk: { sky: ['#ff9a5c', '#ffe6b0'], veil: ['#ff9b52', .16] }, night: { sky: ['#123566', '#4f7fa8'], veil: ['#0f2b57', .46] } };
const stars = Array.from({ length: 26 }, (_, i) => `<path fill="#fff8d8" d="M${(i * 41.3) % 300 - 40} ${(i * 7.3) % 20 - 46}h1.300v1.300h-1.300z"/>`).join('');
const MOON = '<path fill="#fff3a8" d="M196-40h12v3h3v12h-3v3h-12v-3h-3v-12h3Z"/>'; // by day the sun
const LANTERN = [130, 52]; // in front of the field, on its left
function light(hour, windows, lit) {
  if (!hours[hour]) return '';
  const [colour, much] = hours[hour].veil, veil = `<path fill="${colour}" fill-opacity="${much}" d="M-80-48h380v130h-380Z"/>`;
  if (hour === 'dusk') return veil;
  const [x, z] = LANTERN, [cx, cy] = point(170, 32, 5); // the middle of the field
  return veil + stars + MOON + windows + `<ellipse cx="${cx}" cy="${cy}" rx="72" ry="44" fill="url(#plot-glow)"/>` + lit
    + block(x, z, 0, 3, 3, 16, timber) + block(x - 1.5, z - 1.5, 16, 6, 6, 7, '#ffe08a') + block(x - 2.5, z - 2.5, 23, 8, 8, 2, timber);
}

export function plotScene(plot, own, season = 'summer', hour = 'day') {
  const [day, land, [near, right, far], lawn, petals, leaves] = wear[season] || wear.summer;
  const tree = model({ id: 'wood', ...leaves }, false);
  const at = (x, art) => group(x, 0, art);
  const house = homes[plot.house] ? model(homes[plot.house], true) : tree;
  const sky = hours[hour]?.sky || day, dark = hour === 'night', left = 4 + (own ? 0 : 68);
  const windows = homes[plot.house] && homes[plot.house].id !== 'wind' ? group(left, 0, [13, 37].map(x => block(x, 45, 6, 8, 1, 9, '#ffe07a')).join('')) : '';
  const tiles = own ? [house, gardenArt(plot, block)] : [tree, house], crop = at(140, field(plot));
  return `<svg class="at-plot" aria-hidden="true" viewBox="-34 -48 268 118" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="plot-sky" x2="0" y2="1"><stop stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>${dark ? '<radialGradient id="plot-glow"><stop stop-color="#ffd98a" stop-opacity=".62"/><stop offset=".55" stop-color="#ffd98a" stop-opacity=".34"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>' : ''}</defs>
    <path fill="url(#plot-sky)" d="M-80-48h380v52h-380Z"/>
    <path fill="${land}" d="M-80 2h380v80h-380Z"/>
    ${dark ? '' : MOON}
    ${cloud(-12, -38, .9)}${cloud(84, -44, .7)}${cloud(142, -30, .8)}
    ${hill(-60, 120, 20, near)}${hill(110, 150, 24, right)}${hill(40, 110, 13, far)}
    ${block(-70, -14, -8, 370, 110, 8, lawn)}
    ${tiles.map((art, i) => at(4 + i * 68, art)).join('')}${dark ? '' : crop}
    ${[[2, 64], [62, 66], [128, 60], [196, 60], [-18, 58]].map(([x, z], i) => block(x, z, 0, 1.4, 1.4, 4, '#398f45') + block(x - 1.4, z - 1.4, 4, 4.2, 4.2, 3, petals[i % 3])).join('')}
    ${light(hour, windows, crop)}
  </svg>`;
}
