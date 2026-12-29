// Mimi's bike and Mimi's house. The bike stands in the shop until it is paid; every lit
// window of the house is a piece that is paid as well.
import { stand } from '../screens/figures.js';

const dark = '#173f5a';
export const box = (c, x, y, w, h) => `<path fill="${c}" d="M${x} ${y}h${w}v${h}h${-w}z"/>`;
export const cloud = (x, y, c) => box(c, x, y + 4, 34, 6) + box(c, x + 8, y, 17, 6);
export const tree = (x, y, c = '#4aa65a') => box('#8a5a35', x + 6, y - 10, 5, 10) + box(c, x, y - 24, 17, 15) + box('#6cc46a', x + 2, y - 28, 11, 6);
export const bloom = (x, y, c) => box('#3f9e4d', x + 2, y - 8, 2, 8) + box(c, x, y - 13, 6, 6) + box('#fff6cf', x + 2, y - 11, 2, 2);
const loaf = (x, y) => `<g transform="translate(${x} ${y}) rotate(-28)"><rect width="24" height="8" rx="4" fill="#e09a45"/><path d="M5 2l3 4M11 2l3 4M17 2l3 4" stroke="#fbd894" stroke-width="2"/></g>`;
export const drops = [...Array(16)].map((_, i) => box('#e7f5ff', 9 + i * 15, i * 29 % 47 + 6, 1.500, 7)).join('');

export const sky = rain => `${box(rain ? '#8fb0c9' : '#a4e6fa', 0, 0, 240, 84)}${rain ? cloud(176, 5, '#5f7d95') + cloud(202, 11, '#73909f') + cloud(24, 9, '#73909f') + '<path fill="#ffe066" d="M212 22h9l-5 9h7l-14 16 4-12h-6z"/>'
  : box('#fff3b0', 199, 5, 24, 24) + box('#ffd84a', 203, 9, 16, 16) + cloud(20, 9, '#fff') + cloud(150, 5, '#fff')}`;
export const land = rain => `<path fill="${rain ? '#5c9f6b' : '#74c873'}" d="M0 48h28v-7h40v7h34v5h50v-9h48v6h40v34H0z"/>${box(rain ? '#7fb050' : '#98d957', 0, 55, 240, 14)}`;

function bike(x, y, k) {
  const wheel = c => `<circle cx="${c}" cy="51" r="15" fill="#fffc"/><path stroke-width="1.500" d="M${c - 14} 51h28M${c} 37v28M${c - 10} 41l20 20M${c + 10} 41l-20 20"/><circle cx="${c}" cy="51" r="15"/>`;
  return `<g transform="translate(${x} ${y}) scale(${k})"><g fill="none" stroke="${dark}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${wheel(91)}${wheel(155)}
    <path stroke="#e2483a" d="M91 51l17-22 12 22H91m29 0l26-21h-38M155 51l-10-30"/><path d="M137 21h9M101 26h11"/></g><circle cx="120" cy="51" r="4" fill="${dark}"/>
    <path fill="#e8a13c" stroke="${dark}" stroke-width="3" stroke-linejoin="round" d="M67 18h27l-3 14H70z"/><path stroke="#ffd58a" stroke-width="2" d="M70 23h21M71 28h19"/></g>`;
}

// Mimi's near arm on the handlebar and near leg on the pedal, in front of the frame.
const rider = '<path d="M114 33l10 1 13-1M110 39l12 4 0 14" fill="none" stroke="#976848" stroke-width="5" stroke-linejoin="round"/>' + box('#eed8ba', 134, 30, 5, 5) + box('#eed8ba', 119, 57, 8, 4);

export function ride(owned, rain, trailer, price) {
  if (!owned) return `<svg viewBox="0 0 240 84" aria-hidden="true" class="at-bike">${sky(rain)}${land(rain)}${tree(10, 60)}
    ${box('#ffe3b3', 84, 14, 140, 55)}${box('#e9bd84', 84, 64, 140, 5)}${box('#d9f4ff', 94, 26, 92, 36)}${box('#ffffff88', 100, 26, 9, 36)}${box('#a86a3f', 194, 30, 22, 39)}${box('#bfe8f7', 198, 34, 14, 14)}
    ${[...Array(9)].map((_, i) => box(i % 2 ? '#fff' : '#ff6f61', 80 + i * 16.500, 8, 16.500, 13)).join('')}${box('#c9493e', 80, 5, 148.500, 4)}
    ${bike(52, 20, .62)}${box('#f2ca72', 0, 69, 240, 15)}
    <rect x="153" y="25" width="38" height="17" rx="5" fill="#fff8e1" stroke="${dark}" stroke-width="2"/><circle cx="163" cy="33.500" r="5" fill="#ffc933" stroke="#b97a12" stroke-width="1.500"/><text x="179" y="38.500" font-size="14" font-weight="900" text-anchor="middle" fill="${dark}">${price}</text>
    ${stand('mimi', 40, 76, 38)}${bloom(12, 72, '#ff8fb0')}${bloom(24, 74, '#ffd23f')}</svg>`;
  return `<svg viewBox="0 0 240 84" aria-hidden="true" class="at-bike">${sky(rain)}${land(rain)}${tree(176, 58)}${tree(214, 61, '#3f9a63')}${trailer ? '' : tree(8, 60)}
    ${box('#f2ca72', 0, 62, 240, 22)}${box('#ffe29a', 0, 62, 240, 2)}${[14, 74, 134, 194].map(x => box('#fff1c4', x, 77, 26, 2)).join('')}<ellipse cx="124" cy="71" rx="54" ry="3.500" fill="#87472044"/>
    ${loaf(73, 28)}${stand('mimi', 91, 42, 39)}${bike(20, 14.5, .84)}${rider}
    ${trailer ? `<path d="M56 54h38" stroke="${dark}" stroke-width="4"/>${loaf(10, 40)}${loaf(26, 41)}${loaf(39, 40)}<path fill="#e8a13c" stroke="${dark}" stroke-width="3" stroke-linejoin="round" d="M7 38h58l-4 21H11z"/><path stroke="#ffd58a" stroke-width="3" d="M10 45h52M11 52h49"/><circle cx="35" cy="61" r="8.500" fill="#fff" stroke="${dark}" stroke-width="4"/>`
    : bloom(16, 72, '#ff8fb0') + bloom(40, 76, '#ffd23f')}${bloom(222, 74, '#fff')}${rain ? drops : ''}</svg>`;
}

export function home(equity, slow, price) {
  const lit = [[84, 42], [98, 42], [131, 42], [145, 42], [106, 19], [122, 19]];
  return `<svg viewBox="0 0 240 84" aria-hidden="true" class="at-bike">${sky(slow)}${land(slow)}${tree(28, 62)}${tree(196, 58, '#3f9a63')}
    ${box('#8b5b4a', 152, 6, 10, 20)}${box('#ffe6b5', 76, 35, 90, 35)}${[0, 1, 2, 3].map(i => box('#ffe6b5', 78 + i * 10, 31 - i * 7, 87 - i * 20, 7.500)).join('')}${box('#e9bd84', 76, 66, 90, 4)}
    <path fill="#d9543f" d="M66 38h12v-7h10v-7h10v-7h10v-7h27v7h10v7h10v7h10v7h12v-8h-6v-7h-10v-7h-10v-7h-10V4h-39v5H92v7H82v7H72v7h-6z"/>
    ${box('#93513d', 113, 46, 15, 24)}${box('#ffd23f', 124, 58, 2, 3)}
    ${lit.map(([x, y], i) => `<path fill="${equity >= (i + 1) * price / 6 ? '#ffdb3d' : '#3b6b86'}" stroke="#79442d" stroke-width="2" d="M${x} ${y}h11v12h-11z"/><path stroke="#79442d" d="M${x + 5.500} ${y}v12M${x} ${y + 6}h11"/>`).join('')}
    ${box('#f2ca72', 0, 70, 240, 14)}${box('#fff1c4', 108, 70, 25, 14)}${[60, 70, 82, 94, 140, 152, 164].map((x, i) => bloom(x, 76, ['#ff8fb0', '#ffd23f', '#fff'][i % 3])).join('')}
    ${stand('mimi', 170, 78, 36)}${equity === price ? `<g fill="none" stroke="#b97a12" stroke-width="4"><circle cx="216" cy="51" r="6"/><path d="M216 57v18m0-3h7m-7-6h5"/></g><g fill="none" stroke="#ffd23f" stroke-width="2"><circle cx="216" cy="51" r="6"/><path d="M216 57v18m0-3h7m-7-6h5"/></g>` : ''}${slow ? drops : ''}</svg>`;
}
