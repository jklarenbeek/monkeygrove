// Numbers built of golden blocks: they fall behind the title (chase.js) and jump out of the star blocks (blocks.js).
const FONT = [
  ['###', '#.#', '#.#', '#.#', '###'], ['.#.', '##.', '.#.', '.#.', '###'], ['###', '..#', '###', '#..', '###'],
  ['###', '..#', '###', '..#', '###'], ['#.#', '#.#', '###', '..#', '..#'], ['###', '#..', '###', '..#', '###'],
  ['###', '#..', '###', '#.#', '###'], ['###', '..#', '..#', '.#.', '.#.'], ['###', '#.#', '###', '#.#', '###'],
  ['###', '#.#', '###', '..#', '###'],
];
const inks = { Y: '#ffd23f', O: '#e8902a', D: '#5a2c10' };
const written = n => [0, 1, 2, 3, 4].map(r => [...String(n)].map(d => FONT[d][r]).join('.'));
export function figure(n) {
  const rows = written(n);
  // Two blocks deep, a darker one behind, from the lowest row up.
  return { palette: inks, layers: rows.reverse().map(r => [r.replaceAll('#', 'O'), r.replaceAll('#', 'Y')]) };
}
// The same with a dark rim around it, to be read on snow and on sand.
export function rimmed(n) {
  const rows = written(n), wide = rows[0].length + 2, on = (x, y) => rows[y - 1]?.[x - 1] === '#';
  const each = pick => Array.from({ length: wide }, (_, x) => x).map(pick).join('');
  return { palette: inks, layers: Array.from({ length: 7 }, (_, i) => 6 - i).map(y => [
    each(x => ([-1, 0, 1].some(a => [-1, 0, 1].some(b => on(x + a, y + b))) ? 'D' : '.')), each(x => (on(x, y) ? 'Y' : '.'))]) };
}
