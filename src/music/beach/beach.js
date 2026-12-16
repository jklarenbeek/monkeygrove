// The beach band as one endless track for ../../audio.js. Places ask for `beach:<song>`;
// the band keeps playing and works its way across, so walking around never stops the music.
import { GFX } from '../../gfx.js';
import { songs } from './songs.js';
import { mixer, span } from './mixer.js';
import { band } from './band.js';
import { ownBar, weathered } from './sky.js';

const SLICE = 0.1,
  AHEAD = 0.25;
const find = name => songs.find(s => 'beach:' + s.id === name) || songs[0];

export function beach(ctx, sky) {
  // One band for the whole visit. `hall` is plugged into the track that is playing.
  const hall = ctx.createGain();
  hall.gain.value = 1.1;
  const players = band(ctx, hall, { master: false, space: GFX.tier === 'low' ? 0 : 1, seed: Date.now() % 1e6 });
  const levels = {};
  let desk = null,
    end = 0,
    seen = [],
    warm = false;

  const mine = (song, plan) => ownBar(song, plan, sky);

  return {
    length: 1,
    loop: true,
    lowpass: 12000,
    stepDur: SLICE,
    // Say which song belongs here. `silent` means nothing is playing yet, so start at its first bar.
    place(name, silent) {
      const song = find(name);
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
      while (end < t + 2) {
        const bar = weathered(desk.bar(mine), sky);
        players.play(bar, end);
        seen.push([end, bar]);
        end += span(bar);
      }
      players.warm();
      players.pump(t + AHEAD);
      while (seen[1] && seen[1][0] <= ctx.currentTime) seen.shift();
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
      skip: song => desk?.skip(song),
      roam: () => desk?.roam(),
      level(who, v) {
        if (v === undefined) return levels[who] ?? 1;
        levels[who] = v;
        players.level(who, v);
        return v;
      },
    },
  };
}
