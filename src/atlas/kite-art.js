// The pictures above the kite stories: kites in the wind, the picnic roof, the juice stand and
// Tuk's workshop. The child counts the kites, sheets, coins and apples, so their number is the story's.
import { stand } from '../screens/figures.js';
import { pixels } from '../screens/pixels.js';
import { shadeHex } from '../voxelsvg.js';
import { bloom, box, drops, land, sky, tree } from './ride-art.js';

const colours = ['#fa5142', '#1987d8', '#9e52da', '#15a678'], cream = '#fff3dc', wood = '#975327';
const ink = { W: '#ffffff', Y: '#ffdf53', O: '#e8a92c', B: '#b97a12', R: '#e8432e', P: '#ff9b85', G: '#5cb84c', L: '#a5dd72', T: '#7a4a2b', S: '#cfdde4', D: '#7d93a0', J: '#ffa632', C: '#dff3f8' };
const put = (rows, x, y, k, more) => `<g transform="translate(${x} ${y}) scale(${k})">${pixels(rows, { ...ink, ...more })}</g>`;

const kite = ['.....W', '....WAW', '...WAAYW', '..WAAAYYW', '.WAAAAYYYW', 'WAAAAAYYYYW', 'WYYYYYAAAAW', '.WYYYYAAAW', '.WYYYYAAAW', '..WYYYAAW', '...WYYAW', '....WYW', '.....W'];
const plain = kite.map(row => row.replaceAll('Y', 'A'));
const star = ['.....Y', '.....Y', '..YYYYYYY', '...YYYYY', '....YYY', '...YY.YY', '...Y...Y'];
const starred = plain.map((row, y) => row.replace(/A/g, (c, x) => star[y - 2]?.[x] === 'Y' ? 'Y' : c));
const striped = plain.map((row, y) => row.replace(/A/g, (c, x) => (y - Math.abs(x - 5) + 8) % 4 === 1 ? 'W' : c));
const coin = ['..BBBB', '.BYYYYB', 'BYWYYOYB', 'BYWYYOYB', 'BYWYYOYB', 'BYYYYOYB', '.BOOOOB', '..BBBB'];
const gift = ['..YY.YY', '..Y.Y.Y', '...YYY', 'RRRRYRRRR', 'RRRRYRRRR', '.PPPYPPP', '.PPPYPPP', '.PPPYPPP', '.PPPYPPP'];
const apple = ['....T', '....TGG', '..AAAAA', '.AWAAAAA', '.AWAAAAA', '.AAAAAAE', '.AAAAAEE', '..AAAEE'];
const juice = ['.....R', '....R', '.CCCRCCC', '.CJJJJJC', '.CJWJJJC', '.CJWJJJC', '.CJJJJJC', '.CJJJJJC', '..CCCCC'];
const scissors = ['S.....S', 'SS...SS', '.SS.SS', '..SSS', '...D', '..RRR', '.RR.RR', 'R.R.R.R', 'RRR.RRR'];
const key = ['.YYYY', 'YY..YY', 'Y....YYYYYYY', 'YY..YY...Y.Y', '.YYYY....Y.Y'];

const ruler = (x, y) => box('#d9a032', x, y, 58, 11) + box('#ffd46b', x, y, 58, 8) + Array.from({ length: 9 }, (_, i) => box('#8a5a2b', x + 5 + i * 6, y, 1.2, i % 2 ? 3 : 5)).join('');
// A flag of paper with a corner folded over, pinned to the line.
const sheet = (x, y, c) => box('#0002', x + 3, y + 4, 42, 52) + box('#fff', x, y, 42, 52) + box(c, x + 3, y + 3, 36, 46) + box(shadeHex(c, .86), x + 3, y + 25, 36, 1.5) + box(shadeHex(c, .86), x + 20, y + 3, 1.5, 46)
  + box('#fff', x + 33, y + 43, 9, 9) + box(shadeHex(c, .7), x + 33, y + 43, 6, 6) + box('#c98a54', x + 18, y - 5, 6, 10);
const flying = (x, y, c, turn, art) => `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M0 26v7h-3v6h-4v7h3v5h4v6" fill="none" stroke="#674329" stroke-width="1.6"/>
  ${box(c, -9, 36, 6, 5)}${box('#ffdf53', -10, 47, 6, 5)}${box(c, -3, 55, 6, 5)}${put(art, -20.9, -23, 3.8, { A: c })}</g>`;

// A small wooden press with a roller, and a striped sheet coming out of it.
const press = (x, y, c) => box('#0002', x - 2, y - 2, 50, 4) + box(wood, x, y - 36, 6, 36) + box(wood, x + 38, y - 36, 6, 36) + box('#b9703c', x - 2, y - 40, 48, 7) + box('#d99a5b', x - 2, y - 40, 48, 2)
  + box('#7d93a0', x + 6, y - 28, 32, 10) + box('#cfdde4', x + 6, y - 28, 32, 3) + box('#b9703c', x - 2, y - 12, 48, 6) + [0, 1, 2, 3].map(i => box(i % 2 ? '#fff' : c, x + 9, y - 18 + i * 5, 26, 5)).join('');

// A roof of steps with stripes on it, for the picnic and the juice stand.
function awning(c) {
  let art = '';
  for (let row = 0; row < 5; row++) {
    const half = 26 + row * 22, y = 5 + row * 9;
    for (let x = -half, i = row; x < half; x += 22, i++) art += box(i % 2 ? cream : c, 160 + x, y, Math.min(22, half - x), 9.2);
    art += box('#fff5', 160 - half, y, half * 2, 1.8) + box('#0001', 160 - half, y + 7.4, half * 2, 1.8);
  }
  for (let i = 0; i < 10; i++) art += box(i % 2 ? c : cream, 50 + i * 22, 50, 22, i % 2 ? 7 : 9);
  return art;
}
const posts = [66, 246].map(x => box(wood, x, 46, 8, 58) + box('#c07b45', x, 46, 2.5, 58)).join('') + box(wood, 60, 44, 200, 8) + box('#c07b45', 60, 44, 200, 2.5);

function workshop(c, open) {
  const dark = shadeHex(c, .82), wall = '#ffe6b5', trim = '#79442d';
  let art = box('#0002', 78, 97, 168, 5) + box(wall, 90, 46, 140, 54) + box('#e9bd84', 90, 94, 140, 6);
  for (let i = 0; i < 6; i++) art += box(wall, 96 + i * 11, 41 - i * 6, 128 - i * 22, 6.5);
  for (let i = 0; i < 7; i++) for (const x of [76 + i * 11, 244 - i * 11 - 13]) art += box(c, x, 42 - i * 6, 13, 9) + box('#fff4', x, 42 - i * 6, 13, 1.8) + box(dark, x, 48 - i * 6, 13, 3);
  art += box(c, 148, 3, 24, 7) + box('#fff4', 148, 3, 24, 1.8);
  for (const x of [98, 195]) art += box(trim, x - 2, 57, 31, 29) + box(open ? '#ffdb3d' : '#45abc5', x, 59, 27, 25) + box(open ? '#fff3a8' : '#8fd6e6', x + 2, 61, 9, 8) + box(trim, x + 12.5, 59, 2, 25) + box(trim, x, 70, 27, 2)
    + box('#b9703c', x - 4, 86, 35, 5) + [0, 11, 22].map(i => box('#5cb84c', x + i, 82, 6, 4) + box(['#ff8fb0', '#ffd23f', '#fff'][i / 11], x + 1 + i, 79, 4, 4)).join('');
  art += box(trim, 139, 60, 42, 40) + box(open ? '#ffe9a3' : '#a86a3f', 142, 63, 36, 37);
  if (open) art += box('#a86a3f', 142, 63, 9, 37) + box('#8c5230', 149, 63, 2, 37);
  else art += box('#8c5230', 159, 63, 2, 37) + box('#ffd23f', 154, 80, 3, 4) + box('#ffd23f', 163, 80, 3, 4);
  return art + `<g transform="translate(160 38) rotate(10)">${put(kite, -11.5, -14, 2.1, { A: c })}</g>`;
}

export function kiteScene(story, step, colour) {
  const rain = step === 'rain', main = colours[colour], fruit = story === 'juice', roof = story === 'roof' || fruit;
  const paper = step === 'tools' || step === 'make', count = { expect: 3, rain: 1, reuse: 2 }[step] ?? 4;
  let art = '';
  if (story === 'loft') art = tree(20, 84) + tree(278, 90, '#3f9a63') + workshop(main, !step) + stand('turtle', 28, 110, 40) + (step ? '' : put(key, 70, 90, 2.6)) + bloom(262, 106, '#ff8fb0') + bloom(240, 110, '#ffd23f');
  else if (roof) {
    art = tree(18, 84) + tree(290, 88, '#3f9a63') + posts + (['tax', 'pool', 'build'].includes(step) ? '' : awning(main));
    if (!fruit) art += box('#0002', 78, 102, 164, 4) + ['turtle', 'mimi', 'piglet', 'bunny'].map((id, i) => stand(id, 84 + i * 38, 104, 36)).join('');
    else {
      art += stand('mimi', 22, 104, 40) + stand('turtle', 258, 104, 34);
      for (let i = 0; i < 4; i++) art += step ? put(apple, 95 + i * 34, 65, 3, i % 2 ? { A: '#8fd04f', E: '#6fae38' } : { A: '#f0563b', E: '#c93a26' }) : put(juice, 95 + i * 34, 62, 3);
      art += box('#c98a54', 84, 88, 152, 5) + box('#e0ab70', 84, 88, 152, 1.8) + box(wood, 88, 93, 144, 13) + Array.from({ length: 6 }, (_, i) => box('#b9703c', 89 + i * 24, 94, 22, 11)).join('');
    }
  } else {
    if (paper) art += box('#8a5a35', 14, 13, 292, 1.8);
    for (let i = 0; i < count; i++) {
      const x = 33 + (i + (4 - count) / 2) * 75, y = 8 + i % 2 * 13, c = colours[(i + colour) % 4];
      art += paper ? sheet(x, 16, c) : flying(x + 14, y + 24, c, step ? -8 : 13, story === 'press' ? striped : story === 'stamp' ? starred : kite);
    }
    if (paper) art += box('#8c5230', 0, 92, 320, 24) + box('#c98a54', 0, 88, 320, 22) + box('#e0ab70', 0, 88, 320, 2) + put(scissors, 20, 80, 3.2) + ruler(56, 95);
    else if (story === 'press') art += stand('mimi', 10, 112, 40) + press(58, 112, main);
    else if (step === 'give' || story === 'stamp') art += stand('mimi', 10, 112, 40) + stand('turtle', 54, 112, 34);
    else art += stand('turtle', 8, 112, 34) + put(gift, 46, 90, 2.4) + [112, 187, 262].map(x => put(coin, x, 91, 2.5)).join('');
  }
  return `<svg viewBox="0 0 320 116" aria-hidden="true" style="width:100%;border-radius:14px"><g transform="scale(1.3334 1.381)">${sky(rain)}${land(rain)}${rain ? drops : ''}</g>${art}</svg>`;
}
