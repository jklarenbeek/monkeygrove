// Chords, the notes a guitarist would pick for them, and the scale a soloist would use over them.
export const random = seed => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const pc = n => ((n % 12) + 12) % 12;
export const names = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const kinds = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  7: [4, 7, 10, 0],
  6: [4, 7, 9, 14],
  maj7: [4, 7, 11, 14],
  m7: [3, 7, 10, 14],
  m6: [0, 3, 7, 9],
  9: [4, 7, 10, 14],
  13: [4, 9, 10, 14],
  '7b9': [4, 7, 10, 13],
  m7b5: [0, 3, 6, 10],
};
const read = name => {
  const [, root, kind] = /^([A-G]b?)(.*)$/.exec(name);
  if (!kinds[kind]) throw Error('Unknown chord ' + name);
  return [names.indexOf(root), kind];
};
export const shift = (bar, by) =>
  bar
    .split(' ')
    .map(c => {
      const [r, k] = read(c);
      return names[pc(r + by)] + k;
    })
    .join(' ');
export function chord(name, key, minor) {
  const [root, kind] = read(name),
    tones = [...new Set([0, ...kinds[kind]].map(x => pc(root + x)))];
  const scale = new Set((minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map(x => pc(key + x)));
  // A raised third replaces the note below it, any other new note the one above it.
  for (const t of tones)
    if (!scale.has(t)) {
      const side = t === pc(root + 4) ? -1 : 1,
        near = [pc(t + side), pc(t - side)].find(x => scale.has(x) && !tones.includes(x));
      scale.delete(near);
      scale.add(t);
    }
  return {
    name,
    root,
    tones,
    scale: [...scale],
    voices: kinds[kind].map(x => pc(root + x)),
    bass: root < 4 ? root + 36 : root + (root < 11 ? 36 : 24),
    third: pc(root + (kind[0] === 'm' && kind !== 'maj7' ? 3 : 4)),
  };
}
// Move the hand as little as possible from one chord to the next.
export function voice({ voices }, last) {
  let best,
    low = 1e9;
  for (let turn = 0; turn < voices.length; turn++)
    for (let base = 53; base < 65; base++) {
      if (pc(base) !== voices[turn]) continue;
      const hand = [base],
        order = [...voices.slice(turn + 1), ...voices.slice(0, turn), ...(voices.length < 4 ? [voices[turn]] : [])].sort(
          (a, b) => pc(a - base || 12) - pc(b - base || 12),
        );
      if (voices.length < 4) order.push(order.shift());
      for (const v of order) {
        let n = hand.at(-1) + 1;
        while (pc(n) !== v) n++;
        hand.push(n);
      }
      const middle = hand.reduce((a, b) => a + b) / hand.length,
        cost = Math.abs(middle - 62.5) * 2 + (last ? hand.reduce((a, n, i) => a + Math.abs(n - last[i]), 0) : 0) + (hand.at(-1) > 74 ? 20 : 0);
      if (cost < low) {
        low = cost;
        best = hand;
      }
    }
  return best;
}
