// The plants of the flower garden as small drawings, for the beds and the bags of seed.
import { pixels } from '../screens/pixels.js';

const green = { G: '#3f9e4d', L: '#7fd05c' };
const art = {
  tulip: [{ ...green, P: '#f34e96', p: '#ff9cc6', d: '#c42f72' }, ['..P..PP..P..', '..PPPpPPPP..', '..PPpPPPPd..', '..PPpPPPPd..', '..PPPPPPPd..', '...PPPPPd...', '.....GG.....', '.L...GG...G.', '.LL..GG..GG.', '..LLGGGGGG..', '...LGGGGG...', '.....GG.....']],
  sunflower: [{ ...green, Y: '#ffd33e', y: '#f5a81c', B: '#7a4a22', b: '#a06a35' }, ['...Y.YY.Y...', '..YYYYYYYY..', '.YYyBBBByYY.', '..YBBbBBBY..', '.YYBbBBBBYY.', '.YYBBBBbBYY.', '..YyBBBByY..', '..YYYYYYYY..', '...Y.GG.Y...', '..L..GG.GG..', '..LLGGGGG...', '.....GG.....']],
  strawberry: [{ ...green, R: '#ed4056', W: '#ffe6a3', D: '#bd2740' }, ['....G.GG....', '..GGGGGGGG..', '..RGLGGLGR..', '.RRRRGGRRRR.', '.RWRRRRWRRD.', '.RRRRWRRRRD.', '.RRWRRRRWRD.', '..RRRRWRRD..', '..RWRRRRRD..', '...RRRWRD...', '....RRRD....', '.....RD.....']],
  blueberry: [{ ...green, B: '#596ad7', V: '#a3afff', D: '#3c4aa8' }, ['....GG......', '...GLLG.GG..', '..BBGGGLLG..', '.BVVBBGGG...', '.BVBBBBBBB..', '.BBBBBVVBBB.', '..BBBBVBBBBD', '...BBBBBBBBD', '..BVVBBBBBD.', '.BVBBBBDDD..', '.BBBBBD.....', '..BBBD......']],
  pumpkin: [{ ...green, O: '#f48a31', o: '#ffb869', D: '#cf6417' }, ['......GG....', '.....GG.....', '..OOOGGOOO..', '.OoOODOOOOO.', 'OoOODOODOOOD', 'OoOODOODOOOD', 'OoOODOODOOOD', 'OOOODOODOOOD', 'OOOODOODOODD', '.OOOODDOODD.', '..DDDDDDDD..']],
  lavender: [{ ...green, V: '#ab7bdf', v: '#d6b8f7', d: '#8656bf' }, ['..v...v..v..', '.vV..vV.vV..', '.VVd.VVdVVd.', '.vV..vV.vV..', '.VVd.VVdVVd.', '.vV..vV.vV..', '..Vd..Vd.Vd.', '..G...G..G..', '..G...G..G..', '..GG.GG.GG..', '...GGGGGG...', '....GLLG....']],
  apple: [{ ...green, R: '#e84e46', r: '#ff8f7d', D: '#2f7a43', T: '#8a5737' }, ['...GGGGGG...', '..GLLGGGGG..', '.GLLGGrRGGG.', '.GLGGGRRGGG.', 'GGrRGGGGGGGG', 'GGRRGGGrRGGG', 'GGGGGGGRRGGD', '.GGGrRGGGGD.', '..DGRRGGDD..', '.....TT.....', '.....TT.....', '....TTTT....']],
  carrot: [{ ...green, O: '#f79832', o: '#ffc27d', D: '#d9731b' }, ['..L...G..L..', '..GL..G.LG..', '...GL.GLG...', '....GGGG....', '...OOOOOO...', '...OoOOOD...', '...OoOODD...', '....OOOD....', '....OoOD....', '....OOD.....', '.....OD.....', '.....O......']],
  starflower: [{ ...green, Y: '#ffcc32', W: '#fff6c4' }, ['.....YY.....', '.....YY.....', '....YWWY....', 'YYYYYWWYYYYY', '.YYWWWWWWYY.', '..YYWWWWYY..', '..YYWWWWYY..', '.YYYYYYYYYY.', '.YYY.GG.YYY.', '.....GG.....', '..LLGGGG....', '.....GG.....']],
  peppermint: [{ L: '#8be8b8', M: '#13a779', m: '#0c7a5a' }, ['.....LL.....', '....LMML....', '..MMLMMLMM..', '.MLLMMMMLLM.', '..MMMmmMMM..', '....MmmM....', '..MMLMMLMM..', '.MLLMMMMLLM.', '..MMMmmMMM..', '.....mm.....', '.....mm.....', '.....mm.....']],
  sprout: [green, ['', '', '', '', '.LLG....GLL.', 'LLLLG..GLLLL', 'GLLLLGGLLLLG', '.GGLLGGLLGG.', '...GGGGGG...', '.....GG.....', '.....GG.....', '.....GG.....']],
};
const drawn = (id, ink) => `<svg viewBox="0 0 12 12" aria-hidden="true">${pixels(art[id][1], ink)}</svg>`;
export const plantArt = id => drawn(id, art[id][0]);
// A plant still to be won shows only its shape.
export const plantShadow = id => drawn(id, '#5d8391');
// A bed with as many plants as the sum counts, in one row or in two equal ones.
export const bed = (id, n) => `<div class="at-bed" style="--row:${n > 5 && n % 2 === 0 ? n / 2 : n}">${plantArt(id).repeat(n)}</div>`;
