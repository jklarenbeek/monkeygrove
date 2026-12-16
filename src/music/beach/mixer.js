// The one at the desk: plays songs after each other without a gap, for as long as you like.
// Between two songs the drummers carry on alone while the tempo and the rhythm slide across.
import { songs } from './songs.js';
import { compose } from './composer.js';
import { player, beat, hits } from './player.js';
import { grooves, fill } from './grooves.js';
import { random, voice, chord, names, pc } from './theory.js';

// `fresh` is how often a newly written song comes up instead of one from the book.
// `home` is the song of this place: it returns after every other song.
// `ending` stops after one song, for a recording.
export function mixer({ seed = 1, fresh = 0.4, first, home = null, ending = false } = {}) {
  const rnd = random(seed + 99),
    styles = Object.keys(grooves);
  let bag = [],
    recent = [],
    made = 0,
    now,
    next = null;
  let k = 0; // bar of the current song
  let left = -1; // bars until the crossing begins, -1 for the end of the song
  let crossed = 0; // bars of the crossing played so far
  let long = 4; // bars in this crossing
  let want = null;
  let held = false; // keep playing this song

  function choose() {
    const song = want || (home && now && now.song !== home ? home : search());
    want = null;
    bag = bag.filter(s => s !== song);
    recent = [song, ...recent].slice(0, 4);
    return song;
  }
  function search() {
    const other = s => s.style !== now?.song.style;
    if (rnd() < fresh) {
      const free = styles.filter(s => s !== now?.song.style);
      return compose(seed * 1000 + ++made, free[Math.floor(rnd() * free.length)]);
    }
    if (!bag.some(other)) bag = [...bag, ...songs.filter(s => !bag.includes(s) && !recent.includes(s))].sort(() => rnd() - 0.5);
    // Of two songs that could follow, take the one closest in tempo.
    const pace = s => Math.abs(Math.log(s.bpm / (now?.song.bpm || s.bpm)));
    return (
      bag
        .filter(other)
        .slice(0, 2)
        .sort((a, b) => pace(a) - pace(b))[0] ?? songs[Math.floor(rnd() * songs.length)]
    );
  }
  // A song lasts about two minutes, whatever its tempo.
  const start = song =>
    player(song, {
      seed: seed * 31 + ++made + (song.seed || 7),
      set: song.bpm < 127 ? ['tune', 'trade'] : ['tune', 'solo', 'trade'],
    });

  function begin(song) {
    want = song;
    now = start(choose());
    next = null;
    k = crossed = 0;
    left = -1;
  }
  begin(first || home);

  function crossing() {
    const b = crossed,
      out = [],
      from = now.song,
      to = next.song;
    const early = b < long / 2,
      last = b === long - 1,
      groove = early ? now.groove : next.groove;
    const slide = x => 30 / (from.bpm * (to.bpm / from.bpm) ** x),
      part = long - 0.5;
    beat(out, groove, b, early && b ? 0.75 : last ? 0.9 : 0.8, true, b > 0, rnd);
    if (b % 2) beat(out, { swing: 0, drums: fill }, 0, 0.85, true, false, rnd);
    if (!b) {
      const c = chord(names[from.key] + (from.minor ? 'm6' : '6'), from.key, from.minor);
      voice(c).forEach((n, i) => out.push({ who: 'guitar', at: i * 0.09, n, d: 7, v: 0.24 }));
      out.push({ who: 'bass', at: 0, n: c.bass, d: 6, v: 0.32 });
    }
    // The fifth chord of the new key points the way.
    if (last) {
      const c = chord(names[pc(to.key + 7)] + (to.minor ? '7b9' : '13'), to.key, to.minor),
        hand = voice(c);
      for (const [x, v] of hits(next.groove.comp.hits, 0))
        hand.forEach((n, i) => out.push({ who: 'guitar', at: x + i * 0.035, n, d: 0.8, v: v * 0.22 }));
      out.push(
        { who: 'bass', at: 0, n: c.bass, d: 3, v: 0.3 },
        { who: 'bass', at: 4, n: c.bass, d: 2.4, v: 0.28 },
        { who: 'bass', at: 7, n: next.look(to.intro[0].split(' ')[0]).bass + 1, d: 0.8, v: 0.24 },
      );
    }
    return {
      notes: out,
      from: slide(Math.max(0, b - 0.5) / part),
      to: slide((b + 0.5) / part),
      song: early ? from : to,
      next: to,
      part: 'crossing',
      lead: null,
      wave: b ? 0 : 4,
    };
  }

  return {
    get song() {
      return now.song;
    },
    get next() {
      return next?.song ?? null;
    },
    begin,
    // Walk to a place with its own song. The band turns at the next bar, and stays if you walk back in time.
    go(song) {
      home = song;
      if (next) want = next.song === song ? null : song;
      else if (now.song === song) {
        want = null;
        left = -1;
      } else {
        want = song;
        left = 0;
        long = 2;
      }
    },
    // Wander through all songs again, starting from what plays now.
    roam() {
      home = null;
    },
    // Stay with this song until another one is asked for.
    hold(on) {
      held = on;
    },
    // On to the next song, or to this one, when the phrase is over.
    skip(song) {
      if (song) want = song;
      if (left < 0 && !next) {
        left = (4 - (k % 4)) % 4;
        long = 4;
      }
    },
    // One bar: its notes, the length of a step at its start and at its end, and what is going on.
    // `mine` may play a bar of the explorer's own at the end of a phrase.
    bar(mine) {
      // Back to the first chorus, without the introduction.
      if (held && !next && left < 0 && k >= now.length) k = 4;
      if (next || (left < 0 ? k >= now.length : left === 0)) {
        if (ending) return null;
        if (!next) {
          if (left < 0) long = 4;
          next = start(choose());
          crossed = 0;
        }
        const bar = crossing();
        if (++crossed === long) {
          now = next;
          next = null;
          k = 0;
          left = want && want !== now.song ? 0 : -1;
          long = 2;
        }
        return bar;
      }
      if (left > 0) left--;
      const plan = now.plan(k),
        e = 30 / now.song.bpm,
        notes = now.bar(k, mine?.(now.song, plan));
      const bar = {
        notes,
        from: e,
        to: e,
        song: now.song,
        next: null,
        part: plan.part,
        lead: plan.lead,
        chords: plan.chords.split(' ').map(now.look),
        wave: k % 4 ? 0 : 4,
      };
      k++;
      return bar;
    },
  };
}
// The length of a bar in seconds, and the moment of step `x` in it while the tempo slides.
export const span = b => 4 * (b.from + b.to);
export const when = (b, x) => x * b.from + ((b.to - b.from) * x * x) / 16;
