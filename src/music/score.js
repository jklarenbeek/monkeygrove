import { themes } from './themes.js';
import { band } from './instruments.js';

const harmony = { M: [0, 4, 7, 9], m: [0, 3, 7, 10], 7: [0, 4, 7, 10] };
const speed = { day: 1, dawn: .93, dusk: .9, night: .82 };

// Sample the same clock as the lighting, on the downbeat. A weather change
// never truncates a held note or starts a second transport.
export function arrange(song, sky, loops) {
  const { phase, weather, season } = sky;
  const storm = weather === 'storm', fog = weather === 'fog';
  const night = phase === 'night';
  const solo = loops % 4 === 3;
  const voice = night ? 'felt' : solo ? 'harp' : song.lead;
  const bpm = song.bpm * (speed[phase] || 1) * (storm ? 1.09 : fog ? .9 : 1);
  return { dt: 30 / bpm, voice, night, storm, fog, phase, weather, season, solo };
}

function ornaments(a, b, t, i, root, chord) {
  const { dt, weather, season, phase } = a;
  const high = root + 36;
  if (season === 'spring' && i === 6) b.note(high + 7, t, dt * 1.5, .048, 'flute');
  if (season === 'summer' && i % 4 === 3) b.note(high + chord[1], t, dt, .055, 'pan');
  if (season === 'autumn' && i % 4 === 1) b.note(root + 19, t, dt, .087, 'wood');
  if (season === 'winter' && i === 0) b.note(high + 12, t, dt * 3, .054, 'star');
  if (phase === 'dawn' && i % 4 === 0) b.note(high + (i ? 7 : 0), t, dt * 3, .05, 'harp');
  if (phase === 'dusk' && i === 0) b.note(root + 19, t, dt * 7, .049, 'reed');
  if (weather === 'rain' && i % 2) b.knock(t, 600 + i * 36, .12, .039, 1130);
  if (weather === 'wind' && i === 2) b.note(high, t, dt * 4, .045, 'cloud');
  if (weather === 'snow' && i === 5) b.note(high + 7, t, dt * 2.8, .048, 'star');
  if (a.storm && [0, 3, 4, 6, 7].includes(i)) b.note(root, t, dt * .8, .085, 'pick');
}

function drums(a, b, t, i, drum) {
  if (a.storm && [2, 6].includes(i)) b.knock(t, 198, .16, .11, 82);
  if (a.night || a.fog || a.solo || drum === 'moon') return;
  if (i % 4 === 0) b.knock(t, 146, .22, .12, 56);
  if (i % 2) b.brush(t, 5500, .083, .044);
  if (drum === 'tide' && (i === 3 || i === 6)) b.knock(t, 360, .11, .047, 810);
  if (i % 4 !== 2) return;
  if (drum === 'bake') b.brush(t, 1700, .14, .136);
  if (drum === 'tools' || drum === 'mill') {
    b.knock(t, 760, .106, .065, 520);
    b.knock(t + .023, 415, .083, .054, 335);
  }
}

export function playStep(tr, song, step, t, sky) {
  const m = Math.floor(step / 8), i = step % 8;
  if (!i) tr.arrangement = arrange(song, sky, tr.loops);
  const a = tr.arrangement, { dt, voice, solo, night, fog } = a;
  const b = tr.band, root = song.bass[m], c = harmony[song.chord[m]];
  // Kiki's bridge and the player's own refrain alternate as endings
  // on the main island. Never play accompaniment over a child's rest.
  if (song === themes.island && m === 3 && (sky.bar || sky.tune)) {
    const tonic = root + 24;
    if (sky.tune && (!sky.bar || tr.loops % 2 === 0)) {
      const n = sky.tune[i];
      if (n >= 0) b.note(tonic + [0, 2, 4, 7, 9][n], t, dt * .97, .175, 'flute');
    } else {
      let start = 0;
      for (const [k, n] of sky.bar.entries()) {
        if (start === i && n > 0) b.note(tonic + [0, 4, 7, 4, 12, 7, 2, 0][k], t, dt * n, .17, 'answer');
        start += Math.abs(n);
      }
    }
    return dt;
  }
  const line = song.line[m], pitch = line[i];
  const soft = night || fog || song.drum === 'moon' || song.drum === 'garden';
  const answer = tr.loops % 4 === 1 && m % 2;
  // A second instrument answers the call. Leave space for the island
  // itself during the third pass, with a quiet harp reprise on the fourth.
  if (pitch > 0 && (tr.loops % 4 !== 2 || m === 3)) {
    let n = 1;
    while (line[i + n] === 0) n++;
    b.note(pitch, t, n * dt * .97, night ? .128 : .18, answer ? (voice === 'wood' ? 'flute' : 'wood') : voice);
    if (voice === 'star' || voice === 'harp') b.note(pitch + 12, t + dt * .54, dt * 1.3, .032, 'star');
  }
  if (!i) {
    b.note(root, t, dt * 2.85, .17, 'bass');
    if (soft) for (const v of c.slice(0, 3)) b.note(root + 12 + v, t, dt * 7.8, .039, 'cloud');
  }
  if (i === 4 && !night && !solo) b.note(root + 7, t, dt * 2.4, .125, 'bass');
  if (soft && i % 2 && !fog) b.note(root + 12 + c[[0, 2, 1, 3][i >> 1]], t, dt * 1.5, .065, 'harp');
  const stabs = song.drum === 'bake' ? [2, 6] : song.drum === 'tools' ? [1, 3, 6] : [2, 5, 7];
  if (!soft && !solo && stabs.includes(i)) {
    for (const v of c.slice(0, 3)) b.note(root + 12 + v, t + v * .003, dt * .94, .055, 'pick');
  }
  // The missing lead in the third pass leaves room for instruments
  // recovered on this journey. Each one answers in its home region.
  if (sky.voices && tr.loops % 4 === 2 && m < 3 && pitch > 0) {
    const id = [themes.bloom, themes.coast, themes.mill, themes.pizzeria, themes.cape, themes.ferry].indexOf(song);
    if (sky.voices[id]) {
      if (id === 2) b.knock(t, 182, .23, .115, 77);
      else b.note(id === 5 ? root : pitch, t, dt * .95, .15, ['flute', 'wood', '', 'pick', 'star', 'bass'][id]);
    }
  }
  drums(a, b, t, i, song.drum);
  ornaments(a, b, t, i, root, c);
  return dt;
}

export function tracks(ctx, buffer, sky) {
  return Object.fromEntries(Object.entries(themes).map(([id, song]) => ['score:' + id, {
    length: 32, loop: true, lowpass: 4600,
    init(tr) { tr.band = band(ctx, tr.dest, buffer); },
    step(tr, i, t) { return playStep(tr, song, i, t, sky); },
  }]));
}
