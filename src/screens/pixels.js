// Small drawings written as rows of letters. Every letter is a colour, a point stays open.
// One path for each colour, with the blocks of a row joined, so they stay light.
export function pixels(rows, ink) {
  const paths = {};
  rows.forEach((row, y) => {
    for (const { 0: run, 1: c, index: x } of row.matchAll(/([A-Za-z])\1*/g)) paths[c] = (paths[c] || '') + `M${x} ${y}h${run.length}v1.04h-${run.length}Z`;
  });
  return Object.entries(paths).map(([c, d]) => `<path fill="${typeof ink === 'string' ? ink : ink[c]}" d="${d}"/>`).join('');
}
