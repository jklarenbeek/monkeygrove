// The inside of the houses on Music Beach. A room stands open on the beach: only the walls behind
// the furniture are drawn, so the camera can turn. Everyone in it moves to the beat of the band.
import * as T from 'three';
import { Place } from '../chamber/index.js';
import { sculptor } from '../grove/sculptor.js';
import { voxelMaterial } from '../voxel.js';
import { orbitIsoOffset } from '../world.js';
import { makeCharacter, makeTextSprite } from '../entities.js';
import { CHARS, getCreature } from '../models.js';
import { reducedMotion } from '../a11y.js';
import { audio } from '../audio.js';
import { islandTime } from '../seasons.js';
import { renderSettings } from '../state.js';
import { blob } from '../atlas/facades.js';
import { say } from '../atlas/paper.js';
import { windowlight } from '../windowlight.js';

const HIGH = 2.7;
// How far the sand reaches around a room: three slabs that make a stepped coast. Even numbers,
// so that the edge of the sand is the edge of a tile and the foam lies right against it.
const beach = [[8, 8], [12, 4], [4, 12]];
// The colour of the air outside. In the room the lamps are on.
const air = { dawn: 0xffeade, dusk: 0xf6d2d8, night: 0x6586e6 };
// Sky and sea in the windows.
const view = { dawn: [0xffd9c2, 0x7fc4d6], day: [0xa9e6ff, 0x35b6d6], dusk: [0xffb38f, 0x8a86c4], night: [0x1d2c5e, 0x2a4a86] };
const hour = () => islandTime(new Date(), renderSettings()).phase;
// Wall, wood, frame, accent, two floor colours and the one who lives here.
const styles = {
  crab: { wall: 0x2f7f93, wood: 0x1d5568, trim: 0xf25c54, accent: 0xffc93c, floor: [0x4a5b8c, 0x3d4c78], host: 'crab', wide: 15 },
  mango: { wall: 0xffe9b8, wood: 0xf2a65a, trim: 0xd9772b, accent: 0x2f9e62, floor: [0xe7b77c, 0xdba768], host: 'duckling' },
  goat: { wall: 0xffd9ec, wood: 0xb57bd9, trim: 0x7a3fa8, accent: 0xffc93c, floor: [0xf2cfa0, 0xe7bf8b], host: 'goat' },
  hammock: { wall: 0xc4efe6, wood: 0x57b5a8, trim: 0x1f8f8a, accent: 0xff7f5c, floor: [0xe3bd85, 0xd8ae72], host: 'redpanda' },
  pier: { wall: 0x33467f, wood: 0x25356a, trim: 0x9db8ff, accent: 0xffd353, floor: [0xa98a6d, 0x9c7d61], host: 'dragon' },
  boats: { wall: 0xe3f3fb, wood: 0x6fb3d6, trim: 0xc2413a, accent: 0x2a7fb8, floor: [0xd9a56b, 0xcd985d], host: 'piglet' },
  coconut: { wall: 0xe2f6c8, wood: 0x7cc46b, trim: 0x3f9142, accent: 0xff5f7e, floor: [0xe9c893, 0xddb97f], host: 'kitten' },
};

function wall(b, lamp, long, s, now) {
  const [sky, sea] = view[now], night = now === 'night';
  b.box(s.wall, 0, HIGH / 2, 0, long, HIGH, 0.2);
  b.box(s.wood, 0, 0.42, 0.06, long, 0.84, 0.2);
  for (let x = -long / 2 + 0.25; x < long / 2; x += 0.5) b.box(s.trim, x, 0.42, 0.17, 0.04, 0.78, 0.02);
  b.box(s.trim, 0, 0.88, 0.1, long, 0.1, 0.26);
  b.box(s.trim, 0, HIGH, 0.04, long + 0.2, 0.16, 0.34);
  b.box(s.trim, 0, 0.06, 0.12, long, 0.14, 0.2);
  // Windows look out on the sea.
  for (const x of [-long * 0.3, long * 0.3]) {
    b.box(0xfffaf0, x, 1.68, 0.11, 1.5, 1.16, 0.12);
    lamp.box(sky, x, 1.8, 0.16, 1.3, 0.72, 0.06);
    lamp.box(sea, x, 1.34, 0.16, 1.3, 0.28, 0.06);
    if (night) for (const [dx, y] of [[-0.4, 2], [0.1, 1.8], [0.45, 2.05], [-0.1, 2.08]]) lamp.box(0xfff3b0, x + dx, y, 0.2, 0.06, 0.06, 0.02);
    else lamp.box(now === 'dusk' ? 0xff7a4a : 0xfff4a8, x + 0.38, now === 'day' ? 1.98 : 1.64, 0.2, 0.24, 0.24, 0.02);
    b.box(0xfffaf0, x, 1.68, 0.2, 0.07, 1.1, 0.06);
    b.box(0xfffaf0, x, 1.68, 0.2, 1.4, 0.06, 0.06);
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) b.box(i % 2 ? 0xfffaf0 : s.accent, x + k * (0.62 + i * 0.11), 1.7, 0.27, 0.11, 1.3 - i * 0.03, 0.09);
    b.box(s.trim, x, 2.36, 0.3, 1.95, 0.08, 0.1);
    b.box(s.trim, x, 1.08, 0.28, 1.6, 0.08, 0.28);
    b.box(0xb5593c, x - 0.35, 1.2, 0.3, 0.22, 0.18, 0.2);
    blob(b, 0x58b94f, x - 0.35, 1.42, 0.3, 0.34, 0.34, 0.26, 4);
    b.box(0xff5f7e, x - 0.35, 1.58, 0.36, 0.12, 0.1, 0.1);
  }
}

function rug(b, x, z, w, d, colours) {
  colours.forEach((c, i) => b.box(c, x, 0.012 + i * 0.008, z, w - i * 0.36, 0.02, d - i * 0.36));
}
function plant(b, x, z, pot) {
  b.box(pot, x, 0.22, z, 0.44, 0.44, 0.44);
  b.box(0xfffaf0, x, 0.4, z, 0.5, 0.08, 0.5);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    b.box(i % 2 ? 0x58b94f : 0x3f9f4e, x + Math.cos(a) * 0.22, 0.72 + (i % 3) * 0.16, z + Math.sin(a) * 0.22, 0.2, 0.62, 0.2);
  }
}
function shelf(b, x, y, z, things) {
  b.box(0x9b6b43, x, y, z + 0.16, 1.5, 0.07, 0.34);
  things.forEach(([c, h], i) => b.box(c, x - 0.55 + i * (1.1 / Math.max(1, things.length - 1)), y + 0.04 + h / 2, z + 0.17, 0.2, h, 0.2));
}
function goat() {
  const art = sculptor(),
    g = new T.Group(),
    b = art.batch(g);
  for (const x of [-0.17, 0.17]) b.box(0x5a4636, x, 0.09, 0.02, 0.16, 0.18, 0.2);
  b.box(0xf7f2e8, 0, 0.4, 0, 0.56, 0.5, 0.46);
  b.box(0xf0476f, 0, 0.58, 0, 0.6, 0.12, 0.5);
  b.box(0xffc93c, 0, 0.5, 0.25, 0.12, 0.12, 0.06);
  b.box(0xfffaf2, 0, 0.88, 0.04, 0.6, 0.48, 0.5);
  b.box(0xf3d9c6, 0, 0.76, 0.32, 0.36, 0.2, 0.12);
  b.box(0x5a4636, -0.07, 0.79, 0.385, 0.05, 0.04, 0.02);
  b.box(0x5a4636, 0.07, 0.79, 0.385, 0.05, 0.04, 0.02);
  b.box(0xfffaf2, 0, 0.58, 0.32, 0.14, 0.2, 0.1);
  for (const s of [-1, 1]) {
    b.box(0x2b2230, s * 0.17, 0.95, 0.295, 0.09, 0.13, 0.02);
    b.box(0xffffff, s * 0.17 + 0.02, 0.98, 0.31, 0.03, 0.04, 0.01);
    b.box(0xff9fb5, s * 0.25, 0.82, 0.295, 0.09, 0.06, 0.02);
    b.box(0xf7f2e8, s * 0.42, 0.95, 0, 0.26, 0.12, 0.14);
    b.box(0xd9b98a, s * 0.16, 1.2, -0.02, 0.11, 0.2, 0.11);
    b.box(0xc9a673, s * 0.2, 1.35, -0.1, 0.1, 0.14, 0.12);
    b.box(0xf7f2e8, s * 0.36, 0.42, 0.06, 0.14, 0.34, 0.16);
  }
  b.box(0x9c4fd0, 0, 1.16, 0.08, 0.2, 0.1, 0.2);
  b.finish();
  return g;
}

// The furniture: `b` takes boxes around the middle of the room, in cells. Each game has its own
// table at the back. Cells that are taken come back as a list, the game table first.
const furniture = {
  mango(b, lamp) {
    b.box(0xb9743e, 0, 0.4, -2.4, 2.9, 0.8, 0.9);
    for (let i = 0; i < 11; i++) b.box(i % 2 ? 0xfffaf0 : 0x2f9e62, -1.4 + i * 0.28, 0.66, -1.93, 0.28, 0.26, 0.05);
    b.box(0xffd9a0, 0, 0.83, -2.4, 3.1, 0.08, 1.05);
    b.box(0x8b98a5, 0, 1.15, -2.4, 0.09, 0.6, 0.09);
    b.box(0xffc93c, 0, 1.46, -2.4, 1.5, 0.08, 0.1);
    for (const s of [-1, 1]) {
      b.box(0x8b98a5, s * 0.7, 1.28, -2.4, 0.03, 0.34, 0.03);
      b.box(0xc7d3de, s * 0.7, 1.1, -2.4, 0.6, 0.06, 0.5);
    }
    blob(b, [0xff8a3c, 0xffb52b], 0.7, 1.27, -2.4, 0.34, 0.32, 0.3, 5);
    b.box(0xb9743e, -0.7, 1.25, -2.4, 0.32, 0.26, 0.3);
    [[-4, -2.6, 0xff8a3c], [-4, -1.4, 0xff5673], [4, -2.6, 0x9ad04a]].forEach(([x, z, c]) => {
      b.box(0xc98649, x, 0.26, z, 0.86, 0.52, 0.86);
      for (let i = 0; i < 9; i++) blob(b, c, x - 0.26 + (i % 3) * 0.26, 0.6, z - 0.26 + Math.floor(i / 3) * 0.26, 0.25, 0.25, 0.25, 3);
    });
    rug(b, 0, 0.6, 4, 2.6, [0x2f9e62, 0xffd76a, 0xff8a3c]);
    return [[-1, -2], [0, -2], [1, -2], [-4, -3], [-4, -1], [4, -3]];
  },
  goat(b) {
    b.box(0x7a3fa8, 0, 0.16, -2.4, 3.6, 0.32, 1.3);
    for (let i = 0; i < 12; i++) b.box(i % 2 ? 0xffc93c : 0xf0476f, -1.65 + i * 0.3, 0.18, -1.73, 0.3, 0.26, 0.05);
    [[-1.1, 0.42, 0xf0476f], [0, 0.62, 0x27b8a5], [1.1, 0.42, 0x4c8df0]].forEach(([x, r, c]) => {
      b.box(c, x, 0.32 + r * 0.55, -2.4, r * 1.5, r * 1.1, r * 1.5);
      for (const y of [0.34, 0.3 + r * 1.1]) b.box(0xffc93c, x, y + 0.03, -2.4, r * 1.6, 0.09, r * 1.6);
      b.box(0xfffaf0, x, 0.38 + r * 1.1, -2.4, r * 1.4, 0.06, r * 1.4);
    });
    b.box(0xffc93c, 4, 0.9, -2.6, 0.12, 1.8, 0.12);
    [0xf0476f, 0x27b8a5, 0x4c8df0].forEach((c, i) => b.box(c, 4, 0.8 + i * 0.36, -2.42 + (i % 2) * 0.1, 0.5 - i * 0.08, 0.26, 0.22));
    for (let i = 0; i < 24; i++) b.box([0xf0476f, 0xffc93c, 0x27b8a5, 0x4c8df0][i % 4], ((i * 37) % 80) / 10 - 4, 0.02, ((i * 53) % 46) / 10 - 1.2, 0.1, 0.03, 0.1);
    rug(b, 0, 0.6, 4, 2.6, [0x9c4fd0, 0xffc93c, 0xf0476f]);
    return [[-1, -2], [0, -2], [1, -2], [4, -3]];
  },
  hammock(b) {
    b.box(0x9b6b43, 0, 0.34, -2.2, 0.5, 0.6, 0.5);
    b.box(0xc98649, 0, 0.66, -2.2, 2, 0.12, 1.2);
    for (let i = 0; i < 6; i++) b.box([0xff7f5c, 0x1f8f8a, 0xffd353][i % 3], -0.65 + (i % 3) * 0.65, 0.75, -2.45 + Math.floor(i / 3) * 0.5, 0.36, 0.05, 0.36);
    for (const z of [-1.4, 1.8]) b.box(0x9b6b43, -4, 0.9, z, 0.16, 1.8, 0.16);
    for (let i = 0; i < 14; i++) b.box([0xff7f5c, 0xfffaf0, 0x1f8f8a, 0xffd353][i % 4], -4, 1.15 - 0.6 * Math.sin((Math.PI * (i + 0.5)) / 14), -1.28 + i * 0.228, 0.86, 0.07, 0.24);
    b.box(0xfffaf0, -4, 0.82, -0.7, 0.5, 0.16, 0.36);
    [[3.4, -2.3, 0xff7f5c], [4, -1.2, 0xffd353]].forEach(([x, z, c]) => blob(b, c, x, 0.26, z, 0.9, 0.5, 0.9, 5));
    rug(b, 0, 0.5, 4.4, 2.8, [0x1f8f8a, 0xfffaf0, 0xff7f5c]);
    return [[0, -2], [-1, -2], [1, -2], [-4, -1], [-4, 0], [-4, 1], [-4, 2], [3, -2], [4, -1]];
  },
  pier(b, lamp) {
    b.box(0x9b6b43, 0, 0.1, -2.3, 1.7, 0.2, 1.5);
    for (const [x, z] of [[-0.3, -2.05], [0.3, -2.05], [0, -2.65]]) b.box(0x5c4632, x, 0.55, z, 0.1, 0.8, 0.1);
    b.box(0xffd353, 0, 1, -2.3, 0.3, 0.3, 0.3);
    for (let i = 0; i < 6; i++) b.box(i === 5 ? 0xffd353 : 0xe8eefc, 0, 1.02 + i * 0.12, -2.1 - i * 0.16, 0.34 + i * 0.035, 0.28, 0.26);
    b.box(0x25356a, -3.9, 0.45, -2.5, 1.2, 0.9, 0.7);
    [0xff7f5c, 0xffd353, 0x57b5a8, 0x9db8ff, 0xf0476f].forEach((c, i) => b.box(c, -4.3 + i * 0.2, 1.08, -2.5, 0.15, 0.36 + (i % 2) * 0.08, 0.4));
    blob(b, [0x3f9f4e, 0x35a7d6, 0x3f9f4e, 0x35a7d6], 3.9, 0.95, -2.4, 0.8, 0.8, 0.8, 8);
    b.box(0xffd353, 3.9, 0.3, -2.4, 0.16, 0.5, 0.16);
    b.box(0x9b6b43, 3.9, 0.06, -2.4, 0.6, 0.12, 0.6);
    for (let i = 0; i < 12; i++) {
      const x = -4.4 + i * 0.8,
        y = 2.1 + ((i * 7) % 5) * 0.12;
      lamp.box(0xffe27a, x, y, -3.3, 0.2, 0.07, 0.07);
      lamp.box(0xffe27a, x, y, -3.3, 0.07, 0.2, 0.07);
    }
    rug(b, 0, 0.6, 4, 2.6, [0x2b3d7c, 0xffd353, 0x3b52a0]);
    return [[0, -2], [-1, -2], [1, -2], [-4, -2], [4, -2]];
  },
  boats(b) {
    for (const x of [-1, 1]) b.box(0x9b6b43, x, 0.3, -2.3, 0.2, 0.6, 1);
    for (let i = 0; i < 4; i++) b.box([0xc2413a, 0xfffaf0, 0x2a7fb8, 0xfffaf0][i], 0, 0.62 + i * 0.13, -2.3, 2.2 + i * 0.26, 0.14, 0.6 + i * 0.12);
    b.box(0x9b6b43, 0, 1.9, -2.3, 0.1, 1.7, 0.1);
    for (let i = 0; i < 6; i++) b.box(i % 2 ? 0xffc93c : 0xf25c54, 0.5 - i * 0.06, 1.3 + i * 0.22, -2.3, 0.9 - i * 0.13, 0.22, 0.05);
    for (let i = 0; i < 4; i++) b.box(0xfffaf0, -0.42 + i * 0.05, 1.3 + i * 0.22, -2.3, 0.7 - i * 0.14, 0.2, 0.05);
    b.box(0xc98649, -4, 0.36, -2.4, 0.8, 0.72, 0.8);
    b.box(0x8a5a3c, -4, 0.36, -2.4, 0.86, 0.1, 0.86);
    for (let i = 0; i < 3; i++) b.box([0xf25c54, 0xffc93c, 0x2a7fb8][i], 3.6 + i * 0.36, 0.16, -2.5, 0.28, 0.32, 0.28);
    b.box(0xf25c54, 4.2, 1.2, -3.2, 0.8, 0.8, 0.1);
    b.box(0xe3f3fb, 4.2, 1.2, -3.15, 0.4, 0.4, 0.1);
    rug(b, 0, 0.6, 4, 2.6, [0x2a7fb8, 0xfffaf0, 0xf25c54]);
    return [[0, -2], [-1, -2], [1, -2], [-4, -2], [4, -2]];
  },
  coconut(b, lamp) {
    b.box(0xc98649, 0, 0.45, -2.1, 3.6, 0.9, 0.6);
    for (let i = 0; i < 13; i++) b.box(i % 2 ? 0xe0a869 : 0xb9743e, -1.68 + i * 0.28, 0.45, -1.78, 0.27, 0.84, 0.05);
    b.box(0xffe9bd, 0, 0.94, -2.05, 3.9, 0.1, 0.86);
    [[0xff5673, -1.3], [0xffd23c, -0.65], [0xb9f27c, 0.65], [0x8fe3ff, 1.3]].forEach(([c, x]) => {
      b.box(c, x, 1.14, -2.05, 0.2, 0.32, 0.2);
      b.box(0xfffaf0, x + 0.06, 1.4, -2.05, 0.04, 0.26, 0.04);
      b.box(0xffa62b, x - 0.1, 1.32, -2, 0.14, 0.14, 0.05);
    });
    blob(b, 0x6b4226, 0, 1.13, -2.05, 0.46, 0.4, 0.46, 5);
    for (const x of [-1.2, 0, 1.2]) {
      b.box(0x8b98a5, x, 0.25, -1, 0.1, 0.5, 0.1);
      b.box([0xff5f7e, 0xffd23c, 0x57b5a8][Math.round(x / 1.2) + 1], x, 0.54, -1, 0.5, 0.12, 0.5);
    }
    shelf(b, 0, 1.5, -3.36, [[0xff5673, 0.4], [0xffd23c, 0.34], [0x57b5a8, 0.44], [0x9c4fd0, 0.36], [0xff8a3c, 0.4]]);
    for (let i = 0; i < 5; i++) lamp.box([0xffe27a, 0xff8fa3, 0x8fe3ff][i % 3], -1.6 + i * 0.8, 2.2, -4.05, 0.22, 0.26, 0.14);
    rug(b, 0, 1, 4, 2.2, [0x3f9142, 0xfffaf0, 0xff5f7e]);
    return [[0, -2], [-1, -2], [1, -2], [-2, -2], [2, -2], [-1, -1], [0, -1], [1, -1]];
  },
  crab(b, lamp) {
    b.box(0x1d5568, 0, 0.2, -2.9, 7, 0.4, 1.9);
    for (let i = 0; i < 14; i++) lamp.box(i % 2 ? 0xffe27a : 0xff8fa3, -3.25 + i * 0.5, 0.3, -1.93, 0.2, 0.16, 0.05);
    // The mixing desk stands in the middle of the stage.
    b.box(0x2b2d42, 0, 0.82, -2.3, 2.2, 0.84, 0.6);
    b.box(0x43466b, 0, 1.28, -2.3, 2.3, 0.1, 0.8);
    for (const s of [-1, 1]) {
      b.box(0x14151f, s * 0.7, 1.36, -2.3, 0.6, 0.06, 0.6);
      b.box(0xf25c54, s * 0.7, 1.4, -2.3, 0.2, 0.04, 0.2);
    }
    for (let i = 0; i < 4; i++) lamp.box([0xb9f27c, 0xffe27a, 0xff8fa3, 0x8fe3ff][i], -0.24 + i * 0.16, 1.36, -2.2, 0.08, 0.06, 0.26);
    for (const s of [-1, 1]) {
      b.box(0x2b2d42, s * 4.6, 0.9, -2.9, 1, 1.8, 0.8);
      for (const y of [0.55, 1.3]) {
        b.box(0x555a7a, s * 4.6, y, -2.48, 0.7, 0.6, 0.06);
        b.box(0xf25c54, s * 4.6, y, -2.44, 0.3, 0.26, 0.04);
      }
    }
    return [[0, -2], [-1, -2], [1, -2], [-5, -3], [-4, -3], [5, -3], [4, -3]];
  },
};

// Presents for playing: lights after the first game, a cup after the third, a disco ball after the sixth.
export const gifts = [1, 3, 6];
const present = {
  1(art, room, s) {
    const lamp = art.batch(room.group, true);
    const z = -room.size.d / 2 + 0.34,
      long = room.size.w - 1;
    for (let i = 0; i <= long * 2; i++) lamp.box([0xffe27a, 0xff8fa3, 0x8fe3ff, 0xb9f27c][i % 4], i / 2 - long / 2, 2.46 - 0.16 * Math.abs(Math.sin((Math.PI * i) / 4)), z, 0.13, 0.15, 0.1);
    lamp.finish();
    const b = art.batch(room.group);
    plant(b, room.size.w / 2 - 0.5, 1.5, s.accent);
    b.finish();
  },
  3(art, room, s) {
    const b = art.batch(room.group),
      x = -room.size.w / 2 + 0.5;
    b.box(s.trim, x, 0.4, 3, 0.7, 0.8, 0.7);
    b.box(0xfffaf0, x, 0.83, 3, 0.8, 0.08, 0.8);
    for (const [y, w] of [[0.91, 0.36], [1, 0.14], [1.14, 0.34], [1.28, 0.44], [1.42, 0.5]]) b.box(0xffc93c, x, y, 3, w, 0.15, w);
    for (const k of [-1, 1]) b.box(0xf2a900, x + k * 0.33, 1.3, 3, 0.1, 0.22, 0.1);
    b.finish();
    room.cellAt(0, 7).walk = false;
  },
  6(art, room) {
    const ball = art.group(room.group, 0, 2.5, 0.6),
      b = art.batch(ball),
      lamp = art.batch(ball, true);
    b.box(0x8b98a5, 0, 0.55, 0, 0.03, 0.7, 0.03);
    blob(b, [0xdfe8f5, 0xa9bbd6, 0xf5f9ff, 0xb9c8e0], 0, 0, 0, 0.7, 0.7, 0.7, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      lamp.box([0xffe27a, 0xff8fa3, 0x8fe3ff, 0xb9f27c][i % 4], Math.cos(a) * 0.34, ((i % 3) - 1) * 0.12, Math.sin(a) * 0.34, 0.1, 0.1, 0.1);
    }
    b.finish();
    lamp.finish();
    if (!reducedMotion()) room.addEntity({ update: dt => (ball.rotation.y += dt * 0.0008) });
  },
};

export class Room extends Place {
  constructor(world, house, plays) {
    super(world, 'hub');
    this.indoors = true;
    this.house = house;
    const s = (this.style = styles[house.id]),
      wide = s.wide || 11;
    this.buildFrom(Array(9).fill('.'.repeat(wide)));
    this.mid = { x: (wide - 1) / 2, z: 4 };
    this.spawn = { x: this.mid.x, z: 4 };
    this.door = { x: this.mid.x, z: 8 };
    this.taken = new Map();
    this.art = sculptor();
    this.surroundings();
    this.walls();
    const b = this.art.batch(this.group),
      lamp = this.art.batch(this.group, true);
    const taken = furniture[house.id](b, lamp);
    plant(b, -wide / 2 + 0.5, -3.95, s.accent);
    plant(b, wide / 2 - 0.5, -3.95, s.accent);
    // A corner to sit down in.
    const side = wide / 2 - 1.5;
    b.box(s.trim, side, 0.24, 2.5, 0.16, 0.48, 0.16);
    b.box(0xfffaf0, side, 0.52, 2.5, 0.9, 0.09, 0.9);
    b.box(s.accent, side, 0.66, 2.5, 0.2, 0.2, 0.2);
    blob(b, 0xff5f7e, side, 0.86, 2.5, 0.34, 0.3, 0.34, 3);
    for (const [x, z] of [[-1, 0], [0, 1]]) {
      b.box(s.trim, side + x, 0.16, 2.5 + z, 0.42, 0.32, 0.42);
      b.box(s.accent, side + x, 0.36, 2.5 + z, 0.56, 0.12, 0.56);
    }
    const now = hour();
    if (now === 'dusk' || now === 'night') {
      const candle = { x: side + 0.27, y: 0.565, z: 2.77 };
      b.box(0xfffaf0, candle.x, 0.63, candle.z, 0.1, 0.13, 0.1);
      b.box(0xffc23c, candle.x, 0.745, candle.z, 0.06, 0.1, 0.06);
      this.group.add(windowlight([], [candle], now));
    }
    b.box(0xb5474f, 0, 0.02, 4, 0.9, 0.06, 0.7);
    b.box(0xffd76a, 0, 0.035, 4, 0.7, 0.06, 0.5);
    b.finish();
    lamp.finish();
    for (const [x, z] of [[0, 0], [wide - 1, 0], [wide - 2, 6], [wide - 3, 6], [wide - 2, 7]]) this.block(x, z);
    taken.forEach(([x, z], i) => this.block(this.mid.x + x, this.mid.z + z, i < 3));
    const table = this.art.group(this.group, 0, 0.9, -2.3);
    this.registerPickable(table, { x: this.mid.x, z: this.mid.z - 2 }, { anchorY: 0, magnet: 60 });
    this.friends();
    this.signs();
    for (const n of gifts) if (plays >= n) this.present(n);
  }

  // The house stands on a beach of its own, and the sea washes around that.
  _buildWater() {
    const { w, d } = this.size, size = { w: w + 12, d: d + 12 };
    const at = (x, z) => [x + 0.5 - size.w / 2, z + 0.5 - size.d / 2];
    const cellAt = (x, z) => {
      const [far, deep] = at(x, z).map(Math.abs);
      return beach.some(([a, b]) => far < (w + a) / 2 && deep < (d + b) / 2) ? { h: 0 } : null;
    };
    super._buildWater({ size, cellAt, worldPos: (x, z, up = 0) => new T.Vector3(at(x, z)[0], up, at(x, z)[1]) });
    this.water.group.position.y = -0.65;
  }
  // No islets and no grass in a house.
  _decorate() {}
  _scatter() {}
  _floorColors(cell, x, z) {
    return this.style.floor[(x + z) % 2];
  }

  block(x, z, table = false) {
    const c = this.cellAt(x, z);
    if (!c) return;
    c.walk = false;
    if (table) this.taken.set(x + ',' + z, true);
  }

  surroundings() {
    const b = this.art.batch(this.group),
      { w, d } = this.size, now = hour();
    b.box(now === 'night' ? 0xd19a78 : 0x8a5a3c, 0, -0.32, 0, w + 0.5, 0.62, d + 0.5);
    const sand = -0.5, wet = -0.58;
    beach.forEach(([a, c], i) => b.box(i ? 0xf0d49a : 0xf6dfae, 0, i ? -0.83 : -0.75, 0, w + a, 0.5, d + c));
    // Left on the beach: every side of the house has something, whichever way the camera looks.
    const parasol = (x, z, one, two) => {
      b.box(two, x + 0.95, sand + 0.02, z + 0.1, 0.9, 0.04, 1.7);
      b.box(0xfffaf0, x + 0.95, sand + 0.03, z + 0.1, 0.5, 0.04, 1.7);
      b.box(0xfffaf0, x, sand + 0.75, z, 0.09, 1.5, 0.09);
      [1.9, 1.35, 0.8, 0.28].forEach((wide, i) => b.box(i % 2 ? 0xfffaf0 : one, x, sand + 1.42 + i * 0.14, z, wide, 0.15, wide));
    };
    parasol(w / 2 - 2.5, d / 2 + 3.05, this.style.trim, this.style.accent);
    parasol(-w / 2 - 2.9, -1, this.style.accent, this.style.trim);
    const starfish = (x, z, c) => {
      b.box(c, x, sand + 0.03, z, 0.46, 0.06, 0.14);
      b.box(c, x, sand + 0.03, z, 0.14, 0.06, 0.46);
      b.box(0xffe3c2, x, sand + 0.07, z, 0.12, 0.04, 0.12);
    };
    starfish(-w / 2 + 1.8, d / 2 + 2.6, 0xff7f5c);
    starfish(w / 2 + 2.6, 2.4, 0xf0587a);
    starfish(1.5, -d / 2 - 2.4, 0xff7f5c);
    for (const [x, z, c] of [[-2.2, d / 2 + 1.5, 0xffd9ec], [2.7, d / 2 + 3.3, 0xfffaf0], [w / 2 + 1.4, -0.6, 0xffd9ec], [w / 2 + 3.2, 0.4, 0xfffaf0], [-w / 2 - 3.2, 2.6, 0xffd9ec], [-3, -d / 2 - 3, 0xfffaf0]]) {
      b.box(c, x, sand + 0.05, z, 0.24, 0.1, 0.2);
      b.box(0xf4b183, x, sand + 0.12, z - 0.03, 0.14, 0.06, 0.12);
    }
    for (const [x, z] of [[-w / 2 - 1.4, d / 2 + 2.9], [w / 2 + 3, d / 2 + 0.6], [w / 2 + 1.5, -3.2], [-w / 2 - 3.3, -4.4], [4.2, -d / 2 - 1.6], [-0.4, d / 2 + 3.2]])
      for (const [k, m, high] of [[-0.3, 0.05, 0.16], [-0.15, -0.12, 0.3], [0, 0.08, 0.4], [0.16, -0.06, 0.27], [0.31, 0.1, 0.14]]) b.box(m > 0 ? 0x9ccf6a : 0x74b85a, x + k, sand + high / 2, z + m, 0.08, high, 0.08);
    for (const [x, z, k] of [[-w / 2 + 0.5, d / 2 + 5, 0.5], [w / 2 + 5, 1, 0.6], [-w / 2 - 5, 1.2, 0.5], [w / 2 - 1, -d / 2 - 5, 0.6]]) {
      b.box(0x9aa7b0, x, wet + k * 0.25, z, k, k * 0.5, k * 0.8);
      b.box(0xb7c3ca, x + k * 0.1, wet + k * 0.6, z, k * 0.55, k * 0.3, k * 0.5);
    }
    const outside = [b.finish()];
    for (const [x, z, h] of [[-w / 2 - 2.6, d / 2 + 1.4, 2.4], [w / 2 + 2.4, -d / 2 - 1.6, 2.6], [-w / 2 - 2, -d / 2 - 2.2, 2.2]]) outside.push(this.art.prop(this.group, 'palm', x, -0.5, z, h, x));
    if (!air[now]) return;
    const tint = voxelMaterial().clone();
    tint.color.setHex(air[now]);
    tint._owned = true;
    for (const mesh of outside) mesh.material = tint;
    if (now !== 'night') return;
    // Light falls out of the house on the sand.
    const glow = this.art.batch(this.group);
    [[3.4, 1.4, 0x7f86a0], [1.4, 3.4, 0x7f86a0], [2.4, 2.4, 0x7f86a0], [1.9, 0.9, 0xbfa184], [0.9, 1.9, 0xbfa184]].forEach(([a, c, hex], i) => glow.box(hex, 0, sand + 0.004 + i * 0.003, 0, w + a, 0.001, d + c));
    glow.finish();
  }

  walls() {
    const { w, d } = this.size;
    // The Star House always looks out on the stars, the other houses when it is night.
    const now = this.house.id === 'pier' ? 'night' : hour();
    this.sides = [
      [0, -d / 2 - 0.1, 0, w], [-w / 2 - 0.1, 0, Math.PI / 2, d], [w / 2 + 0.1, 0, -Math.PI / 2, d], [0, d / 2 + 0.1, Math.PI, w],
    ].map(([x, z, turn, long]) => {
      const side = this.art.group(this.group, x, 0, z);
      side.rotation.y = turn;
      const b = this.art.batch(side),
        lamp = this.art.batch(side, true);
      wall(b, lamp, long, this.style, now);
      b.finish();
      lamp.finish();
      // The sun stands behind the two walls that are seen first. The club has light of its own.
      if (this.house.id !== 'crab' && turn >= 0 && turn < 3) {
        const at = middle => (along, into) => [middle + along, 0.2 + into];
        side.add(windowlight([-long * 0.3, long * 0.3].map(x => ({ at: at(x), wide: 1.2, low: 1.22, high: 2.14, lean: turn ? -0.45 : 0.45 })), [], now));
      }
      return { side, x: Math.sign(Math.round(x)), z: Math.sign(Math.round(z)) };
    });
    const eye = new T.Vector3();
    const face = () => {
      orbitIsoOffset(this.world.orbit || 0, 1, eye);
      for (const s of this.sides) s.side.visible = s.x * eye.x + s.z * eye.z < -0.05;
    };
    face();
    this.addEntity({ update: face });
  }

  friends() {
    this.beat = 0;
    const { host } = this.style,
      { x, z } = this.mid,
      crab = host === 'crab';
    const mesh = host === 'goat' ? goat() : crab ? makeCharacter(CHARS.crab, 1, null, 'char:crab') : makeCharacter(getCreature(host).full, 1.05, null, 'creature:' + host + ':f');
    const f = crab ? { x, z: 0, lift: 0.4, turn: 0.5 } : { x: x + (this.house.id === 'hammock' ? 2 : 3), z: z - 2, lift: 0, turn: 0.35 };
    mesh.position.copy(this.worldPos(f.x, f.z, f.lift));
    mesh.rotation.y = f.turn;
    this.group.add(mesh);
    this.block(f.x, f.z, true);
    this.registerPickable(mesh, { x: f.x, z: f.z }, { anchorY: 0.5, magnet: 34 });
    // What the camera looks at while a game is on the screen.
    this.stage = this.art.group(this.group, crab ? 0 : 1.2, 0, crab ? -2 : -1.6);
    this.joy = 0;
    const calm = reducedMotion();
    this.addEntity({
      update: dt => {
        // On the beat of the band, at half speed if the song is fast.
        const clock = audio.desk?.clock?.(),
          fast = (clock?.bar.song.bpm || 100) > 150 ? 8 : 4;
        this.beat = clock ? clock.x / fast : this.beat + dt / 600;
        this.joy = Math.max(0, this.joy - dt / 1500);
        if (calm) return;
        const k = Math.PI * 2 * this.beat;
        mesh.position.y = f.lift + Math.abs(Math.sin(k)) * (0.07 + this.joy * 0.4);
        mesh.rotation.z = Math.sin(k) * 0.06;
        mesh.rotation.y = f.turn - this.world.orbit + this.joy * Math.PI * 4;
      },
    });
  }

  // A finger on a sign means what it says: to the game table, or to the door. The sign of the door
  // hangs before the mat, so it never hides who stands there.
  signs() {
    const top = this.worldPos(this.mid.x, this.mid.z - 2, 2.85),
      out = this.worldPos(this.door.x + 0.8, this.door.z + 0.8, 0.1), table = { x: this.mid.x, z: this.mid.z - 2 };
    this.labels = [];
    this.refreshLanguage = () => {
      for (const s of this.labels) {
        this.group.remove(s);
        this.unregisterPickable(s);
        s.material.map?.dispose();
        s.material.dispose();
      }
      const put = (text, at, scale, cell) => {
        const s = makeTextSprite(text, { scale, bg: '#fff7de', fontSize: 42, front: true });
        s.position.copy(at);
        this.group.add(s);
        s.raycast = (ray, hits) => s.visible && T.Sprite.prototype.raycast.call(s, ray, hits);
        return this.registerPickable(s, cell, { magnet: 0 });
      };
      this.labels = [put('▶ ' + say('Speel mee', 'Join in'), top, 1.2, table), put('🚪 ' + say('Naar buiten', 'Go outside'), out, 1, this.door)];
    };
    this.refreshLanguage();
  }

  isTable(x, z) {
    return this.taken.has(x + ',' + z);
  }

  cheer() {
    this.joy = 1;
    this.fx?.confetti?.(this.worldPos(this.mid.x, this.mid.z - 1, 1.2), 34);
  }

  present(n) {
    present[n](this.art, this, this.style);
  }
}
