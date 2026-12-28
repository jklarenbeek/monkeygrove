// What a shop can buy, as it will stand in the room (business/furnish.js).
import { drawn } from './figures.js';

const oven = {
  palette: { s: '#5b6871', t: '#7d8d96', o: '#ffa53a', y: '#ffd451', c: '#d98d3b', l: '#f0c27a' },
  layers: [
    ...[0, 1, 2, 3, 4, 5].map(y => [...Array(6).fill('sssssssss'), y > 0 && y < 5 ? (y < 3 ? 'ssoyyyoss' : 'ssoooooss') : 'sssssssss']),
    Array(7).fill('ttttttttt'),
    ['.ss......', '.ss......', '', '....cccc.', '....cccc.'],
    ['.ss......', '.ss......', '', '....llll.', ''],
    ...Array(3).fill(['.ss......', '.ss......']),
  ],
};
const board = Array(4).fill('hhhhhhhhhhh');
const packs = colors => { const row = `.${colors[0].repeat(2)}.${colors[1].repeat(3)}.${colors[2].repeat(2)}.`; return ['wwwwwwwwwww', row, row, '']; };
const pantry = {
  palette: { w: '#9b5632', h: '#d89a55', r: '#e35437', g: '#86bd55', y: '#f2b84b', b: '#3f8fb5' },
  layers: ['ryg', 'gby', 'yrb'].flatMap(colors => [board, ...Array(3).fill(packs(colors))]).concat([board]),
};
const post = ['w.............w'];
const lights = {
  palette: { w: '#8c4b35', b: '#673625', y: '#fff0a0', o: '#ffd451', p: '#ff9fb8', r: '#d8434a' },
  layers: [...Array(6).fill(post), ['w.y..p...o..y.w'], ['w.y..pooo.o.y.w'.replace('ooo.', 'o.o.')], ['wrr.yy.rr.yy.rw'], ['bbbbbbbbbbbbbbb']],
};
const GEAR = { extra_oven: oven, bigger_pantry: pantry, bright_sign: lights };
export const gear = id => drawn('gear:' + id, () => GEAR[id]);
