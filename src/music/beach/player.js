// Turns a song into notes. No sound is made here, so every song can be checked without a speaker.
// player(song).bar(k) lists what everyone plays in bar k: { at, who, n, d, v }, at and d in steps of an eighth note.
// `air` marks the melody and everything that sings along with it.
import { chord, voice, random, pc } from './theory.js';
import { grooves, fill } from './grooves.js';

const lows = { pan: 67, flute: 72, trumpet: 65, melodica: 65, marimba: 67, guitar: 62 },
  level = { pan: 0.3, flute: 0.2, trumpet: 0.17, melodica: 0.15, marimba: 0.34, guitar: 0.5 };
const cells = [
  [1, 2, 4, 6],
  [0, 1, 2, 3, 4],
  [0, 3, 4, 5, 6, 7],
  [2, 3, 5, 6],
  [0, 3, 6],
  [1, 2, 3, 4, 6, 7],
];

// What happens in bar k: four bars to come in, then a chorus per entry of `set`.
// 'tune' plays it as written, 'solo' makes it up, 'trade' shares a chorus between both.
export function plan(song, k, set) {
  if (k < 4) return { part: 'intro', chords: song.intro[k], lead: null };
  const at = k - 4,
    i = at % 32,
    kind = set[Math.floor(at / 32)],
    letter = song.form[i >> 3],
    { chords, line } = song.parts[letter],
    bridge = letter === 'B';
  const [one, two] = song.leads,
    solo = kind === 'solo' ? (i < 16 ? one : two) : kind === 'trade' && i < 16 ? (i % 8 < 4 ? one : two) : null;
  return { part: solo ? 'solo' : 'tune', chords: chords[i % 8], line: line[i % 8], lead: solo || (bridge ? two : one), bridge, kind, i };
}
export const hits = (text, bar) => {
  const one = text.split('|'),
    row = one[bar % one.length],
    size = 8 / row.length;
  return [...row].flatMap((c, x) => (c === '.' ? [] : [[x * size, c / 9]]));
};

export function player(song, { seed = 1, set = ['tune', 'solo', 'trade'] } = {}) {
  const groove = grooves[song.style],
    rnd = random(seed),
    length = 4 + set.length * 32,
    known = {};
  let hand,
    place = 76,
    idea = null;
  const look = name => (known[name] ??= chord(name, song.key, song.minor));
  const split = k =>
    plan(song, Math.min(k, length - 1), set)
      .chords.split(' ')
      .map(look);
  const shape = c => (hand = song.shapes?.[c.name] ?? voice(c, hand));

  // Aim for a chord note on the strong steps, walk there by the scale, breathe, and sometimes repeat an idea.
  function improvise(parts, i, who) {
    const line = Array(8).fill(-1),
      low = lows[who],
      high = low + 18,
      on = x => parts[x > 3 ? parts.length - 1 : 0];
    const pool = (x, only) => {
      const set = only ? on(x).tones : on(x).scale,
        all = [];
      for (let n = low; n <= high; n++) if (set.includes(pc(n))) all.push(n);
      return all;
    };
    if (place < low || place > high) place = low + 9;
    const cell = idea && i % 4 === 2 ? idea : cells[Math.floor(rnd() * cells.length)],
      use = i % 4 === 3 ? cell.filter(x => x < 5) : cell;
    idea = cell;
    let dir = place > high - 5 ? -1 : place < low + 4 ? 1 : rnd() < 0.5 ? 1 : -1;
    use.forEach((x, k) => {
      const all = pool(x, x % 4 === 0 || k === use.length - 1).filter(n => n !== place),
        want = place + dir * (rnd() < 0.22 ? 4 : 2);
      place = all.reduce((a, n) => (Math.abs(n - want) < Math.abs(a - want) ? n : a));
      line[x] = place;
      dir = place > high - 3 ? -1 : place < low + 2 ? 1 : rnd() < 0.28 ? -dir : dir;
      for (let h = x + 1; h < (use[k + 1] ?? Math.min(8, x + 3)); h++) line[h] = 0;
    });
    return line;
  }

  function bar(k, own) {
    const { part, line, lead, bridge, kind, i } = plan(song, k, set),
      parts = split(k),
      next = split(k + 1)[0],
      out = [],
      odd = k % 2,
      full = part !== 'intro',
      busy = bridge || part === 'solo';
    const step = x => x + (x % 2 === 1 ? groove.swing : 0),
      loose = size => (rnd() - 0.5) * size,
      add = (who, x, n, d, v, wobble = 0.03) => out.push({ who, at: Math.max(0, step(x) + loose(wobble)), n, d, v });
    // The explorer plays this bar alone. Nobody plays over a rest of theirs.
    if (own) {
      own.forEach((n, x) => {
        if (n <= 0) return;
        let d = 1;
        while (own[x + d] === 0) d++;
        out.push({ who: lead, at: step(x), n, d, v: level[lead], air: true, tune: true });
      });
      return out;
    }
    const hands = parts.map(shape),
      at = x => Math.min(x > 3 ? 1 : 0, parts.length - 1);
    for (const comp of [groove.comp, full && groove.second])
      if (comp)
        for (const [x, v] of hits(comp.hits, k)) {
          const notes = hands[at(x)].map(n => n + (comp.up && n < 60 ? comp.up : 0)).sort((a, b) => a - b);
          if (comp.arp) add(comp.who, x, notes[comp.arp[x]], comp.len, v * 0.34);
          else {
            const when = loose(0.04);
            notes.forEach((n, j) =>
              out.push({ who: comp.who, at: Math.max(0, step(x) + when + j * 0.035), n, d: comp.len, v: v * 0.28 * (1 - j * 0.06) }),
            );
          }
        }
    if (groove.comp.push && odd && rnd() < groove.comp.push)
      (song.shapes?.[next.name] ?? voice(next, hand)).forEach((n, j) => add('guitar', 7 + j * 0.035, n, 0.9, 0.15 * (1 - j * 0.06), 0));
    if (full || k > 1)
      for (const [x, what, d, v] of groove.bass[odd]) {
        const c = parts[at(x)],
          r = c.bass,
          near = p => {
            let n = r;
            while (pc(n) !== p) n++;
            return n - r > 7 || (r > 43 && n - r > 5) ? n - 12 : n;
          };
        if (parts.length > 1 && x === 3) continue; // leave room for the second chord
        const n =
          what === 'f'
            ? parts.length > 1 && x === 4
              ? r
              : near(pc(c.root + (c.tones.includes(pc(c.root + 6)) ? 6 : 7)))
            : what === '3'
              ? near(c.third)
              : what === 'o'
                ? r > 42
                  ? r
                  : r + 12
                : what === 'n'
                  ? next.bass + (rnd() < 0.5 ? -1 : 1)
                  : what === 'a'
                    ? next.bass
                    : r;
        add('bass', x, n, d, v * 0.038, 0.01);
      }
    beat(out, groove, k, full ? 1 : 0.7, full, busy, rnd);
    if (full && i % 8 === 7 && (i === 31 || rnd() < 0.4)) beat(out, { swing: groove.swing, drums: fill }, 0, 0.7, true, false, rnd);
    if (!full) return out;
    if (groove.pad && busy) for (const n of hands[0].slice(1)) add('bell', odd ? 4 : 2, n + 12, 5, 0.035);
    const notes = part === 'solo' ? improvise(parts, i, lead) : line;
    notes.forEach((n, x) => {
      if (n <= 0) return;
      let d = 1;
      while (notes[x + d] === 0) d++;
      const when = loose(0.025),
        v = level[lead] * (x % 4 ? 0.88 : 1),
        say = (who, n, v, late = 0) => out.push({ who, at: Math.max(0, step(x) + when + late), n, d, v, air: true, tune: who === lead && n === notes[x] });
      say(lead, n, v);
      if (part !== 'tune') return;
      const second = song.leads.find(w => w !== lead);
      // Last chorus: the second player sings along underneath, on a chord note.
      if (kind === 'trade' && !bridge) {
        let m = n - 3;
        while (!parts[at(x)].tones.includes(pc(m))) m--;
        say(second, m, level[second] * 0.4);
      }
      // On the bridge the first player answers long notes from above.
      if (bridge && d > 3) {
        let m = n + 3;
        while (!parts[at(x)].tones.includes(pc(m))) m++;
        out.push({ who: second, at: step(x) + 2, n: m, d: 1, v: level[second] * 0.4, air: true });
      }
    });
    return out;
  }
  return { bar, length, groove, look, song, plan: k => plan(song, k, set) };
}
// Only the drummers: for the tune itself, and for the stretch between two songs.
export function beat(out, groove, k, loud, full, busy, rnd) {
  for (const set of [groove.drums, busy && groove.more])
    for (const [who, text] of Object.entries(set || {})) {
      if (!full && who !== 'shaker' && who !== 'high' && who !== 'scrape') continue;
      for (const [x, v] of hits(text, k))
        out.push({ who, at: Math.max(0, x + (x % 2 === 1 ? groove.swing : 0) + (rnd() - 0.5) * 0.02), n: 0, d: 0, v: v * loud });
    }
}
