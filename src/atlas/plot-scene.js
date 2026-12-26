// The child's own plot as a small picture: the house, the flowers and the crop exactly as
// they stand in the save. Drawn with the blocks of Build Bay, still, and only when asked.
import { block, group, model } from '../town/models.js';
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
const wood = style => model({ id: 'wood', paint: 2, style }, false);
const cloud = (x, y, k) => `<path fill="#fff" fill-opacity=".85" transform="translate(${x} ${y}) scale(${k})" d="M0 6h6V3h7V0h12v3h8v3h9v4H0Z"/>`;
const hill = (x, w, h, c) => {
  let out = '';
  for (let i = 0; i < 5; i++) out += `<path fill="${c}" d="M${x + w * i * .1} ${2 - h * i / 5}h${w * (1 - i * .2)}v${-h / 5 - .3}h${-w * (1 - i * .2)}Z"/>`;
  return out;
};

export function plotScene(plot, own) {
  const at = (x, art) => group(x, 0, art);
  const house = homes[plot.house] ? model(homes[plot.house], true) : wood(0);
  const tiles = own ? [house, gardenArt(plot, block), field(plot)] : [wood(0), house, field(plot)];
  return `<svg class="at-plot" aria-hidden="true" viewBox="-34 -48 268 118" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="plot-sky" x2="0" y2="1"><stop stop-color="#7fd3f5"/><stop offset="1" stop-color="#e9f8ea"/></linearGradient></defs>
    <path fill="url(#plot-sky)" d="M-80-48h380v52h-380Z"/>
    <path fill="#a9dc9c" d="M-80 2h380v80h-380Z"/>
    <path fill="#fff3a8" d="M196-40h12v3h3v12h-3v3h-12v-3h-3v-12h3Z"/>
    ${cloud(-12, -38, .9)}${cloud(84, -44, .7)}${cloud(142, -30, .8)}
    ${hill(-60, 120, 20, '#a5d9a3')}${hill(110, 150, 24, '#97d0a5')}${hill(40, 110, 13, '#b7e2a9')}
    ${block(-70, -14, -8, 370, 110, 8, '#8fd05c')}
    ${tiles.map((art, i) => at(4 + i * 68, art)).join('')}
    ${[[2, 64], [62, 66], [128, 60], [196, 60], [-18, 58]].map(([x, z], i) => block(x, z, 0, 1.4, 1.4, 4, '#398f45') + block(x - 1.4, z - 1.4, 4, 4.2, 4.2, 3, ['#ff85a5', '#ffd23f', '#fff6e4'][i % 3])).join('')}
  </svg>`;
}
