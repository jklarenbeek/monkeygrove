// The signs on the cards of the map, in blocks, so that they look the same on every device.
import { pixels } from '../screens/pixels.js';

const ink = {
  K: '#2b3350', E: '#d5deee', W: '#ffffff', S: '#93a3c2', Y: '#ffd84f', O: '#f39a34', R: '#e5484d', M: '#a92c40', P: '#ff9dbb', T: '#7a4a2b', A: '#c98a4e', L: '#f6d79c',
  G: '#3f9e52', H: '#83d16c', F: '#2a7549', B: '#2f7fc6', C: '#8fdcf2', N: '#1d3f7d', V: '#8a5bc7', J: '#c7a2f2',
};
const art = {
  film: ['KKKKKKKKKKKKK', 'KWWKKWWKKWWKK', 'KKWWKKWWKKWWK', 'KKKKKKKKKKKKK', 'KEEEEEEEEEEEK', 'KEEEEYEEEEEEK', 'KEEEEYYYEEEEK', 'KEEEEYYYYYEEK', 'KEEEEYYYEEEEK', 'KEEEEYEEEEEEK', 'KEEEEEEEEEEEK', 'KKKKKKKKKKKKK'],
  clock: ['....TTTTT', '..TTYYYYYTT', '.TYYWWKWWYYT', '.TYWWWKWWWYT', 'TYWWWWKWWWWYT', 'TYKWWWKKKWKYT', 'TYWWWWWWWWWYT', '.TYWWWWWWWYT', '.TYYWWKWWYYT', '..TTYYYYYTT', '..TTTTTTTTT', '.TT.......TT'],
  songs: ['.......BBBB', '.......BBBBBB', '.......B....B', 'SSSSSSSBSSSSB', '.......B....B', 'SSSSSSSBSSSSB', '....BBBB.BBBB', 'SSSBBBBBSBBBB', '...BBBB..BBB', 'SSSSSSSSSSSSS'],
  voice: ['....VVVVVVVV', '....VVVVVVVV', '....VJJJJJJV', '....V......V', '....V......V', '....V......V', '....V......V', '..VVV....VVV', '.VVVV...VVVV', '.VJVV...VJVV', '..VV.....VV'],
  book: ['.WWWW...WWWW', 'BWWWWWEWWWWWB', 'BWSSSWEWSSSWB', 'BWWWWWEWWWWWB', 'BWSSSWEWSSWWB', 'BWWWWWEWWWWWB', 'BWSSWWEWSSSWB', 'BWWWWWEWWWWWB', 'BBBBWWEWWBBBB', '....BBBBB'],
  star: ['NNNNNNNNNNNN', 'NNNNNNNNNNON', 'NYNNNNNNNOON', 'NNNNNNNNOONN', 'NNNNYNNOONNN', 'NNNNYNOONNNN', 'NNNYYYONNNNN', 'NYYYYYYYNNYN', 'NNYYYYYNNNNN', 'NNYYYYYNNNNN', 'NYYNNNYYNNNN', 'NNNNNNNNNNNN'],
  gold: ['.....YY', '.....YY', '....YYYY', '....YYYY', 'YYYYYWWYYYYY', '.YYYYWYYYYY', '..YYYYYYYY', '...YYYYYY', '...YYYYYO', '..YYYYYYYO', '..YYO..OYO', '..O......O'],
  beach: ['...HHH.HHH', '..HGGHHHGGH', '.HG.GHTHG.GH', '.H.HGTTGH..H', '...G.TT.G', '.....TT....R', '.....TT...RR', '....TT....RP', '....TT..LLLLL', '.LLLTTLLLLLLL', 'CCCLLLLLLLCCC', 'BCCBBCCCBBCCB'],
  tulip: ['...P.P.P', '..PPPPPPP', '..PRPPPRP', '..PRPPPRP', '...PPPPP', '....PPP', '.G...G...G', '.GG..G..GG', '..GG.G.GG', '...GGGGG', '..TTTTTTT', '.TTTTTTTTT'],
  shirt: ['...BB...BB', '..BBBWWWBBB', '.BBBBBBBBBBB', 'BBBBBBYBBBBBB', 'BBBBBBYBBBBBB', 'BB.BYYYYYB.BB', '...BBYYYBB', '...BBYBYBB', '...BBBBBBB', '...BBBBBBB', '...NNNNNNN'],
  crane: ['...O', '..OOO', 'KOOOOOOOOOOO', 'K.OYO.....E', '..OYO.....E', '..OOO.....E', '..OYO....RRR', '..OYO....RRR', '..OOO', '..OYO', '.KKKKK', 'KKKKKKK'],
  lantern: ['.....K', '....KKK', '..RRRRRRR', '.RROORRRRM', 'RROYORROORM', 'RROYORROYRM', 'RROYORROYRM', 'RROOORROORM', '.RROORRRRM', '..RRRRRMM', '....KKK', '....Y.Y'],
  steps: ['.......T.T', '......T.T.T', '.......TTT', '......TTTTT', '......TTTTT', '.T.T...TTT', 'T.T.T', '.TTT', 'TTTTT', 'TTTTT', '.TTT'],
  tractor: ['....GGGGGG', '....GCCGCG...', '....GCCGCG.K', '....GCCGCG.K', '.GGGGGGGGGGGGG', '.GHHHGGGGHHHGY', '.KKKKGGGGGGGGG', 'KKKKKKGGGGKKK', 'KKYYKKGGGKKYKK', 'KKYYKKKKKKYYYK', 'KKKKKK...KKYKK', '.KKKK.....KKK'],
  house: ['.....R', '....RRR..MM', '...RRRRR.MM', '..RRRRRRRMM', '.RRRRRRRRRR', 'RRRRRRRRRRRR', '.LLLLLLLLLL', '.LCCLTTLCCL', '.LCCLTTLCCL', '.LLLLTTLLLL', 'HLLLLTTLLLLH', 'GGGGGGGGGGGGG'],
  compass: ['....OOOO', '..OOWWWWOO', '.OWWWWWWRWO', '.OWWWWWRRWO', 'OWWWWWRRWWWO', 'OWWWWKRWWWWO', 'OWWWWBKWWWWO', 'OWWWBBWWWWWO', '.OWBBWWWWWO', '.OWBWWWWWWO', '..OOWWWWOO', '....OOOO'],
  island: ['....HHH.HHH', '...HGGHHHGGH', '..HG.GHTHG.H', '..H.HGTTGH', '....G.TT', '......TT', '.....TT', '.....TT', '...HHTTHHH', '..HHHHHHHHH', '.LLLLLLLLLLL', 'BBCCBBBCCBBB'],
  scope: ['........YBB', '......BBBBB', '....BBBBCBB', '..YBBCCBB', 'KKBBCBB', 'KBBBB', '.KB.T', '....TT', '...TTT', '...T.TT', '..TT..T', '..T...TT', '.TT....T'],
  mind: ['...PPP.PPP', '..PPRPPPRPP', '.PPRPPRPPRPP', '.PRPPPRPPPRP', 'PPPPRPRPRPPPP', 'PRRPPRRRPPRRP', 'PPPPPPRPPPPPP', '.PPRPPRPPRPP', '.PPPRPRPRPPP', '..PPPPRPPPP', '....PPRPP', '......M'],
};
export function sign(id) {
  const w = Math.max(...art[id].map(row => row.length)), h = art[id].length, size = Math.max(w, h);
  return `<svg viewBox="${(w - size) / 2} ${(h - size) / 2} ${size} ${size}" aria-hidden="true">${pixels(art[id], ink)}</svg>`;
}
export const signs = Object.keys(art);
