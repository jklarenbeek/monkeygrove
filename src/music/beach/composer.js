// Writes a new song from a number. The same number always gives the same song.
import { song } from './songs.js';
import { chord, random, shift, pc } from './theory.js';

// Everything is thought out in C or A minor and moved to its own key afterwards.
const roads = {
  jazz: [
    [
      'Cmaj7|Am7|Dm7|G13|Em7|A7b9|Dm7 G13|C6',
      'Cmaj7|C6|Dm7|G13|Cmaj7|A7b9|Dm7 G13|C6',
      'Cmaj7|Fmaj7|Em7|A7b9|Dm7|G13|Dm7 G13|C6',
      'Dm7|G13|Cmaj7|Am7|Dm7|G13|Dm7 G13|C6',
    ],
    ['Fmaj7|Fm6|Em7|A7b9|Dm7|Fm6|Dm7|G13', 'Am7|D9|Gmaj7|Em7|Am7|D9|Dm7|G13', 'Fmaj7|G13|Em7|Am7|Dm7|D9|Dm7|G13'],
  ],
  sunny: [
    ['C|F|C|G7|C|F|G7|C', 'C|Am|F|G7|C|Am|F G7|C', 'C|C|G7|G7|F|F|G7|C', 'C|Em|F|C|F|C|G7|C'],
    ['F|C|G7|C|F|C|D7|G7', 'Am|F|C|G7|Am|F|G7|G7', 'Dm|G7|Em|Am|Dm|G7|C|G7'],
  ],
  minor: [
    ['Am|G|F|E7|Am|G|F E7|Am', 'Am|Dm|Am|E7|Am|Dm|E7|Am', 'Am|F|Dm|E7|Am|F|Dm E7|Am', 'Am7|Dm7|G9|Cmaj7|Fmaj7|Bm7b5|E7|Am'],
    ['Dm7|G9|Cmaj7|Fmaj7|Dm7|Bm7b5|E7|E7', 'Fmaj7|G9|Cmaj7|Am7|Fmaj7|Dm7|E7|E7', 'C|G|Am|E7|F|C|Dm|E7'],
  ],
};
const styles = {
  bossa: [['jazz', 'minor'], 120, 138, ['pan', 'flute', 'marimba', 'guitar']],
  calypso: [['sunny'], 176, 200, ['pan', 'trumpet', 'marimba', 'flute']],
  soca: [['sunny', 'minor'], 206, 224, ['trumpet', 'pan', 'melodica']],
  reggae: [['sunny', 'minor'], 134, 150, ['melodica', 'pan', 'trumpet', 'flute']],
  bolero: [['minor', 'jazz'], 94, 108, ['guitar', 'flute', 'trumpet', 'marimba']],
  beguine: [['jazz'], 114, 130, ['marimba', 'flute', 'pan']],
  cha: [['minor', 'sunny'], 116, 130, ['trumpet', 'flute', 'marimba', 'pan']],
  ska: [['sunny'], 144, 160, ['melodica', 'trumpet', 'pan']],
  mambo: [['minor'], 176, 194, ['trumpet', 'flute', 'marimba']],
  zouk: [['jazz', 'minor'], 92, 106, ['flute', 'guitar', 'marimba']],
  merengue: [['sunny'], 132, 148, ['marimba', 'trumpet', 'pan']],
  swing: [['jazz'], 116, 136, ['pan', 'melodica', 'trumpet', 'guitar']],
};
// Where the notes of a phrase fall. The first half of each list asks, the second answers.
const asks = {
  slow: [
    [0, 4, 6],
    [0, 3, 4],
    [0, 2, 4],
    [2, 4, 6],
    [0, 3, 6],
  ],
  quick: [
    [0, 3, 6],
    [0, 2, 3, 6],
    [1, 2, 4, 6],
    [0, 1, 3, 6],
    [2, 3, 5, 6],
    [0, 2, 4, 5, 7],
  ],
};
const answers = {
  slow: [[0, 4], [0, 3], [0]],
  quick: [
    [0, 3],
    [0, 3, 4],
    [1, 3],
    [0, 2, 4],
  ],
};
const words = [
  ['Sleepy', 'Salty', 'Dancing', 'Golden', 'Barefoot', 'Breezy', 'Lucky', 'Coral', 'Laughing', 'Midnight', 'Sandy', 'Sugar'],
  ['Pelican', 'Papaya', 'Lagoon', 'Turtle', 'Lantern', 'Parrot', 'Harbour', 'Sail', 'Gecko', 'Ginger', 'Palm', 'Seahorse'],
  { bossa: 'Bossa', calypso: 'Calypso', soca: 'Jump-up', reggae: 'Sway', bolero: 'Serenade', beguine: 'Beguine', cha: 'Cha-Cha', ska: 'Ska', mambo: 'Mambo', zouk: 'Zouk', merengue: 'Merengue', swing: 'Swing' },
];

export function compose(seed, want) {
  const rnd = random(seed * 7919 + 13),
    pick = a => a[Math.floor(rnd() * a.length)],
    name = `${pick(words[0])} ${pick(words[1])}`,
    style = want || pick(Object.keys(styles));
  const [kinds, slow, fast, band] = styles[style],
    kind = pick(kinds),
    minor = kind === 'minor',
    bpm = Math.round(slow + rnd() * (fast - slow)),
    pace = style === 'bolero' || style === 'zouk' ? 'slow' : 'quick';
  const home = minor ? 9 : 0,
    one = pick(band),
    two = pick(band.filter(x => x !== one)),
    read = c => chord(c, home, minor),
    move = Math.floor(rnd() * 10) - 4;

  // One short idea, asked twice and answered twice; the second time round it starts somewhere else.
  function phrase(road, bridge) {
    const chords = pick(road),
      ask = pick(asks[pace]),
      ask2 = rnd() < 0.65 ? ask : pick(asks[pace]),
      answer = pick(answers[pace]),
      curve = pick([
        [1, 1, -1, 1, -1],
        [1, -1, 1, 1, -1],
        [-1, 1, 1, -1, 1],
        [1, 1, 1, -1, -1],
      ]);
    let at = bridge ? 79 : 72;
    const low = bridge ? 70 : 66,
      high = bridge ? 84 : 80;
    const line = chords.split('|').map((names, b) => {
      const parts = names.split(' ').map(read),
        end = b === 7,
        on = end ? [0] : b % 4 === 3 ? answer : b % 2 ? answer.concat(b === 5 || pace === 'quick' ? [6] : []) : b === 4 ? ask : ask2,
        row = Array(8).fill(-1);
      on.forEach((x, j) => {
        const c = parts[x > 3 ? parts.length - 1 : 0],
          strong = x === 0 || x === 4 || j === on.length - 1,
          set = strong ? c.tones : c.scale,
          dir = at > high - 4 ? -1 : at < low + 3 ? 1 : curve[j % 5] * (b % 4 === 2 ? -1 : 1),
          want = at + dir * (strong ? 3 : 2);
        let best = at,
          cost = 99;
        for (let n = low; n <= high; n++)
          if (set.includes(pc(n))) {
            const v = Math.abs(n - want) + (n === at ? 1.5 : 0);
            if (v < cost) {
              cost = v;
              best = n;
            }
          }
        if (end && !bridge) {
          best = home + 60;
          while (Math.abs(best - at) > 6) best += 12;
          if (best > high) best -= 12;
        }
        at = best;
        row[x] = at;
        for (let h = x + 1; h < (on[j + 1] ?? (end ? 6 : b % 4 === 3 ? Math.min(7, x + 4) : 8)); h++) row[h] = 0;
      });
      return row;
    });
    return [chords, line];
  }
  const raise = ([chords, line]) => [
      chords
        .split('|')
        .map(x => shift(x, move))
        .join('|'),
      line.map(r => r.map(n => (n > 0 ? n + move : n))),
    ],
    intro = minor ? pick(['Am|Dm|E7|Am', 'Am|F|Dm|E7']) : kind === 'jazz' ? 'Cmaj7|Am7|Dm7|G13' : pick(['C|F|G7|C', 'C|Am|F|G7']);
  return song(
    'new' + seed,
    `${name} ${words[2][style]}`,
    style,
    pc(home + move),
    +minor,
    bpm,
    [one, two],
    intro
      .split('|')
      .map(x => shift(x, move))
      .join('|'),
    'AABA',
    { A: raise(phrase(roads[kind][0])), B: raise(phrase(roads[kind][1], true)) },
    { seed },
  );
}
