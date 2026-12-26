// The instruments. Struck sounds are worked out once and then replayed, so a phone has little to do.
// No audio files: every sound is calculated here.
import { random } from './theory.js';
import { sounds } from './sounds.js';
import { when } from './mixer.js';

const hz = n => 440 * 2 ** ((n - 69) / 12),
  { PI, sin, max, min, round } = Math;
// level, place from left to right, share of the room
const seats = {
  pan: [0.72, 0.18, 0.5],
  flute: [0.6, -0.22, 0.55],
  trumpet: [0.44, 0.25, 0.45],
  melodica: [0.74, -0.15, 0.4],
  marimba: [0.8, 0.22, 0.4],
  guitar: [0.82, -0.38, 0.22],
  organ: [0.85, 0.4, 0.25],
  bell: [1.3, 0.42, 0.45],
  bass: [0.5, 0, 0.04],
  drum: [0.85, 0.08, 0.16],
  shaker: [1.6, 0.5, 0.08],
  sea: [2.4, 0, 0],
};
// Held sounds: strength of each overtone, how fast it speaks, how far it slides in, wobble in cents.
const winds = {
  flute: [[1, 0.2, 0.06], 0.05, -22, 13],
  trumpet: [[0.7, 1, 0.8, 0.55, 0.4, 0.26, 0.16, 0.1], 0.028, -35, 9],
  melodica: [[1, 0.45, 0.5, 0.2, 0.24, 0.1, 0.1], 0.035, -8, 5],
};

export function band(ctx, out, { seed = 7, master = true, space = 1, only } = {}) {
  const rnd = random(seed),
    rate = ctx.sampleRate,
    made = {},
    waves = {},
    gain = (v, to) => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(to);
      return g;
    };
  const buffer = (length, fill, detail = rate) => {
    const b = ctx.createBuffer(1, round(length * detail), detail);
    fill(b.getChannelData(0));
    return b;
  };
  let mix = out;
  if (master) {
    // even out the band, then stop the loudest peaks
    const squash = (a, b, c, d) => {
      const x = ctx.createDynamicsCompressor();
      x.threshold.value = a;
      x.ratio.value = b;
      x.attack.value = c;
      x.release.value = d;
      return x;
    };
    const limit = squash(-4, 20, 0.002, 0.09);
    limit.knee.value = 2;
    limit.connect(mix);
    mix = squash(-16, 2.5, 0.012, 0.2);
    mix.connect(gain(1.6, limit));
  }
  // The long sums wait for a quiet moment (warm) while a child arrives on the island. A song
  // that is written to a file has them from its first note.
  const later = [],
    soon = work => (master ? work() : later.push(work));
  // A small open-air room.
  let room = null;
  if (space) {
    room = ctx.createConvolver();
    const ir = ctx.createBuffer(2, round(rate * space), rate);
    const side = c => {
      const d = ir.getChannelData(c);
      let low = 0;
      for (let i = 0; i < d.length; i++) {
        const x = i / d.length;
        low += (rnd() * 2 - 1 - low) * (0.5 - 0.35 * x);
        d[i] = low * (1 - x) ** 3.2;
      }
    };
    soon(() => side(0));
    soon(() => {
      side(1);
      room.buffer = ir;
    });
    room.connect(gain(0.5, mix));
  }
  const desk = {};
  for (const [id, [level, place, wet]] of Object.entries(seats)) {
    const p = ctx.createStereoPanner();
    p.pan.value = place;
    p.connect(mix);
    desk[id] = gain(only && only !== id ? 0 : level, p);
    if (room && wet) desk[id].connect(gain(wet, room));
  }

  const { struck, drums, hiss } = sounds(rnd, rate);
  // Round tones have nothing to lose at half the detail, and take half the time.
  const soft = sounds(rnd, rate / 2).struck;
  // One recording serves three neighbouring notes; played a touch faster or slower the ear cannot tell.
  function take(who, n) {
    const base = round(n / 3) * 3,
      id = who + base,
      plucked = who === 'guitar',
      [length, recipe] = (plucked ? struck : soft)[who];
    made[id] ??= buffer(length, d => recipe(d, hz(base)), plucked ? rate : rate / 2);
    return [made[id], 2 ** ((n - base) / 12)];
  }
  function play(to, buf, t, v, speed = 1, d) {
    const s = ctx.createBufferSource(),
      g = ctx.createGain();
    s.buffer = buf;
    s.playbackRate.value = speed;
    s.connect(g);
    g.connect(to);
    g.gain.setValueAtTime(v, t);
    s.start(t);
    if (d && d < buf.duration / speed) {
      g.gain.setValueAtTime(v, t + d);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.13);
      s.stop(t + d + 0.15);
    }
  }
  let white = null;
  const foam = () =>
    (white ??= buffer(2, d => {
      for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
    }));
  if (master) foam(); // a song for a file keeps the same chances
  // One player breathes for all held notes of an instrument.
  const wobble = ctx.createOscillator();
  wobble.frequency.value = 5.1;
  wobble.start();
  function blow(who, n, t, d, v) {
    const [parts, speak, slide, shake] = winds[who],
      o = ctx.createOscillator(),
      g = ctx.createGain(),
      hold = max(0.1, d * 0.95),
      f = hz(n);
    waves[who] ??= ctx.createPeriodicWave(new Float32Array(parts.length + 1), new Float32Array([0, ...parts]), { disableNormalization: true });
    o.setPeriodicWave(waves[who]);
    o.frequency.value = f;
    o.detune.setValueAtTime(slide, t);
    o.detune.linearRampToValueAtTime(0, t + 0.05);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + speak);
    g.gain.linearRampToValueAtTime(v * 0.8, t + max(speak + 0.01, hold * 0.7));
    g.gain.linearRampToValueAtTime(0.0001, t + hold + 0.07);
    if (hold > 0.3) {
      const w = ctx.createGain();
      w.gain.setValueAtTime(0, t);
      w.gain.linearRampToValueAtTime(shake, t + min(0.45, hold));
      wobble.connect(w);
      w.connect(o.detune);
      o.onended = () => wobble.disconnect(w);
    }
    o.connect(g);
    g.connect(desk[who]);
    o.start(t);
    o.stop(t + hold + 0.09);
    if (who === 'flute') {
      made.air ??= buffer(1.2, x => {
        hiss(x, 1, 1500, 2.5, 30, 0.04);
      });
      play(desk.flute, made.air, t, v * 0.06, min(2, f / 750), hold);
    }
  }
  // A wave swells, breaks and runs back over the sand.
  function wave(t, d) {
    const s = ctx.createBufferSource(),
      b = ctx.createBiquadFilter(),
      g = ctx.createGain();
    s.buffer = foam();
    s.loop = true;
    b.type = 'lowpass';
    b.Q.value = 0.4;
    b.frequency.setValueAtTime(320, t);
    b.frequency.linearRampToValueAtTime(1500, t + d * 0.42);
    b.frequency.exponentialRampToValueAtTime(380, t + d * 1.15);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.075, t + d * 0.42);
    g.gain.exponentialRampToValueAtTime(0.004, t + d * 1.1);
    g.gain.linearRampToValueAtTime(0.0001, t + d * 1.2);
    s.connect(b);
    b.connect(g);
    g.connect(desk.sea);
    s.start(t, rnd() * 2);
    s.stop(t + d * 1.22);
  }
  const list = [];
  function sound({ who, n, d, v, tune, t, s }) {
    if (drums[who] && !(who === 'bell' && n)) {
      const [length, recipe, seat, loud] = drums[who];
      play(desk[seat], (made[who] ??= buffer(length, recipe)), t, v * loud, 0.97 + rnd() * 0.06);
      return;
    }
    if (winds[who]) {
      blow(who, n, t, s, v);
      return;
    }
    if (who === 'organ') {
      waves.organ ??= ctx.createPeriodicWave(new Float32Array(5), new Float32Array([0, 1, 0.5, 0.3, 0.12]), { disableNormalization: true });
      const o = ctx.createOscillator(),
        g = ctx.createGain();
      o.setPeriodicWave(waves.organ);
      o.frequency.value = hz(n);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(v * 0.55, t + 0.008);
      g.gain.setTargetAtTime(0.0001, t + s * 0.7, 0.035);
      o.connect(g);
      g.connect(desk.organ);
      o.start(t);
      o.stop(t + s + 0.2);
      return;
    }
    const [buf, speed] = take(who, n),
      lead = who === 'pan' || who === 'marimba';
    play(desk[who], buf, t, v, speed, lead ? max(0.4, min(1.3, s * 1.5)) : s);
    // Long notes are rolled, as pan and marimba players do.
    if (lead && d > 3.5 && s > 0.75) {
      const gap = who === 'pan' ? 0.115 : 0.09;
      for (let x = gap * 2; x < s - 0.05; x += gap)
        play(desk[who], buf, t + x + (rnd() - 0.5) * 0.006, v * (0.2 + 0.2 * sin((PI * x) / s)), speed, 0.28);
    }
    if (who === 'guitar' && tune && d > 3) play(desk.guitar, buf, t + s * 0.5, v * 0.5, speed, s * 0.5);
  }
  return {
    // Turn one player up or down while the music runs; 1 is normal.
    level(who, v) {
      const t = ctx.currentTime;
      desk[who].gain.setTargetAtTime(seats[who][0] * v, t, 0.05);
    },
    // Write a bar on the list. Nothing goes to the sound card before pump() says it is nearly time,
    // because a note that waits there costs as much as one that sounds. What was missed is left out.
    play(bar, t0) {
      if (bar.wave) list.push({ t: t0, wave: max(6, bar.wave * 4 * (bar.from + bar.to)) });
      for (const e of bar.notes) list.push({ ...e, t: t0 + when(bar, e.at), s: (e.d * (bar.from + bar.to)) / 2 });
      list.sort((a, b) => a.t - b.t);
    },
    // Work out one recording for a note that is coming up, so that it never holds up the picture.
    warm() {
      for (const { who, n, wave: sea } of list) {
        if (sea && !white) {
          foam();
          return true;
        }
        if (sea || (drums[who] && !(who === 'bell' && n) ? made[who] : !struck[who] || made[who + round(n / 3) * 3])) continue;
        if (drums[who] && !(who === 'bell' && n)) made[who] = buffer(drums[who][0], drums[who][1]);
        else take(who, n);
        return true;
      }
      // Every note that is coming has its recording: now the echo of the room.
      if (!later.length) return false;
      later.shift()();
      return true;
    },
    clear() {
      list.length = 0;
    },
    pump(until) {
      while (list.length && list[0].t < until) {
        const e = list.shift();
        if (e.t < ctx.currentTime - 0.05) continue;
        // `ask` is how loud this note is by now, for a floor or a panel that changes while the band plays.
        const v = e.ask ? e.ask(e) : 1;
        if (!v) continue;
        if (e.wave) wave(e.t, e.wave);
        else sound({ ...e, v: e.v * v });
      }
    },
  };
}
