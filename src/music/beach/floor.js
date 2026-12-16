// Eight steps for four players: what the dance floor of the Crab Club shows, and what a child lays on it.
// A beat is four numbers. Bit x of a number says whether that player strikes on step x.
import { grooves } from './grooves.js';
import { voice, pc } from './theory.js';

export const players = ['drum', 'bell', 'bass', 'guitar'];
const seat = { kick: 0, low: 0, high: 0, snare: 0, bell: 1, rim: 1, scrape: 1, bass: 2, guitar: 3, organ: 3 };
// Which row of the floor a note belongs to, or -1 for the melody, the shakers and the soft chimes.
export const rowOf = e => (e.air || (e.who === 'bell' && e.n) ? -1 : (seat[e.who] ?? -1));
// Which slider of the mixing panel moves it.
export const groupOf = e => (e.air ? 'tune' : e.who === 'bass' ? 'bass' : ['guitar', 'organ'].includes(e.who) || (e.who === 'bell' && e.n) ? 'guitar' : 'drum');

export const has = (beat, row, x) => ((beat[row] >> x) & 1) === 1;
export const bits = steps => steps.reduce((n, x) => n | (1 << x), 0);
export const steps = mask => [0, 1, 2, 3, 4, 5, 6, 7].filter(x => (mask >> x) & 1);

// What the band really plays in this bar, as a beat.
export function shown({ notes }) {
  const beat = [0, 0, 0, 0];
  for (const e of notes) {
    const row = rowOf(e);
    if (row >= 0) beat[row] |= 1 << Math.min(7, Math.round(e.at));
  }
  return beat;
}

// Every note the floor could ask for in this bar, with its `row` and step `x`. Bass and guitar follow
// the chords of the song, so whatever a child lays down fits the melody.
export function lay({ song, chords }, last) {
  if (!chords) return [];
  const { swing } = grooves[song.style],
    out = [];
  let hand = last;
  chords.forEach((c, half) => {
    hand = song.shapes?.[c.name] ?? voice(c, hand);
    const from = half * 4,
      to = half === chords.length - 1 ? 8 : 4;
    let fifth = c.bass;
    while (pc(fifth) !== pc(c.root + (c.tones.includes(pc(c.root + 6)) ? 6 : 7))) fifth++;
    if (fifth > 50) fifth -= 12;
    for (let x = from; x < to; x++) {
      const add = (row, who, n, d, v, late = 0) => out.push({ row, x, who, at: x + (x % 2 ? swing : 0) + late, n, d, v });
      const strong = x % 4 ? 0.82 : 1;
      add(0, 'kick', 0, 0, strong);
      add(0, x % 2 ? 'high' : 'low', 0, 0, 0.55 * strong);
      add(1, 'bell', 0, 0, 0.8 * strong);
      add(1, 'rim', 0, 0, 0.5);
      add(2, 'bass', x === from || x % 2 ? c.bass : fifth, 1.5, 0.34);
      hand.forEach((n, j) => add(3, 'guitar', n < 60 ? n + 12 : n, 0.9, 0.24 * (1 - j * 0.06), j * 0.035));
    }
  });
  return out;
}

// The place in a bar, in steps, `t` seconds after it began. The tempo may slide within the bar.
export function stepAt({ from, to }, t) {
  const bend = (to - from) / 16;
  return Math.abs(bend) < 1e-6 ? t / from : (-from + Math.sqrt(Math.max(0, from * from + 4 * bend * t))) / (2 * bend);
}
