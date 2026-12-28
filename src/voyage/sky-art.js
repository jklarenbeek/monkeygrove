// The things in the paper theatres of the star sea, in blocks like the rest of the island.
// Every row of letters is a row of blocks. `both` mirrors a half, whose last letter is the middle.
import { PROPS, getCreature } from '../models.js';
import { drawn } from '../screens/figures.js';
import { pixels } from '../screens/pixels.js';

const ink = {
  A: '#d9a55c', D: '#9c6a35', L: '#f3cf90', T: '#7a4a2b', K: '#33364f', N: '#1b2350', Y: '#ffdc62', O: '#f5a53c', W: '#ffffff', E: '#d8dff0', S: '#aebbd6',
  G: '#4fae5b', H: '#8ad873', F: '#2e7d50', R: '#e5484d', P: '#ff9db0', M: '#b83246', B: '#2f86c9', C: '#8fe3f0', V: '#4fbdd9', U: '#8a5bc7', J: '#c9a4f0', I: '#e9f6ff',
};
const both = rows => rows.map(r => r + [...r].slice(0, -1).reverse().join(''));
const put = (rows, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${pixels(rows, ink)}</g>`;
// In the middle, standing on the path.
const middle = (rows, k = 4) => put(rows, 180 - Math.max(...rows.map(r => r.length)) * k / 2, 106 - rows.length * k, k);

const spark = ['..Y', '..Y', 'YYWYY', '..Y', '..Y'], drop = ['.C', '.C', 'CWC', 'CCC', '.V'];
const puff = ['....WWW', '.WWWWWWWW', 'WWWWIWWWWWW', '.IWWWWIWWW', '...III'];
const coat = both(['........K', '.......KK', '.....LLLD', '...AALLDK', '..AAALLDT', '.AAAAALDT', '.AAAAAALT', 'AAADAAALT', 'AAADAAAAT', 'AAD.TTTTY', 'AAD.AAAAT', 'LLD.ADDDT', '....ANNNT', '....ANNNT', '...AANNNT', '...AAAAAT', '...DDDDDT']);
const tree = both(['......HHH', '....HHHHG', '...HHGHHH', '..HGGHHHG', '..GGHHGGG', '.GGGGHHGG', '.GFGGGGGH', '..FFGGFGG', '...FFFFGF', '.....FTTT', '......TDT', '......TTT', '......TTD', '.....TTTT', '....TT.TT']);
const book = both(['..WWWW...', 'BWWWWWWW.', 'BWSSSWWWE', 'BWWWWWWWE', 'BWSSSSWWE', 'BWWWWWWWE', 'BWSSSWWWE', 'BWWWWWWWE', 'BWWWWWWWE', 'BBBBBWWWE', '.BBBBBBBN']);
const train = ['..EEE', 'EEWWEE', '.EEE', '..KK........RRRRRRRRR', '..KK.........RRRRRRR', '.KKKK..YY....RYYRYYR', '..KK..YYYY...RYYRYYR', '.BBBBBBBBBBBBRYYRYYR', 'YBCCCCCCCCCCBRRRRRRR', 'YBBBBBBBBBBBBRRRRRRR', '.BBBBBBBBBBBBRMMMMMR', '.NNNNNNNNNNNNRRRRRRR', 'TTTTTTTTTTTTTTTTTTTTT', 'MM.KKK..KKK...KKKKK', 'MMMKEK..KEK...KKEKK', 'M..KKK..KKK...KKKKK'];
const reef = ['.........C', '....C....CV', '....CV..CCV....C', '...CCV..WCV....CV', '...WCV..WCVV..CCV', '.C.WCV..WCVV..WCV.C', '.CVWCCVCWCCV.CWCVCV', 'CCVWCCVCWCCVCCWCVCV', 'PPPPWCCPPWCCPPPWCPPP', '.MPPPPPPPPPPMPPPPPM', '..MMPPMPPPMMPPPMMM', '....MMMMMMMMMMM'];
const map = ['LLLLL.....LLLLL', 'LVVVLLLLLLLVVVLLLLL', 'LVGGVVLVVVLVVVVVVVL', 'LVGHGVLVVVLVVVGGVVL', 'LVVGGVLVRVLVVGHHGVL', 'LVVVRVLRVVLVVVGGVVL', 'LVVVVRLVVVLRVVVVVVL', 'LVVVVVLVVVLVRVMVMVL', 'LVGGVVLVGGLVVVVMVVL', 'LVVGVVLVVGLVVVMVMVL', 'LLLLVVLVVVLVVLLLLLL', '....LLLLLLLLL'];
const quill = ['..............JJ', '............JJUJ', '..........JJJUJJ', '.........JJJUJJ', '........JJJUJJJ', '.......JJJUJJJ', '......JJJUJJJ', '......JJUJJJ', '.....JJUJJJ', '.....JUJJJ', '....LUJJ', '...LL', '..LL', '..YBBBBB', '.BCCCCCCB', '.BNNNNNNB', '.BBBBBBBB'];
const bag = both(['.......RR', '......RR.', '....RRRRR', '...RRRRRR', '..RRPPRRR', '..RPRRRRR', '..RRRRRRR', 'MM.YYYYYY', 'MMRRRRRRR', 'MMRMMMMMM', 'MMRMPPPPP', 'MMRMPPPYY', 'MMRMPPPPP', '.MRMMMMMM', '..RRRRRRR', '..MMMMMMM']);
const sprout = ['..HHHHH.......HHHH', '.HHGGGHH....HHHGGHH', '.HGGGGGHH..HHGGGGH', '..FGGGGGH.HHGGGGF', '...FFGGGGGGGGFFF', '.....FFFFGFFFF', '.........G', '.........G', '.........F', '.....TTDTTTDT', '..TTDTTTTDTTTTT', '.TTTTTDTTTTTDTTTT', 'TTTDTTTTTTDTTTTTDTT'];
const square = ['Y', 'YY', 'YOY', 'YOOY', 'YO.OY', 'YO..OY', 'YO...OY', 'YO....OY', 'YO.....OY', 'YO......OY', 'YO.......OY', 'YOOOOOOOOOOY', 'YKYKYKYKYKYYY'];

const small = {
  moon: ['...YYYY', '.YYYY', '.YYY', 'YYY', 'YYY', '.YYY', '.YYYY..Y', '...YYYY'],
  needle: ['.......EE', '......E.E', '.....EEE', '....EE', '...EE.PP', '..EE.P..P', '.EE..P', 'EE....PP'],
  boat: ['....W', '....WR', '...WWRR', '..WWWRRR', '.WWWWRRRR', '....T', 'TTTTTTTTT', '.TDDDDDT'],
  whale: ['..C.C', '...C', '...C', '.BBBBB...B', 'BBBBBBB.BB', 'BKBBBBBBB', 'IIIIBBBB', '.IIIBBB'],
  frog: ['.HH...HH', 'HWK...WKH', 'HHHHHHHHH', 'HMMMMMMMH', '.HHHHHHH', 'GHHIIIHHG', 'GGH...HGG'],
  umbrella: ['....E', '..RRRRR', '.RRWWWRR', 'RRRWWWRRR', 'R.R.E.R.R', '....E', '....E', '..E.E', '..EEE'],
  feather: ['......JJ', '....JJUJ', '...JJUJJ', '..JJUJJ', '..JUJJ', '.LUJ', 'LL'],
  balloon: ['..RRRR', '.RPPRRR', '.RPRRRR', '.RRRRRR', '..RRRR', '...RR', '...E', '....E', '...E'],
  case: ['...KKK', '...K.K', 'DDDDDDDDD', 'AAYAAAYAA', 'AAAAAAAAA', 'AAYAAAYAA', 'DDDDDDDDD'],
  clock: ['..YYYYY', '.YWWKWWY', 'YWWWKWWWY', 'YWWWKWWWY', 'YWWWKKKWY', 'YWWWWWWWY', '.YWWWWWY', '..YYYYY', '.TT...TT'],
  shell: ['...PPP', '.PPWPWPP', 'PPWPPPWPP', 'PWPPWPPWP', 'PWPPWPPWP', '.PWPWPWP', '...PPP', '..MMMMM'],
  bubbles: ['..CCC', '.C...C', 'C.W...C.CC', 'C.....CC..C', '.C...C.C..C', '..CCC...CC', '.CC', 'C..C', '.CC'],
  flake: ['....I', '.I..I..I', '..I.I.I', '...III', 'IIIICIIII', '...III', '..I.I.I', '.I..I..I', '....I'],
  lantern: ['...Y', '..YYY', '.RRRRR', 'RROORRR', 'RYOORRM', 'RROORRM', '.RRRRM', '..YYY', '..Y.Y'],
  butterfly: ['UU.....UU', 'UJUK.KUJU', 'UJJUKUJJU', '.UJUKUJU', '..UUKUU', '.OJUKUJO', '.OOU.UOO'],
  star: ['....Y', '....Y', '...YYY', 'YYYYWYYYY', '.YYYYYYY', '..YYYYY', '..YYYYY', '.YY...YY'],
  scroll: ['LLLLLLLL', 'DLWWWWWLD', '.LWSSSWL', '.LWWWWWL', '.LWSSSWL', '.LWSSWWL', '.LWWWWWLD', '.LLLLLLLL'],
  candle: ['...Y', '..YOY', '..YOY', '...K', '..WWW', '..WEW', '..WWW', '..WWE', '.DDDDDD', '..DDD..D', '.......D'],
  book: ['BBBBBBBB', 'BCCCCCCB', 'BCYYYYCB', 'BCCCCCCB', 'BCCCCCCB', 'BBBBBBBB', 'WWWWWWWB', 'BBBBBBBB'],
  square: ['Y', 'YY', 'YOY', 'YO.Y', 'YO..Y', 'YO...Y', 'YOOOOOY', 'YYYYYYYY'],
  tube: ['......YB', '....BBYB', '..YBBBB', 'KBYBB', 'KB.T', '..TTT', '..T.T', '.T...T'],
  beads: ['TTTTTTTTT', 'TRR.EE.RT', 'TEEEEEEET', 'TB.EEBB.T', 'TEEEEEEET', 'TYYY.E.YT', 'TTTTTTTTT', 'T.......T'],
  die: ['WWWWWWWW', 'WKKWWKKW', 'WKKWWKKW', 'WWWWWWWW', 'WWWWWWWE', 'WKKWWKKE', 'WKKWWKKE', 'WWEEEEEE'],
};
// A small thing stands with its foot on the path.
export const aside = (id, x) => put(small[id], x - small[id][0].length * 1.5 - 4, 108 - small[id].length * 3, 3);

// The lighthouse of the coast sneezes a cloud, and the dragon is the one that lives on the island.
const prop = (id, model, x, y, size) => drawn(id, model).replace('class="figure"', `x="${x}" y="${y}" width="${size}" height="${size}"`);
export const heroes = [
  () => middle(coat) + put(spark, 205, 60, 2) + put(spark, 222, 44, 1.4) + put(spark, 146, 52, 1.4),
  () => prop('prop:lighthouse', () => PROPS.lighthouse, 137, 22, 86) + put(puff, 206, 38, 3.2) + put(puff, 246, 28, 1.6),
  () => middle(tree, 4.6) + [[132, 58], [150, 22], [214, 20], [228, 56], [122, 24], [240, 30]].map(([x, y]) => put(drop, x, y, 2.2)).join(''), // up, not down
  () => middle(book, 4.6) + put(spark, 150, 22, 2) + put(spark, 198, 14, 2.6) + put(small.feather, 172, 24, 2.2),
  () => middle(train, 4.2),
  () => middle(reef, 4.6),
  () => prop('dragon', () => getCreature('dragon')?.full, 142, 31, 76),
  () => middle(map, 4.6),
  () => middle(quill),
  () => middle(bag, 4.2),
  () => middle(sprout, 4.6) + put(spark, 208, 36, 1.8),
  () => middle(square, 5),
];
