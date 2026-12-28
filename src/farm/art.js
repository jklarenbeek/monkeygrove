// The drawings on the farm's pages: the crops as they stand on the fields outside, the milk
// can, and the view over the farm behind every card. Still pictures, drawn once a page.
import { block, point } from '../town/models.js';
import { stand } from '../screens/figures.js';
import { pixels } from '../screens/pixels.js';

const ink = { G: '#3f9e4d', L: '#7fd05c', D: '#2f7a43', Y: '#e2a92c', W: '#ffdf80', S: '#b98322', B: '#6a3fc0', H: '#ffffff', R: '#e8432e',
  P: '#ff9b85', T: '#8c5230', C: '#c4774a', E: '#8d4b2c', M: '#fff3e0', N: '#e3cdb0', O: '#ff8a2b', U: '#ffb36b', V: '#9a77e6' };
const crops = {
  sprout: ['', '', '', '.LLG..GLL', 'LLLLGGLLLL', 'GLLLDDLLLG', '.GGGDDGGG', '....DD', '....DD', '....DD'],
  flour: ['....W', '..W.YW.W', '.WY.YW.YW', '.YW.WY.WY', 'WWY.YW.YWW', 'YWS.WY.SWY', '.YS.YS.SY', '..S.SS.S', '..SSSSSS', '...SSSS'],
  berries: ['...GGGG', '.GGLLGGGG', 'GGLBVGLLGG', 'GLGBBGGBVG', 'GBVGGLGBBG', 'GBBGLLGGGG', 'GGGGBVGLGG', 'DGGLBBGGGD', '.DGGGGGGD', '..DDTTDD'],
  tomato: ['....GG', '..GGLGG', '.GGLGGLG', '.GRRGGGG', 'GRPRRGRRG', 'GRRRRRPRR', '.GRRGRRRR', '..GGLGRRG', '...DTGG', '....TT'],
  mushroom: ['', '...CCCC', '.CCCHHCCC', 'CCHCCCCCCC', 'CCCCCCHHCC', 'ECCCCCCCCE', '..NMMMMN', '...MMMN', '...MMMN', '..NMMMMN'],
  carrot: ['.L..G..L', '.GL.G.LG', '..GLGLG', '...GLG', '..OOOOO', '..OUUOO', '..OOOOO', '...OUO', '...OOO', '....O'],
};
const box = (view, art) => `<svg aria-hidden="true" viewBox="${view}">${art}</svg>`;
export const cropArt = id => crops[id] ? box('0 0 10 10', pixels(crops[id], ink)) : '';

// Plants in their rows. Before the harvest they are sprouts, afterwards the crop itself.
export function field(rows, inRow, crop) {
  const w = inRow * 20, h = rows * 20;
  let art = `<defs><g id="farm-crop" transform="scale(1.5)">${pixels(crops[crop], ink)}</g></defs>
    <rect x="-7" y="-6" width="${w + 14}" height="${h + 15}" rx="6" fill="#4d2b17"/><rect x="-7" y="-7" width="${w + 14}" height="${h + 13}" rx="6" fill="#a8683a"/>
    <rect x="-7" y="-7" width="${w + 14}" height="3" rx="1.500" fill="#c98a54"/><rect x="-2" y="-2" width="${w + 4}" height="${h + 3}" rx="3" fill="#6f4327"/>`;
  for (let r = 0; r < rows; r++) {
    art += `<rect y="${r * 20 + 11}" width="${w}" height="7" rx="3" fill="#573019"/><rect y="${r * 20 + 11}" width="${w}" height="3" rx="1.500" fill="#8f5a36"/>`;
    for (let c = 0; c < inRow; c++) art += `<use href="#farm-crop" x="${c * 20 + 2.5}" y="${r * 20 - .5}"/>`;
  }
  return box(`-8 -8 ${w + 16} ${h + 18}`, art);
}

const paint = parts => parts.map(p => block(...p)).join('');
const cow = (x, z) => {
  const white = '#fffaf2', brown = '#9b6240', dark = '#4a3429';
  return paint([[2, 3, 0, 3, 3, 8, white], [19, 3, 0, 3, 3, 8, white], [1, 1, 7, 23, 10, 12, white], [5, 0.8, 9, 7, 10.4, 10.2, brown], [16, 0.8, 7, 5, 10.4, 8, brown],
    [2, 9, 0, 3, 3, 8, white], [19, 9, 0, 3, 3, 8, white], [11, 5, 4, 6, 5, 3, '#f5b5b5'], [22, 1.5, 14, 9, 9, 10, white], [22, 1.3, 20, 9, 9.4, 4.2, brown],
    [21, 0, 22, 3, 2.5, 3, brown], [21, 10, 22, 3, 2.5, 3, brown], [24, 2, 24, 2, 2, 3, '#f3e2b8'], [24, 8, 24, 2, 2, 3, '#f3e2b8'], [29, 1.3, 14, 4, 9.400, 5, '#f5b5b5'], [27, 10.3, 19, 2, .6, 2.6, dark], [30, 10.3, 16, 1.6, .6, 1.6, '#a35f5f']]
    .map(([a, b, ...rest]) => [a + x, b + z, ...rest]));
};
export const cowArt = () => box('-6 -26 44 40', cow(0, 0));

// A real milk can: tin with a shine, two ears, and a green line where the milk must come.
export function churn(goal, full) {
  const high = Math.min(1.12, full / goal) * 74, over = full > goal, at = +(104 - high).toFixed(1);
  const body = 'M31 9h28v11l10 14v66q0 5-5 5H26q-5 0-5-5V34l10-14z';
  return box('-2 -4 94 118', `<defs><linearGradient id="farm-tin"><stop stop-color="#8fa5b0"/><stop offset=".22" stop-color="#eef5f8"/><stop offset=".5" stop-color="#c9d8df"/><stop offset="1" stop-color="#7f96a2"/></linearGradient><clipPath id="farm-can"><path d="${body}"/></clipPath></defs>
    <ellipse cx="45" cy="108" rx="34" ry="5" fill="#0003"/><path d="M16 42q-12 2-10 14t11 10M74 42q12 2 10 14t-11 10" fill="none" stroke="#6b818d" stroke-width="5" stroke-linecap="round"/>
    <path d="M28 6h34v12l10 14v70q0 6-6 6H24q-6 0-6-6V32l10-14z" fill="url(#farm-tin)" stroke="#5d737f" stroke-width="2"/><path d="${body}" fill="#4d6470"/>
    <g clip-path="url(#farm-can)">${full ? `<path d="M18 ${at}q7-3 14 0t14 0 14 0 14 0V108H18z" fill="#fffdf6"/><path d="M18 ${at + 4}q7-3 14 0t14 0 14 0 14 0v3q-7-3-14 0t-14 0-14 0-14 0z" fill="#e4ecf2"/>` : ''}
    <path d="M26 36v62" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/></g>
    <path d="M14 30h16M60 30h16" stroke="${over ? '#c23b22' : '#0a8a5f'}" stroke-width="4" stroke-linecap="round"/>
    <path d="M22 1h46v7H22z" fill="#8ba1ad" stroke="#5d737f" stroke-width="2"/><path d="M25 3h26" stroke="#e7f0f4" stroke-width="2"/><path d="M37-3h16v4H37z" fill="#5d737f"/>`);
}
// Jugs next to each other look as large as what goes in them.
export function jug(ml, most) {
  const k = +(.5 + .5 * Math.cbrt(ml / most)).toFixed(3);
  return box('0 0 40 40', `<g transform="translate(20 38) scale(${k})"><path d="M9-25q13-1 11 9T8-6" fill="none" stroke="#7db4d6" stroke-width="4"/><path d="M-12-35h20l4 7v22q0 5-5 5H-9q-5 0-5-5v-22l-3-5z" fill="#d5edf9" stroke="#7db4d6" stroke-width="2.500" stroke-linejoin="round"/>
    <path d="M-12-24h22v17q0 4-4 4H-8q-4 0-4-4z" fill="#fffdf6"/><path d="M-8-21v13" stroke="#dbe6ee" stroke-width="3" stroke-linecap="round"/></g>`);
}
export const crate = (crop, n) => `${box('0 0 44 40', `<g transform="translate(5 1) scale(1.55)">${pixels(crops[crop], ink)}</g><g transform="translate(23 3) scale(1.55)">${pixels(crops[crop], ink)}</g>
  <path fill="#8c5230" d="M1 16h42v23H1z"/><path fill="#c98d50" d="M1 14h42v7H1zM1 23h42v7H1zM1 32h42v6H1z"/><path fill="#e0ab70" d="M1 14h42v2H1zM1 23h42v2H1zM1 32h42v2H1z"/><path fill="#8c5230" d="M3 14h4v24H3zM37 14h4v24h-4z"/>`)}<small>${n}</small>`;

function barn(x, z) {
  const red = '#d64b35', trim = '#fff3dc';
  let art = paint([[x, z, 0, 46, 30, 24, red], [x - 1, z + 30, 0, 48, 1, 3, trim], [x + 15, z + 30, 0, 16, 1, 18, trim], [x + 17, z + 30.6, 0, 12, 1, 16, '#8c3526']]);
  for (const [px, py, qx, qy] of [[17, 0, 29, 16], [29, 0, 17, 16]]) art += `<path stroke="${trim}" stroke-width="1.500" d="M${point(x + px, z + 32, py)}L${point(x + qx, z + 32, qy)}"/>`;
  for (const w of [5, 35]) art += block(x + w, z + 30, 9, 7, 1, 8, trim) + block(x + w + 1, z + 30.6, 10, 5, 1, 6, '#ffe08a');
  for (let i = 0; i < 5; i++) art += block(x + i * 4.6, z, 24 + i * 3, 46 - i * 9.2, 30, 3, red) + block(x - 3 + i * 4.6, z - 1, 25.5 + i * 3, 6.5, 32, 3, '#fff3dc') + block(x + 42.5 - i * 4.6, z - 1, 25.5 + i * 3, 6.5, 32, 3, '#fff3dc');
  return art + block(x + 19, z + 30, 25, 8, 1, 7, trim) + block(x + 20, z + 30.6, 26, 6, 1, 5, '#8c3526');
}
function mill(x, z) {
  let art = paint([[x, z, 0, 26, 22, 14, '#ffe6b8'], [x + 2, z + 2, 14, 22, 18, 14, '#fff0d0'], [x + 9, z + 22, 0, 8, 1, 11, '#88473b'], [x - 1, z, 28, 28, 22, 4, '#14acb4'], [x + 3, z + 3, 32, 20, 16, 4, '#2cc0c6'], [x + 8, z + 6, 36, 10, 10, 4, '#14acb4']]);
  const [cx, cy] = point(x + 13, z + 24, 27);
  for (const turn of [22, 112, 202, 292]) art += `<g transform="translate(${cx} ${cy}) rotate(${turn})"><path fill="#a9633c" d="M-1 0h2v-27h-2z"/><path fill="#fffaf0" d="M1-26h7v20H1z"/><path fill="#e8d5b5" d="M1-20h7v1.500H1zM1-13h7v1.500H1z"/></g>`;
  return art + `<path fill="#ffc93c" d="M${cx - 2.5} ${cy - 2.5}h5v5h-5z"/>`;
}
const hill = (x, y, w, h, c) => Array.from({ length: 5 }, (_, i) => `<path fill="${c}" d="M${x + w * i * .1} ${y - h * i / 5}h${w * (1 - i * .2)}v${-h / 5 - .4}h${-w * (1 - i * .2)}Z"/>`).join('');
const cloud = (x, y, k) => `<path fill="#fff" fill-opacity=".9" transform="translate(${x} ${y}) scale(${k})" d="M0 6h6V3h7V0h12v3h8v3h9v4H0Z"/>`;

// The light of the hour lies over the whole picture. After dark the windows of the barn shine through it.
const evenings = { dusk: ['#ff9b52', .2], night: ['#0f2b57', .5] };
function evening(hour) {
  if (!evenings[hour]) return '';
  const [colour, much] = evenings[hour], shade = `<path fill="${colour}" fill-opacity="${much}" d="M-400-80H560V420H-400z"/>`;
  if (hour === 'dusk') return shade;
  const stars = Array.from({ length: 34 }, (_, i) => `<path fill="#fff8d8" d="M${(i * 37.7) % 340 - 90} ${(i * 13.9) % 52 - 66}h1.200v1.200h-1.200z"/>`).join('');
  return shade + stars + '<path fill="#fff3c4" d="M22-50h12v3h3v12h-3v3h-12v-3h-3v-12h3z"/>' + [5, 35].map(w => block(22 + w + 1, 40.6, 10, 5, 1, 6, '#ffd873')).join('');
}
// Sky and hills, the barn and the mill, the cow behind her fence. The meadow runs on below,
// so the card always lies in the grass.
export function farmView(wide, hour = 'day') {
  const [high, low] = { dusk: ['#ff9a5c', '#ffe6b0'], night: ['#123566', '#4f93ad'] }[hour] || ['#63c6f0', '#dff6ee'];
  let fence = '';
  for (let x = -96; x < 260; x += 16) fence += block(x, 60, 0, 3, 2, 13, '#fff6ea');
  fence = block(-100, 61, 4, 360, 1, 2.5, '#f1e2cc') + block(-100, 61, 9, 360, 1, 2.5, '#f1e2cc') + fence;
  const tint = ['#fff6e4', '#ffd23f', '#ff9db5'];
  let grass = '';
  for (let i = 0; i < 90; i++) {
    const x = +((i * 47.3) % 340 - 90).toFixed(1), y = +(72 + (i * 29.7) % 260).toFixed(1);
    grass += i % 3 ? `<path fill="${i % 2 ? '#a5dd72' : '#6fb648'}" d="M${x} ${y}h1.600v-3h1.600v3h1.600v1.600h-4.800z"/>`
      : `<path fill="#4f9a3c" d="M${x + 1} ${y}h1.200v4h-1.200z"/><path fill="${tint[i / 3 % 3]}" d="M${x} ${y - 1.4}h1.400v-1.400h1.400v1.400h1.400v1.400h-1.400v1.400h-1.400v-1.400h-1.400z"/>`;
  }
  // A strip of land in front, with something of everything.
  let land = block(34, 100, 0, 140, 24, 3, '#a8683a') + block(36, 102, 3, 136, 20, .6, '#6f4327');
  for (const [z, ids] of [[107, ['flour', 'tomato', 'carrot']], [117, ['mushroom', 'berries', 'sprout']]]) {
    land += block(38, z + 1, 3.6, 132, 3, 1, '#8a5834');
    for (let i = 0; i < 12; i++) {
      const [x, y] = point(41 + i * 11, z + 3, 4);
      land += `<g transform="translate(${x} ${+(y - 9).toFixed(2)}) scale(.95)">${pixels(crops[ids[i >> 2]], ink)}</g>`;
    }
  }
  return `<svg aria-hidden="true"${hour === 'night' ? ' class="dark-sky"' : ''} viewBox="${wide ? '-70 -66 330 186' : '0 -78 160 285'}" preserveAspectRatio="xMidYMin slice"><defs><linearGradient id="farm-sky" x2="0" y2="1"><stop stop-color="${high}"/><stop offset="1" stop-color="${low}"/></linearGradient>
    <linearGradient id="farm-lawn" x2="0" y2="1"><stop stop-color="#97d765"/><stop offset="1" stop-color="#5fae45"/></linearGradient></defs>
    <path fill="url(#farm-sky)" d="M-400-80H560V20H-400z"/><path fill="#fff3a8" d="M22-50h12v3h3v12h-3v3h-12v-3h-3v-12h3z"/>
    ${cloud(-60, -52, 1)}${cloud(4, -34, .7)}${cloud(74, -46, .9)}${cloud(176, -52, 1)}
    ${hill(-150, 10, 190, 26, '#b3e0b4')}${hill(70, 10, 190, 32, '#a4d8ae')}${hill(-10, 10, 150, 18, '#c3e8b4')}<path fill="url(#farm-lawn)" d="M-400 8H560V420H-400z"/>
    ${mill(112, 0)}${barn(22, 10)}${cow(92, 45)}${block(130, 46, 0, 14, 9, 8, '#f0c14d')}${block(133, 47, 8, 9, 7, 6, '#ffd873')}${fence}${grass}${land}${evening(hour)}${stand('turtle', -2, 116, 30)}</svg>`;
}
