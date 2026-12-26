// The seven houses of Music Beach from the outside, built from boxes. The front looks at the sea.
// A house is about three cells wide and two deep, the club five by three.
import { reducedMotion } from '../a11y.js';
import { CHARS } from '../models.js';
import { makeCharacter } from '../entities.js';

// A rounded shape in layers: half of it when `from` is 0.
export function blob(b, colour, x, y, z, w, h, d, layers = 7, from = -1) {
  for (let i = 0; i < layers; i++) {
    const k = from + ((1 - from) * (i + 0.5)) / layers,
      r = Math.sqrt(1 - k * k);
    const c = Array.isArray(colour) ? colour[Math.min(colour.length - 1, Math.floor((i / layers) * colour.length))] : colour;
    b.box(c, x, y + (k * h) / 2, z, w * r, ((1 - from) * h) / 2 / layers + 0.01, d * r * 0.78);
    b.box(c, x, y + (k * h) / 2, z, w * r * 0.78, ((1 - from) * h) / 2 / layers + 0.005, d * r);
  }
}

function walls(b, lamp, { w = 2.6, h = 1.5, d = 1.7, plaster, trim, accent, door = 0 }) {
  b.box(0x8a5a3c, 0, 0.08, 0, w + 0.16, 0.16, d + 0.16);
  b.box(plaster, 0, h / 2 + 0.12, 0, w, h, d);
  for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(trim, (s * w) / 2, h / 2 + 0.12, (t * d) / 2, 0.14, h, 0.14);
  b.box(trim, 0, h + 0.08, 0, w + 0.12, 0.12, d + 0.12);
  const f = d / 2;
  b.box(trim, door, 0.6, f + 0.02, 0.72, 1.05, 0.12);
  b.box(accent, door, 0.56, f + 0.06, 0.54, 0.92, 0.1);
  b.box(0xffd353, door + 0.17, 0.56, f + 0.13, 0.08, 0.08, 0.06);
  b.box(0xefcf95, door, 0.05, f + 0.22, 0.9, 0.1, 0.42);
  for (const x of [-0.86, 0.86].filter(x => Math.abs(x - door) > 0.5)) {
    b.box(trim, x, 0.9, f + 0.01, 0.6, 0.62, 0.1);
    lamp.box(0xffe58a, x, 0.9, f + 0.06, 0.46, 0.48, 0.05);
    b.box(0xfffaf0, x, 0.9, f + 0.09, 0.05, 0.48, 0.04);
    b.box(0xfffaf0, x, 0.9, f + 0.09, 0.46, 0.05, 0.04);
    b.box(accent, x, 0.55, f + 0.13, 0.66, 0.12, 0.2);
    [0xff5673, 0xffd23c, 0xfffaf0].forEach((c, i) => b.box(c, x + (i - 1) * 0.2, 0.66, f + 0.13, 0.13, 0.13, 0.15));
  }
  for (const s of [-1, 1]) {
    b.box(trim, (s * w) / 2, 0.9, 0, 0.1, 0.56, 0.62);
    lamp.box(0xffe58a, (s * w) / 2 + s * 0.04, 0.9, 0, 0.05, 0.42, 0.48);
  }
}

function roof(b, colours, { w = 3, d = 2.1, y = 1.62, layers = 5, step = 0.2, shrink = 0.5 }) {
  for (let i = 0; i < layers; i++) b.box(colours[i % colours.length], 0, y + step * (i + 0.5), 0, w - i * shrink, step + 0.01, d - i * shrink * 0.62);
}
const awning = (b, y, z, w, c) => {
  for (let i = 0; i < 8; i++) b.box(i % 2 ? 0xfffaf0 : c, -w / 2 + (w / 8) * (i + 0.5), y, z, w / 8, 0.1, 0.6), b.box(i % 2 ? 0xfffaf0 : c, -w / 2 + (w / 8) * (i + 0.5), y - 0.12, z + 0.28, w / 8, 0.2, 0.06);
};

export const build = {
  mango(b, lamp) {
    walls(b, lamp, { plaster: 0xffe3a3, trim: 0xd9772b, accent: 0x2f9e62 });
    roof(b, [0xf2994a, 0xf6ad55], { layers: 3 });
    blob(b, [0xf0574a, 0xff8a3c, 0xffb52b, 0xffd04a], 0, 2.75, 0, 1.75, 1.35, 1.3, 9);
    b.box(0x7a4a2a, 0.1, 3.5, 0, 0.12, 0.3, 0.12);
    b.box(0x58b94f, 0.42, 3.55, 0, 0.62, 0.12, 0.32);
    awning(b, 1.42, 1.15, 2.7, 0xf0574a);
    for (const [x, c] of [[-0.92, 0xffa62b], [0.92, 0x9ad04a]]) {
      b.box(0xb9743e, x, 0.2, 1.2, 0.62, 0.3, 0.4);
      for (let i = 0; i < 4; i++) b.box(c, x - 0.16 + (i % 2) * 0.32, 0.42, 1.12 + Math.floor(i / 2) * 0.17, 0.2, 0.18, 0.15);
    }
  },
  goat(b, lamp) {
    walls(b, lamp, { plaster: 0xffd6ec, trim: 0x7a3fa8, accent: 0xff9d2e });
    roof(b, [0x9c4fd0, 0xffc93c, 0x27b8a5, 0xf0476f], { layers: 4, shrink: 0.62, step: 0.24 });
    for (const s of [-1, 1]) {
      b.box(0xfff3d9, s * 0.3, 2.78, 0, 0.2, 0.36, 0.2);
      b.box(0xf1dcb2, s * 0.42, 3.04, 0, 0.18, 0.28, 0.18);
      b.box(0xe2c48f, s * 0.6, 3.2, 0, 0.26, 0.14, 0.14);
    }
    for (let i = 0; i < 11; i++) {
      const x = -1.5 + i * 0.3;
      b.box([0xf0476f, 0xffc93c, 0x27b8a5, 0x4c8df0][i % 4], x, 1.55 - 0.2 * Math.sin((Math.PI * i) / 10), 1.12, 0.2, 0.24, 0.05);
    }
    b.box(0xf0476f, 1.35, 0.34, 1.12, 0.52, 0.5, 0.52);
    b.box(0xfffaf0, 1.35, 0.62, 1.12, 0.56, 0.08, 0.56);
    b.box(0xffc93c, 1.35, 0.1, 1.12, 0.56, 0.08, 0.56);
  },
  hammock(b, lamp) {
    walls(b, lamp, { w: 2.3, plaster: 0x9fe6dc, trim: 0x1f8f8a, accent: 0xff7f5c });
    roof(b, [0xd9a441, 0xe8bb5c, 0xf2cf7e], { w: 3.3, d: 2.6, layers: 6, shrink: 0.46, y: 1.5 });
    for (let i = 0; i < 15; i++) b.box(i % 2 ? 0xd9a441 : 0xc98f32, -1.6 + i * 0.23, 1.42, 1.28, 0.14, 0.3, 0.08);
    for (const x of [-1.3, 1.3]) b.box(0x8a5a3c, x, 0.72, 1.16, 0.12, 1.44, 0.12);
    for (let i = 0; i < 10; i++) b.box([0xf0476f, 0xffc93c, 0xfffaf0][i % 3], -1.15 + i * 0.145, 0.78 - 0.36 * Math.sin((Math.PI * (i + 0.5)) / 10) , 1.22, 0.15, 0.08, 0.42);
  },
  pier(b, lamp) {
    walls(b, lamp, { plaster: 0xf3f7ff, trim: 0x2b4c9b, accent: 0x2b4c9b });
    roof(b, [0x35559f, 0x3f66bb], { layers: 2, shrink: 0.5 });
    b.box(0xf3f7ff, 0, 2.45, 0, 1.5, 0.9, 1.2);
    lamp.box(0xffe58a, 0, 2.45, 0.61, 0.5, 0.42, 0.05);
    b.box(0x2b4c9b, 0, 2.94, 0, 1.64, 0.1, 1.34);
    blob(b, [0x5b86e5, 0x4a74d4], 0, 2.98, 0, 1.5, 1.5, 1.3, 6, 0);
    b.box(0xffd353, 0.5, 3.62, 0.5, 0.2, 0.2, 0.7);
    b.box(0xfff0b8, 0.5, 3.7, 0.86, 0.26, 0.26, 0.1);
    for (const [x, y] of [[-1.05, 1.36], [-0.4, 1.5], [0.4, 1.5], [1.05, 1.36]]) {
      lamp.box(0xffe27a, x, y, 0.96, 0.24, 0.08, 0.05);
      lamp.box(0xffe27a, x, y, 0.96, 0.08, 0.24, 0.05);
    }
  },
  boats(b, lamp) {
    walls(b, lamp, { plaster: 0xfffaf0, trim: 0xc2413a, accent: 0x2a7fb8 });
    for (let i = 0; i < 6; i++) {
      const w = 3.5 - i * 0.16 - (i > 3 ? (i - 3) * 0.5 : 0),
        d = 2.15 - i * 0.34;
      b.box(i < 2 ? 0xfffaf0 : i === 2 ? 0xffc93c : 0x2a7fb8, 0, 1.72 + i * 0.2, 0, w, 0.21, Math.max(0.2, d));
      if (i < 4) b.box(i < 2 ? 0xfffaf0 : 0x2a7fb8, 0, 1.72 + i * 0.2, 0, w + 0.36, 0.2, Math.max(0.1, d - 0.8));
    }
    b.box(0x8a5a3c, 1, 3.1, 0, 0.09, 1.5, 0.09);
    for (let i = 0; i < 6; i++) b.box(i % 2 ? 0xf25c54 : 0xfffaf0, 0.66 + i * 0.05, 2.98 + i * 0.15, 0, 0.6 - i * 0.1, 0.15, 0.05);
    b.box(0xff9d2e, -0.02, 1.4, 0.96, 0.5, 0.5, 0.06);
    b.box(0xfffaf0, -0.02, 1.4, 0.985, 0.26, 0.26, 0.05);
    for (const s of [-1, 1]) b.box(0xc98649, 1.5, 0.75, s * 0.1 + 0.9, 0.08, 1.4, 0.08), b.box(0xf2cf7e, 1.5, 1.4, s * 0.1 + 0.9, 0.16, 0.34, 0.07);
  },
  coconut(b, lamp) {
    b.box(0x8a5a3c, 0, 0.08, 0, 2.76, 0.16, 1.86);
    b.box(0x3cb371, 0, 0.86, -0.62, 2.5, 1.5, 0.4);
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(0x9b6b43, s * 1.2, 0.95, t * 0.78, 0.15, 1.7, 0.15);
    b.box(0xc98649, 0, 0.5, 0.72, 2.3, 0.8, 0.34);
    for (let i = 0; i < 9; i++) b.box(i % 2 ? 0xe0a869 : 0xb9743e, -1.02 + i * 0.255, 0.5, 0.9, 0.24, 0.78, 0.05);
    b.box(0xffe9bd, 0, 0.94, 0.76, 2.5, 0.1, 0.56);
    [[0xff5673, -0.8], [0xffd23c, -0.3], [0x8fe3ff, 0.3], [0xb9f27c, 0.8]].forEach(([c, x]) => {
      b.box(c, x, 1.1, 0.76, 0.16, 0.24, 0.16);
      b.box(0xfffaf0, x + 0.06, 1.3, 0.76, 0.03, 0.2, 0.03);
      lamp.box(c, x, 1.3, -0.4, 0.2, 0.34, 0.05);
    });
    blob(b, [0x6b4226, 0x7d4f2e, 0x8f5d38], 0, 1.8, 0, 3.3, 2.1, 2.4, 8, 0);
    b.box(0xfffaf0, 0, 1.78, 0, 3.1, 0.14, 1.9);
    b.box(0xf25c54, 0.7, 2.95, 0.1, 0.14, 1.1, 0.14);
    b.box(0xfffaf0, 0.7, 3.2, 0.1, 0.15, 0.2, 0.15);
    b.box(0xf25c54, 0.92, 3.5, 0.1, 0.5, 0.14, 0.14);
    for (let i = 0; i < 4; i++) b.box([0xffc93c, 0xf0476f][i % 2], -0.6, 2.95 + i * 0.1, 0, 1 - i * 0.24, 0.1, 1 - i * 0.24);
  },
  crab(b, lamp) {
    b.box(0xb9743e, 0, 0.12, 0, 4.9, 0.24, 2.9);
    for (let i = 0; i < 10; i++) b.box(i % 2 ? 0xe0a869 : 0xd29556, -2.16 + i * 0.48, 0.25, 0, 0.47, 0.04, 2.7);
    for (const x of [-2.2, -0.75, 0.75, 2.2]) for (const z of [-1.22, 1.22]) {
      b.box(0xfffaf0, x, 1.15, z, 0.2, 1.9, 0.2);
      b.box(0xf25c54, x, 0.7, z, 0.23, 0.22, 0.23);
      b.box(0xf25c54, x, 1.4, z, 0.23, 0.22, 0.23);
    }
    b.box(0x2a9d8f, 0, 1.05, -1.1, 4.1, 1.6, 0.12);
    for (let i = 0; i < 6; i++) lamp.box([0xffe27a, 0xff8fa3, 0x8fe3ff][i % 3], -1.75 + i * 0.7, 1.25, -1.02, 0.4, 0.4, 0.05);
    roof(b, [0xd9a441, 0xe8bb5c, 0xf2cf7e], { w: 5.4, d: 3.5, layers: 5, shrink: 0.62, y: 2.08 });
    for (let i = 0; i < 24; i++) b.box(i % 2 ? 0xd9a441 : 0xc98f32, -2.6 + i * 0.226, 2, 1.74, 0.14, 0.32, 0.08);
    for (let i = 0; i < 12; i++) lamp.box([0xffe27a, 0xff8fa3, 0x8fe3ff, 0xb9f27c][i % 4], -2.4 + i * 0.436, 1.84, 1.82, 0.12, 0.14, 0.1);
    // Steel pans on the stage.
    for (const x of [-1.2, 0, 1.2]) {
      b.box(0x7d8b99, x, 0.5, 0.3, 0.06, 0.5, 0.06);
      b.box(0xc7d3de, x, 0.78, 0.3, 0.72, 0.16, 0.6);
      b.box(0x93a3b3, x, 0.86, 0.3, 0.54, 0.05, 0.44);
    }
  },
};

export function facade(art, group, id, place) {
  const b = art.batch(group),
    lamp = art.batch(group, true);
  build[id](b, lamp);
  b.finish();
  lamp.finish();
  if (id !== 'crab') return;
  // The funny crab itself dances on the roof.
  const crab = makeCharacter(CHARS.crab, 1.45, null, 'char:crab');
  crab.position.set(0, 3.02, 0.1);
  crab.rotation.y = 0.5;
  group.add(crab);
  let t = 0;
  if (!reducedMotion())
    place.addEntity({
      update(dt) {
        t += dt / 1000;
        crab.position.y = 3.02 + Math.abs(Math.sin(t * 6.9)) * 0.12;
        crab.rotation.y = 0.5 + Math.sin(t * 3.45) * 0.35;
      },
    });
}
