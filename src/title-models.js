// The parrot and the tub of the Crab King, as blocks: they fly behind the title (flight.js, chase.js) and
// in the pictures above the first questions (atlas/arrive-art.js), which are drawn without three.js.
const palette = { R: '#f2483c', D: '#c9302f', Y: '#ffc83a', G: '#35b86b', B: '#2c86e0', N: '#1f5fb8', W: '#fff4e6', E: '#2e2433', K: '#4a3f4c', O: '#ffb02e' };
export const body = { palette, layers: [
  ['.....', '.....', '.RRR.', '.RRR.', '.RRR.', '.RRR.', '..R..'],
  ['..D..', '.RRR.', 'RRRRR', 'RRRRR', 'RRRRR', 'RRRRR', '.RRR.'],
  ['..D..', '.DDD.', '.RRR.', '.RRR.', '.RRR.', '.RRR.', '.RRR.'],
] };
export const head = { palette, layers: [
  ['.....', '.WWW.', '.WWW.', '.....', '.....'],
  ['.RRR.', 'RWWWR', '.WWW.', '..K..', '..K..'],
  ['.RRR.', 'RRRRR', '.EWE.', '..O..', '..O..'],
  ['.RRR.', '.RRR.', '.RRR.', '.....', '.....'],
  ['..D..', '..R..', '.....', '.....', '.....'],
] };
export const tail = { palette, layers: [['..N..', '.BNB.', '.BRB.', '.BRB.', '.RRR.', '.RRR.', '.RDR.', '.RDR.', '..D..']] };
// Wings from the shoulder outwards: red cover, yellow band, blue flight feathers.
export const arm = { palette, layers: [['BBBBBB', 'BBBBBB', 'GGGGGG', 'YYYYYY', 'RRRRRR', 'RRRRR.']] };
export const hand = { palette, layers: [['N.N.N..', 'NBNBNBN', 'BBBBBB.', 'GGGGG..', 'YYYY...', 'RR.....']] };
export const mirror = ({ layers }) => ({ palette, layers: layers.map(l => l.map(r => [...r].reverse().join(''))) });

// What the Crab King flies in, and what he carries.
const wood = { W: '#b4773f', w: '#8f5a2c', B: '#f2b53a' };
const ring = (a, b = a) => ['..' + a.repeat(5) + '..', '.' + b.repeat(7) + '.', ...Array(5).fill(a.repeat(9)), '.' + b.repeat(7) + '.', '..' + a.repeat(5) + '..'];
export const tub = { palette: wood, layers: [ring('w'), ring('W', 'w'), ring('B')] };
export const pole = { palette: { w: '#8f5a2c' }, layers: Array(10).fill(['w']) };
export const rotor = { palette: { R: '#ff6b5e', W: '#fff4e6', B: '#f2b53a' }, layers: [
  ['.....RRR.....', '.....WWW.....', '.....RRR.....', '......W......', '......W......', 'RWR...B...RWR', 'RWRWWBBBWWRWR', 'RWR...B...RWR', '......W......', '......W......', '.....RRR.....', '.....WWW.....', '.....RRR.....'],
] };
const cloth = { S: '#d8b98a', s: '#b9966a', r: '#c4453c' };
export const sack = { palette: cloth, layers: [
  ['..sss..', '.sssss.', 'sssssss', 'sssssss', 'sssssss', '.sssss.', '..sss..'],
  ...Array(4).fill(['.SSSSS.', 'SSSSSSS', 'SSSSSSS', 'SSSSSSS', 'SSSSSSS', 'SSSSSSS', '.SSSSS.']),
  ['.......', '..SSS..', '.SSSSS.', '.SSSSS.', '.SSSSS.', '..SSS..', '.......'],
  ['.......', '.......', '..rrr..', '..rrr..', '..rrr..', '.......', '.......'],
  ['.......', '..S.S..', '.S...S.', '.......', '.S...S.', '..S.S..', '.......'],
] };
