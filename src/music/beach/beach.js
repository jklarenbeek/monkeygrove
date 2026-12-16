// The beach band as one endless track for ../../audio.js. Places ask for `beach:<song>`;
// the band keeps playing and works its way across, so walking around never stops the music.
import { GFX } from '../../gfx.js';
import { songs } from './songs.js';
import { mixer, span } from './mixer.js';
import { band } from './band.js';
import { fill } from './grooves.js';
import { hits } from './player.js';
import { groupOf, has, lay, rowOf, shown, stepAt } from './floor.js';
import { ownBar, weathered } from './sky.js';

const SLICE = 0.1,
  AHEAD = 0.25;
const find = name => songs.find(s => 'beach:' + s.id === name) || songs[0];
const indoors = { phase: 'day', weather: 'clear' };
const even = () => ({ drum: 1, bass: 1, guitar: 1, tune: 1 });

export function beach(ctx, sky) {
  // One band for the whole visit. `hall` is plugged into the track that is playing.
  const hall = ctx.createGain();
  hall.gain.value = 1.1;
  const players = band(ctx, hall, { master: false, space: GFX.tier === 'low' ? 0 : 1, seed: Date.now() % 1e6 });
  let desk = null,
    end = 0,
    seen = [],
    warm = false,
    club = false, // someone stands behind the desk
    door = false, // in front of the club, where the beat of the explorer plays
    beat = null,
    mix = even(),
    pace = 1,
    still = null; // the silence before a drop, [from, until]

  const now = () => ctx.currentTime - Math.min(0.2, ctx.outputLatency || 0);
  const mine = (song, plan) => (club || door ? null : ownBar(song, plan, sky));
  const laid = () => (club ? beat : door ? sky.beat : null);
  const loud = e => (still && e.t >= still[0] && e.t < still[1] - 0.02 ? 0 : club ? mix[groupOf(e)] : 1);
  // Notes go on the list bars ahead. Whether the floor wants them is only asked when it is nearly time.
  // While the band crosses to another song it plays by itself.
  function open(bar) {
    const plays = bar.notes.map(e => ({ ...e, ask: rowOf(e) < 0 || !bar.chords ? loud : x => (laid() ? 0 : loud(x)) }));
    const own = club || (door && sky.beat) ? lay(bar).map(e => ({ ...e, ask: x => (laid() && has(laid(), e.row, e.x) ? loud(x) : 0) })) : [];
    return { ...bar, notes: [...plays, ...own] };
  }
  function write(until) {
    while (end < until) {
      const raw = desk.bar(mine),
        bar = club ? { ...weathered(raw, indoors), from: raw.from / pace, to: raw.to / pace } : weathered(raw, sky);
      players.play(open(bar), end);
      seen.push([end, { ...bar, shows: shown(bar) }]);
      end += span(bar);
    }
  }
  // Forget what is on the list and go on from here.
  function again() {
    players.clear();
    still = null;
    seen = seen.filter(([t]) => t <= ctx.currentTime).slice(-1);
    end = ctx.currentTime + 0.12;
  }

  return {
    length: 1,
    loop: true,
    lowpass: 12000,
    stepDur: SLICE,
    // Say which song belongs here. `silent` means nothing is playing yet, so start at its first bar.
    place(name, silent) {
      const song = find(name);
      door = name === 'beach:club';
      if (!desk) desk = mixer({ seed: 1 + (Date.now() % 9999), home: song });
      else if (silent && desk.song !== song) {
        desk.begin(song);
        desk.go(song);
      } else desk.go(song);
    },
    init(tr) {
      hall.disconnect();
      hall.connect(tr.dest);
      players.clear();
      seen = [];
      // The very first time there are still instruments to make.
      end = tr.nextTime + (warm ? 0.2 : 0.8);
      warm = true;
    },
    step(tr, i, t) {
      // After a pause of the whole browser, go on from the next bar.
      if (end < t) end = t + 0.05;
      write(t + (club ? 0.8 : 2));
      players.warm();
      players.pump(t + AHEAD);
      while (seen[1] && seen[1][0] <= now()) seen.shift();
      return SLICE;
    },
    // The mixing desk, for whoever stands behind it.
    desk: {
      songs,
      get now() {
        return seen[0]?.[1] ?? null;
      },
      get next() {
        return desk?.next ?? null;
      },
      // Where the band is: the bar that sounds and the step in it, from 0 up to 8.
      clock() {
        const [t, bar] = seen[0] || [];
        return bar && now() >= t ? { bar, t, x: Math.min(7.999, stepAt(bar, now() - t)) } : null;
      },
      // Take over the desk, or give it back with everyone playing as before.
      open(on) {
        club = on;
        desk?.hold(on);
        beat = null;
        mix = even();
        pace = 1;
        still = null;
      },
      lay: own => (beat = own),
      mix: (who, v) => (mix[who] = v),
      pace: v => (pace = v),
      skip: song => desk?.skip(song),
      roam: () => desk?.roam(),
      // This song, straight away and past its first four bars.
      cut(song) {
        desk.go(song);
        desk.begin(song);
        for (let i = 0; i < 4; i++) desk.bar();
        again();
        write(ctx.currentTime + 0.8);
      },
      // Everybody holds their breath for half a bar and comes back together on the one. Returns the wait in seconds.
      drop() {
        const t = ctx.currentTime + 0.3;
        write(t + 4);
        const at = seen.findIndex(([start, bar]) => start - span(bar) / 2 > t),
          [start] = seen[at],
          half = span(seen[at - 1]?.[1] || seen[at][1]) / 2,
          step = half / 4;
        still = [start - half, start];
        const roll = Object.entries(fill).flatMap(([who, text]) => hits(text, 0).filter(([x]) => x >= 4).map(([x, v]) => ({ who, at: x - 4, n: 0, d: 0, v: v * 0.9 })));
        players.play({ notes: roll, from: step, to: step }, still[0]);
        players.play({ notes: ['kick', 'snare', 'bell'].map(who => ({ who, at: 0, n: 0, d: 0, v: 1 })), from: step, to: step, wave: 2 }, start);
        return start - ctx.currentTime;
      },
      // Notes outside the song: { who, n, at, d, v }, at and d in steps of `step` seconds.
      sing(notes, step = 0.25) {
        players.play({ notes, from: step, to: step }, ctx.currentTime + 0.03);
        players.pump(ctx.currentTime + AHEAD);
      },
    },
  };
}
