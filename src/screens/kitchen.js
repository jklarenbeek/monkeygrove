// Behind the pages of the bakery and the pizzeria: the kitchen, with its oven, a window to
// the sea and the cook at the worktop.
import { backdrop } from './backdrop.js';
import { stand } from './figures.js';

const box = (c, x, y, w, h, more = '') => `<path fill="${c}"${more} d="M${x} ${y}h${w}v${h}h${-w}z"/>`;

// Sky, horizon, sea, the line between them and the clouds, by the hour.
const outside = {
  dawn: ['#a5dce8', '#ffe0b8', '#4fb4c0', '#ffe9c9', '#fff1e2'], day: ['#8fdcf7', '#c9f0f7', '#33b3c9', '#7fdbe0', '#fff'],
  dusk: ['#f7a872', '#ffcf8f', '#3f8fb0', '#ffd9a0', '#ffc7a6'], night: ['#17395a', '#2a5f7c', '#1b5673', '#5f9fb4', '#4d7489'],
};
function windowToSea(x, y, cloth, hour) {
  const [sky, low, sea, line, cloud] = outside[hour], night = hour === 'night';
  let art = box('#7a4a2b', x - 3, y - 3, 52, 50) + box(sky, x, y, 46, 44) + box(low, x, y + 18, 46, 10) + box(sea, x, y + 27, 46, 17) + box(line, x, y + 27, 46, 1.5)
    + (night ? box('#fff3c4', x + 28, y + 5, 5, 5) + [[4, 5], [12, 14], [17, 4], [40, 7], [42, 17], [7, 20]].map(([a, b]) => box('#fff8d8', x + a, y + b, 1, 1)).join('') : '')
    + box(cloud, x + 5, y + 8, 13, 3) + box(cloud, x + 8, y + 5.5, 7, 3) + box('#f4d58d', x + 23, y + 25, 20, 4) + box('#66b85a', x + 26, y + 22.5, 14, 3)
    + box('#8a5a34', x + 32, y + 12, 1.8, 11) + box('#46a34c', x + 26, y + 10.5, 14, 2) + box('#5cbf58', x + 29, y + 8.5, 8, 2) + box('#46a34c', x + 25, y + 12.5, 3, 2.5) + box('#46a34c', x + 38, y + 12.5, 3, 2.5)
    + box('#e6fbff', x + 6, y + 33, 8, 1) + box('#e6fbff', x + 26, y + 38, 10, 1) + box('#9b6238', x + 22, y, 2, 44) + box('#9b6238', x, y + 21, 46, 2);
  for (let i = 0; i < 8; i++) art += box(i % 2 ? '#fffaf0' : cloth, x - 3 + i * 6.5, y - 5, 6.5, 8 + (i % 2 ? 0 : 1.5));
  return art + box('#b9793f', x - 5, y + 45, 56, 4) + box('#d99a5b', x - 5, y + 45, 56, 1.2);
}
function shelf(x, y, w, things) {
  return box('#8c5230', x, y, w, 3.5) + box('#c98a55', x, y, w, 1.2) + box('#6f3f22', x + 4, y + 3.5, 2.5, 5) + box('#6f3f22', x + w - 6.5, y + 3.5, 2.5, 5) + things;
}
const jar = (x, y, c) => box('#e9f6f8', x, y - 11, 8, 11) + box(c, x + 1, y - 8, 6, 7.2) + box('#b9793f', x + .5, y - 13, 7, 2.4) + box('#fff', x + 1.6, y - 9, 1.2, 6);
const plates = (x, y) => [0, 1, 2, 3].map(i => box(i % 2 ? '#fff' : '#dce9ee', x + (i === 3 ? 1 : 0), y - 1.7 * (i + 1), 13 - (i === 3 ? 2 : 0), 1.7)).join('');
const loaf = (x, y, k = 1) => box('#b9682c', x, y - 6 * k, 14 * k, 6 * k) + box('#e09a4c', x + 1 * k, y - 7.5 * k, 12 * k, 5 * k) + [3, 6.5, 10].map(i => box('#f8d08c', x + i * k, y - 7.5 * k, 1.5 * k, 2.5 * k)).join('');

// An arch of bricks around the fire. The bakery's is square with loaves in it.
function oven(x, y, pizza) {
  const tints = pizza ? ['#d9714b', '#c65f3d', '#e58359'] : ['#e8a765', '#d9935a', '#f0b878'];
  let art = box('#0002', x - 3, y + 84, 84, 4);
  for (let row = 0; row < 14; row++) {
    const top = y + 1 + row * 6, high = 13 - row, inset = pizza ? Math.max(0, 39 - Math.sqrt(Math.max(0, 1600 - (high * 6 - 38) ** 2 * (high > 6 ? 1 : 0)))) : row ? 0 : -3;
    const left = x + inset, right = x + 78 - inset;
    art += box('#f0d3b0', left, top, right - left, 6);
    for (let at = left - (row % 2 ? 6 : 0), i = 0; at < right; at += 12, i++) {
      const a = Math.max(left, at), b = Math.min(right, at + 11.2);
      if (b - a > .8) art += box(tints[(i * 5 + row * 3) % 3], +a.toFixed(1), top, +(b - a).toFixed(1), 5.2);
    }
  }
  const cx = x + 39, dark = '#3a1f1a';
  art += pizza ? `<path fill="#8c3f2b" d="M${cx - 24} ${y + 62}v-12a24 22 0 0 1 48 0v12z"/><path fill="${dark}" d="M${cx - 20} ${y + 62}v-11a20 18 0 0 1 40 0v11z"/>` : box('#7d5233', cx - 28, y + 20, 56, 42) + box(dark, cx - 24, y + 24, 48, 38);
  art += `<path fill="#ff7a2f" d="M${cx - 16} ${y + 61}v-9l4 3 3-10 5 7 4-13 5 12 4-7 3 9 4-3v11z"/><path fill="#ffd257" d="M${cx - 10} ${y + 61}v-5l3 2 3-7 4 5 3-8 4 8 3 0v5z"/>`;
  art += pizza ? '' : loaf(cx - 21, y + 60, .9) + loaf(cx + 8, y + 60, .9);
  return art + box('#a9583a', x - 3, y + 62, 84, 5) + box('#d58a5f', x - 3, y + 62, 84, 1.6) + box(pizza ? '#a9583a' : '#c07b45', x + 30, y - 34, 18, pizza ? 42 : 36) + box(pizza ? '#e58359' : '#f0b878', x + 27, y - 36, 24, 5);
}
const sack = (x, y) => box('#e9d7b0', x, y - 20, 19, 20) + box('#f7ead0', x + 2, y - 23, 15, 6) + box('#c9b182', x + 2, y - 18, 15, 1.4) + box('#fffdf6', x + 4, y - 25, 11, 3) + box('#d9a72e', x + 8.500, y - 12, 2, 8) + box('#f4c95d', x + 5.5, y - 13, 8, 2) + box('#f4c95d', x + 6.5, y - 9.5, 6, 2);
const pot = (x, y) => box('#d9714b', x + 2, y - 9, 10, 9) + box('#e8916a', x + 1, y - 11, 12, 3) + box('#3f9e4d', x, y - 19, 14, 8) + box('#5cbf58', x + 2, y - 22, 6, 5) + box('#7fd05c', x + 7, y - 18, 5, 4);
const tomato = (x, y) => box('#d9361f', x, y - 6, 8, 6) + box('#f0563b', x + 1, y - 7, 6, 5) + box('#3f9e4d', x + 2.5, y - 8.5, 3, 2);

// What lies ready on the worktop: a rolling pin, and what it is for.
function work(x, y, pizza) {
  let art = box('#0002', x + 1, y + 7, 52, 5) + box('#e9b77b', x + 6, y, 42, 9) + box('#f7d3a1', x + 6, y, 42, 2.4) + box('#8c5230', x, y + 2.5, 6, 4) + box('#8c5230', x + 48, y + 2.5, 6, 4);
  const at = (dx, dy, c, w = 4, h = 2.4) => box(c, x + 66 + dx, y - 6 + dy, w, h);
  art += `<ellipse cx="${x + 88}" cy="${y + 9}" rx="27" ry="14" fill="#0002"/><ellipse cx="${x + 88}" cy="${y + 5}" rx="26" ry="13.500" fill="${pizza ? '#c9773a' : '#5d7f8c'}"/><ellipse cx="${x + 88}" cy="${y + 3}" rx="26" ry="13" fill="${pizza ? '#efb765' : '#7fa1ad'}"/>`;
  if (!pizza) return art + loaf(x + 67, y + 4, .8) + loaf(x + 82, y + 1, .8) + loaf(x + 97, y + 5, .8) + loaf(x + 74, y + 13, .8) + loaf(x + 90, y + 13, .8);
  art += `<ellipse cx="${x + 88}" cy="${y + 3}" rx="21" ry="10" fill="#d8432b"/>`;
  for (const [dx, dy] of [[4, 6], [14, 2], [26, 4], [34, 9], [20, 12], [9, 12], [28, 14]]) art += at(dx, dy, '#ffe08a', 6, 3);
  for (const [dx, dy] of [[10, 7], [22, 7], [30, 6], [16, 15]]) art += at(dx, dy, '#3f9e4d', 4, 2);
  return art;
}

export function kitchen(pizza, wide, hour = 'day') {
  const wall = pizza ? ['#a5e3d8', '#93d8cc'] : ['#ffeec9', '#fbe2b0'], cloth = pizza ? '#e5484d' : '#f5a53c', floor = 158;
  let back = '';
  for (let i = -12; i < 32; i++) back += box(wall[i & 1], i * 10, -40, 10, 200);
  for (let i = -8; i < 24; i++) back += box(i % 2 ? '#fff' : pizza ? '#4bb7ad' : '#f3c06b', i * 12, 112, 12, 9) + box(i % 2 ? (pizza ? '#4bb7ad' : '#f3c06b') : '#fff', i * 12, 121, 12, 9);
  back += box('#0001', -120, 130, 440, 3) + box(pizza ? '#c9efe7' : '#fff6df', -120, 133, 440, 26);
  if (hour === 'night') back += box('#1d2b5c', -120, -40, 440, 200, ' fill-opacity=".14"');
  let top = box('#7d4a29', -120, floor + 6, 440, 260);
  for (let i = 0; i < 8; i++) top += box(['#d79a62', '#cf9058', '#dca36c'][i % 3], -120, floor + i * 26, 440, 25.2) + box('#fff3', -120, floor + i * 26, 440, 1.2);
  for (let i = 0; i < 40; i++) top += box('#b5773f', (i * 61.7) % 420 - 110, floor + 7 + (i * 37) % 200, 10 + i % 4 * 5, .9);
  top = box('#0002', -120, floor - 4, 440, 4) + top + box('#f0bd86', -120, floor - 2, 440, 3);
  const things = pizza
    ? jar(4, 0, '#e8432e') + jar(15, 0, '#8fbf4a') + plates(26, 0) + jar(42, 0, '#f4c95d')
    : loaf(3, 0) + jar(20, 0, '#f4c95d') + plates(31, 0) + jar(47, 0, '#8c5230');
  return `<svg aria-hidden="true" viewBox="${wide ? '-80 4 320 190' : '0 0 160 285'}" preserveAspectRatio="xMidYMin slice">${back}
    ${windowToSea(10, 42, cloth, hour)}${oven(80, 76, pizza)}
    <g transform="translate(-70 62)">${shelf(0, 0, 58, things)}</g><g transform="translate(-66 92)">${shelf(0, 0, 54, plates(4, 0) + jar(22, 0, '#ff8a2b') + jar(34, 0, '#6a3fc0'))}</g><g transform="translate(176 72)">${shelf(0, 0, 58, things)}</g>
    ${stand(pizza ? 'owl' : 'piglet', wide ? 34 : 0, floor, 47)}${top}
    ${pizza ? tomato(4, floor + 7) + tomato(12, floor + 10) + pot(64, floor + 6) : sack(-2, floor + 8) + loaf(62, floor + 6)}
    ${pizza ? pot(-40, floor + 8) + tomato(190, floor + 9) + tomato(200, floor + 7) : loaf(-46, floor + 8) + sack(196, floor + 8)}${work(22, floor + 58, pizza)}</svg>`;
}
export const behind = { pizzeria: backdrop((...at) => kitchen(true, ...at)), bakery: backdrop((...at) => kitchen(false, ...at)) };
