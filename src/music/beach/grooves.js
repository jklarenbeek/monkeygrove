// Each rhythm is two bars long, split by "|". A digit is how hard a step is played, a dot is silence.
// Sixteen characters in a bar are half steps. Bass notes are [step, which note, length, level]:
// r root, 3 third, f fifth, o octave, n a step into the next chord, a the next root early.
// `more` joins in on the bridge and the solos; `fill` announces a new part.
export const grooves = {
  bossa: {
    swing: 0.07,
    comp: { who: 'guitar', hits: '7..7..7.|..7..7..', len: 1.8, push: 0.7 },
    bass: [
      [
        [0, 'r', 2.7, 9],
        [3, 'f', 0.9, 7],
        [4, 'f', 2.6, 8],
        [7, 'r', 0.8, 6],
      ],
      [
        [0, 'r', 2.7, 9],
        [3, 'f', 0.9, 7],
        [4, 'f', 2.6, 8],
        [7, 'n', 0.8, 6],
      ],
    ],
    drums: { rim: '6..6..6.|..6..6..', kick: '9..48..4|9..48..4', shaker: '4131613141316131|4131613141316131' },
    more: { low: '..5...5.|..5...5.', high: '.......4|.....4.4' },
    pad: 1,
  },
  calypso: {
    swing: 0,
    comp: { who: 'guitar', hits: '7.46.465|7.46.465', len: 0.8 },
    bass: [
      [
        [0, 'r', 2.4, 9],
        [3, 'f', 0.9, 7],
        [6, 'o', 1.4, 7],
      ],
      [
        [0, 'r', 2.4, 9],
        [4, 'f', 1.6, 8],
        [6, 'n', 1.4, 6],
      ],
    ],
    drums: { kick: '8...7...|8...7...', rim: '...5..5.|...5..5.', shaker: '42624262|42624262', bell: '3..3.3..|3..3.3..' },
    more: { low: '5.....5.|5.....5.', high: '..45...4|..45.4.4' },
  },
  soca: {
    swing: 0,
    comp: { who: 'guitar', hits: '..8..87.|..8..87.', len: 0.7, up: 12 },
    bass: [
      [
        [0, 'r', 1.3, 9],
        [3, 'r', 1, 7],
        [6, 'o', 0.9, 7],
      ],
      [
        [0, 'r', 1.3, 9],
        [3, 'f', 1, 7],
        [6, 'f', 0.9, 7],
        [7, 'n', 0.8, 6],
      ],
    ],
    drums: { kick: '8...8...|8...8...', snare: '...5..5.|...5..5.', shaker: '4262426.|42624262' },
    more: { bell: '4.4.44.4|4.4.44.4', high: '..4..4..|..4..444' },
  },
  reggae: {
    swing: 0.14,
    comp: { who: 'guitar', hits: '..9...9.|..9...9.', len: 0.7, up: 12 },
    second: { who: 'organ', hits: '.45..45.|.45..45.', len: 0.4 },
    bass: [
      [
        [0, 'r', 1.7, 9],
        [3, '3', 0.8, 6],
        [4, 'f', 1.6, 8],
        [6, 'r', 1.4, 7],
      ],
      [
        [2, 'r', 1.4, 8],
        [4, 'f', 1, 8],
        [5, '3', 0.8, 6],
        [6, 'r', 1.2, 7],
      ],
    ],
    drums: { kick: '....9...|....9...', rim: '....7...|....7..2', shaker: '42524252|42524252' },
    more: { low: '......4.|......4.', high: '.......3|.....4.4' },
  },
  bolero: {
    swing: 0.03,
    comp: { who: 'guitar', hits: '6.556.55|6.556.55', len: 2.4, arp: [0, 0, 2, 3, 1, 0, 2, 3] },
    bass: [
      [
        [0, 'r', 3.6, 9],
        [4, 'f', 1.8, 7],
        [6, 'f', 1.7, 6],
      ],
      [
        [0, 'r', 3.6, 9],
        [4, 'f', 1.8, 7],
        [6, 'n', 1.7, 6],
      ],
    ],
    drums: { shaker: '52434243|52434243', high: '6454645.|6454645.', low: '......8.|......8.' },
    more: { rim: '4..4..4.|..4.4...' },
    pad: 1,
  },
  beguine: {
    swing: 0,
    comp: { who: 'guitar', hits: '47.65.5.|47.65.5.', len: 1 },
    bass: [
      [
        [0, 'r', 2.6, 9],
        [4, 'f', 1.6, 8],
        [6, 'o', 1.4, 6],
      ],
      [
        [0, 'r', 2.6, 9],
        [4, 'f', 1.6, 8],
        [6, 'n', 1.4, 6],
      ],
    ],
    drums: { kick: '7...6...|7...6...', rim: '.5.5..4.|.5.5..4.', shaker: '43424342|43424342' },
    more: { low: '5...5...|5...5.5.', high: '.4.4....|.4.4...4' },
    pad: 1,
  },
  cha: {
    swing: 0,
    comp: { who: 'organ', hits: '6.5.65.5|.65.65.5', len: 0.7, arp: [0, 3, 2, 1, 3, 0, 2, 3] },
    bass: [
      [
        [0, 'r', 2, 9],
        [3, 'f', 2.4, 7],
        [6, 'a', 2, 8],
      ],
      [
        [3, 'f', 2.4, 7],
        [6, 'a', 2, 8],
      ],
    ],
    drums: { scrape: '7.457.45|7.457.45', bell: '8.6.8.6.|8.6.8.6.', kick: '9...5...|9...5...' },
    more: { low: '......78|......78', high: '..7.....|..7.....', snare: '........|.......4' },
  },
};
// The way into a new part, shared by all rhythms.
export const fill = { snare: '........5.4.5.67', high: '....5.6.........', low: '......5...5.....' };
