import { band } from '../music/instruments.js';
import { audio } from '../audio.js';
import { notes, length } from './games.js';

const instruments = ['flute', 'wood', 'pan', 'pick', 'star', 'bass'];
const beats = [0, 2, 4, 3, 2, 3, 1, 0];
export const unit = q => q.id === 5 ? 60 / q.bpm : q.id === 2 ? .27 : q.id === 1 ? .3 : .36;
export const span = q => [q.pattern?.length, 8, q.size, q.size, q.left?.length * 2, q.answer, 16][q.id];

export function soundtrack(q, album, win, solo) {
  const dt = unit(q);
  const a = q.input;
  // Capture the complete phrase at the gesture. Drawing uses this same
  // clock. A silent player still sees the exact rhythm and the rests.
  return audio.perform((ctx, out, buffer, t) => {
    const b = band(ctx, out, buffer);
    function play(i, v, voice, d = 1, amp = .155) {
      if (v >= 0) b.note(notes[v] - (voice === 'bass' ? 24 : 0), t + i * dt, d * dt, amp, voice);
    }
    if (solo != null) {
      if (q.id === 1 && solo > 0) play(0, 2, 'answer', solo);
      else if (q.id !== 1) play(0, solo, instruments[q.id] || 'flute');
      return;
    }
    if (q.id === 0) q.pattern.forEach((v, i) => play(i, v * 2, 'flute'));
    if (q.id === 1) {
      let i = 0;
      a.forEach((n, k) => {
        if (n > 0) play(i, k === a.length - 1 ? 0 : beats[k], 'answer', n);
        i += Math.abs(n);
      });
    }
    if (q.id === 2) for (let k = 1; k <= q.size; k++) {
      if (k % q.a === 0) b.knock(t + (k - 1) * dt, 179, .24, .19, 70);
      if (k % q.b === 0) play(k - 1, 4, 'pan');
    }
    if (q.id === 3) a.forEach(v => play(v, beats[v], 'pick'));
    if (q.id === 4) [...q.left, ...a].forEach((v, i) => play(i, v, 'star'));
    if (q.id === 5) for (let i = 0; i < (win ? 4 : q.answer); i++) {
      play(i, i % 2 ? 3 : 0, 'bass');
      b.brush(t + dt * i, 3200, .09, .11);
    }
    if (q.id === 6) {
      for (let i = 0; i < 16; i++) {
        const j = i % 8;
        play(i, a[j], 'flute');
        if (j % 4 === 0) play(i, j ? 3 : 0, 'bass', 2, .14);
        if (j % 2) play(i, beats[j], 'pick', 1, .075);
        if (j % 4 === 2) b.knock(t + i * dt, 162, .22, .11, 72);
        if (i >= 8) play(i, a[j], 'star', 1, .07);
      }
      let pos = 0;
      for (const n of album.bar || [4, 2, 2]) {
        if (n > 0) play(pos, 3, 'wood', n, .09);
        pos += Math.abs(n);
      }
    }
  });
}

export function marker(q, index) {
  if (q.id !== 1) return q.id === 6 ? index % 8 : index;
  return q.input.findIndex((_, i) => length(q.input.slice(0, i + 1)) > index);
}
