// Three places of the clock have one great sight on a wide lawn. This gives each of them a life
// around it: the keeper's cottage and paper lanterns, the boats of Moon Bay, the star watchers.
// The three villages get street lanterns and something on their green, Build Bay its materials.
// Everything joins the two shapes of hours.js, so it costs no extra draw call. `shines` are the
// spots that light the ground after dark, beside the windows, which do so by themselves. Only the houses
// and the boat close a cell. Posts and stones stand on corners, where nobody walks.
import { placeOf } from './dial.js';
import { sendUp } from '../skylantern.js';

const wood = 0x8a5530, dark = 0x6d4226, cream = 0xfffaf0, glow = 0xffe27a;
export const closed = {
  coast: [[-1, 4], [0, 4], [-1, 5], [0, 5]],
  moon: [[0, 5], [1, 5], [0, 4], [1, 4], [-2, 4], [-2, 5]],
  stars: [[-1, -6], [0, -6], [-1, -5], [0, -5]],
  mill: [[1, 3]],
  bloom: [[1, 3]],
  cape: [[1, 3]],
  town: [[0, -2], [1, -1], [2, 1]],
};

// Two steps wide, with a lit window on both sides that face the child.
function house(b, light, x, z, { wall, roof, trim, high = 1 }) {
  b.box(0x9aa4ad, x, .06, z, 1.72, .14, 1.72);
  b.box(wall, x, .12 + high / 2, z, 1.5, high, 1.5);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(trim, x + dx * .74, .12 + high / 2, z + dz * .74, .14, high, .14);
  for (let i = 0; i < 4; i++) b.box(i % 2 ? roof[1] : roof[0], x, .2 + high + i * .17, z, 1.84 - i * .42, .18, 1.84);
  b.box(dark, x - .3, .5, z + .76, .4, .74, .06);
  b.box(0xffd451, x - .18, .5, z + .8, .05, .06, .04);
  light.box(glow, x + .34, .72, z + .76, .32, .32, .05);
  light.box(glow, x + .76, .72, z, .05, .32, .34);
  b.box(trim, x + .34, .52, z + .78, .42, .07, .1);
  b.box(trim, x + .78, .52, z, .1, .07, .44);
}

const ringOf = (n, r) => Array.from({ length: n }, (_, i) => (i + .5) * Math.PI * 2 / n)
  .map(a => [Math.round(Math.cos(a) * r - .5) + .5, Math.round(Math.sin(a) * r - .5) + .5]);
const poles = ringOf(6, 2.6), stones = ringOf(8, 2.7);
const shines = {
  coast: [...poles.map(([x, z]) => [x * .7, z * .7]), [1, 5.4]],
  moon: [[3.5, .5]],
  stars: stones,
  cape: [[1, 3]],
  town: [[-1.5, -1.5], [1.5, 1.5]],
};

// What answers a finger (rustle.js): [x, height, z, how wide], its sound and the colours that fly up.
// With a seat the explorer can sit there (tricks.js), and hears a little tune. `sends`: a paper lantern
// goes up from there (skylantern.js).
// The star stones are a scale from C to C, so somebody can play a tune on them. Whoever plays all of
// them from low to high sees the stars fly.
const straw = [0xffe27a, 0xf2c14e], drops = [0x8fe3ff, 0xdff6ff, 0x2a9ccb], sparks = [0xff7a3d, 0xffab29, 0xffe27a];
const tints = [0xfff3a0, 0x9fe3ff, 0xffb3d1, 0xc9b6ff], paper = [0xff8f5c, 0xffc23d, 0xff8fb5, 0x7fd8e8, 0xa9e07a];
const scale = [72, 74, 76, 77, 79, 81, 83, 84];
const toys = {
  coast: [[[-.5, .8, 4.5, .9], 'door', paper], [[1, .35, 5.4, .4], 'pop', paper, 0, { sends: sendUp }], [[1.02, .3, 4.4, .5], 'hop', paper, 0, { seat: [1.02, .35, 4.5], tune: [79, 76, 72, 76, 79, 84, 79] }]],
  moon: [[[.5, .8, 4.5, .9], 'door', drops], [[-2, .4, 4.5, .7], 'splash', drops, 0, { seat: [-2, .38, 4.5], tune: [67, 72, 76, 72, 67, 72, 76], rock: .3 }], [[2.5, .7, 4.5, .7], 'plant', [0xff8fb5, 0xffc23d, 0xa7e3d4]], [[3.5, .9, .5, .8], 'sparkle', tints, 0, { seat: [3.5, .42, .5], tune: [76, 79, 84, 0, 83, 79, 76, 72], rock: .26 }]],
  stars: [[[-.5, .9, -5.5, .9], 'door', tints], ...stones.map(([x, z], i) => [[x, .5, z, .5], scale[i], [tints[i % 4]], i + 1])],
  mill: [[[1, .7, 3, .6], 'swoosh', straw]],
  bloom: [[[1, .7, 3, .7], 'splash', drops]],
  cape: [[[1, .35, 3, .5], 'swoosh', sparks, 0, { seat: [1, .28, 2.36], tune: [72, 72, 76, 79, 76, 72, 67] }]],
  town: [[[0, .3, -2, .6], 'plant', straw], [[1, .3, -1, .5], 'plant', [0xd2603f, 0xe5806a]], [[2, .5, 1, .5], 'boop', [0xffb52b, 0xd9dcf7]]],
};

// Along the street, so a village is never dark, also before the first window lights up there.
function lanterns(b, light, hex) {
  for (const x of [-3.5, -.5, 2.5]) {
    b.box(dark, x, .08, 1.5, .26, .16, .26);
    b.box(wood, x, .72, 1.5, .1, 1.3, .1);
    b.box(wood, x, 1.36, 1.62, .08, .08, .4);
    light.box(glow, x, 1.16, 1.76, .2, .24, .2);
    b.box(hex, x, 1.31, 1.76, .3, .07, .3);
    b.box(hex, x, 1.02, 1.76, .26, .05, .26);
  }
}

const build = {
  // Strings of paper lanterns run from the gallery of the lighthouse to six posts.
  coast(b, light) {
    poles.forEach(([x, z], i) => {
      b.box(wood, x, .78, z, .11, 1.56, .11);
      b.box(0xe5484d, x, 1.6, z, .2, .1, .2);
      for (let k = 1; k < 9; k++) {
        const u = k / 9, y = 1.52 + .5 * (1 - u) - Math.sin(u * Math.PI) * .22, px = x * u, pz = z * u;
        b.box(dark, px, y, pz, .1, .035, .1);
        if (k % 2 || k < 3) continue;
        light.box(paper[(i + k) % 5], px, y - .17, pz, .21, .24, .21);
        b.box(dark, px, y - .31, pz, .12, .04, .12);
      }
    });
    house(b, light, -.5, 4.5, { wall: cream, roof: [0xe5484d, 0xf0706b], trim: 0x2b4a6b });
    b.box(0x9aa4ad, -.9, 1.7, 4.1, .24, .5, .24); // the chimney
    // The bench of the keeper, with a crate of new lanterns.
    b.box(wood, 1.02, .3, 4.5, .34, .08, .9);
    for (const s of [-1, 1]) b.box(dark, 1.02, .14, 4.5 + s * .34, .28, .28, .08);
    b.box(0xc98a4b, .98, .16, 5.38, .44, .32, .44);
    light.box(paper[0], .9, .4, 5.3, .2, .2, .2);
    light.box(paper[3], 1.08, .4, 5.46, .2, .2, .2);
  },
  // A hut for the nets, a boat on the sand and a moon to sit in.
  moon(b, light) {
    house(b, light, .5, 4.5, { wall: 0x5f95e4, roof: [cream, 0x4b7fd1], trim: cream, high: .9 });
    for (const [y, w] of [[.1, .5], [.2, .66], [.3, .78]]) b.box(y > .25 ? 0xe95d48 : cream, -2, y, 4.5, w, .1, 1.5 + y);
    b.box(wood, -2, .34, 4.5, .58, .06, 1.5);
    for (const z of [4.1, 4.8]) b.box(0xd99c58, -2, .42, z, .74, .07, .18);
    for (const s of [-1, 1]) b.box(0xefaa50, -2 + s * .3, .5, 4.5, .07, .06, 1.7);
    // Nets dry on a rack, with a few shells and starfish that came along.
    for (const z of [3.5, 5.5]) b.box(wood, 2.5, .5, z, .1, 1, .1);
    b.box(wood, 2.5, .98, 4.5, .08, .08, 2.1);
    for (let i = 0; i < 8; i++) b.box(i % 2 ? 0x7fd0c0 : 0xa7e3d4, 2.5, .74 - (i % 3) * .05, 3.68 + i * .235, .035, .44 - (i % 3) * .08, .035);
    for (const y of [.6, .78]) b.box(0x8fd9c8, 2.5, y, 4.5, .03, .03, 1.8);
    for (const [z, hex] of [[3.95, 0xff8fb5], [4.6, 0xffc23d], [5.1, 0xff8f5c]]) {
      b.box(hex, 2.55, .68, z, .06, .22, .08);
      b.box(hex, 2.55, .7, z, .06, .08, .22);
    }
    // The crescent opens to the bay. After dark it is the brightest thing here.
    for (let i = 0; i <= 14; i++) {
      const a = (-.62 + i / 14 * 1.24) * Math.PI - Math.PI / 2, r = .82, fat = .12 + .24 * Math.sin(i / 14 * Math.PI);
      light.box(i % 2 ? 0xfff3b0 : 0xffeb94, 3.5 + Math.cos(a) * r, 1.02 + Math.sin(a) * r, .5, fat, fat, .24);
    }
    b.box(0x9aa4ad, 3.5, .06, .5, .9, .16, .5);
    light.box(0xffffff, 3.7, 1.36, .5, .13, .13, .1);
  },
  // A house with a dome that opens to the sky, a ring of star stones and a path of stars.
  stars(b, light) {
    const night = 0x2b2d6b, blue = 0x5a5fd0, x = -.5, z = -5.5;
    b.box(0x9aa4ad, x, .07, z, 1.9, .16, 1.9);
    b.box(cream, x, .6, z, 1.6, .96, 1.6);
    b.box(blue, x, 1.1, z, 1.76, .12, 1.76);
    for (const [y, w] of [[1.26, 1.56], [1.46, 1.42], [1.64, 1.14], [1.79, .7]]) b.box(night, x, y, z, w, .2, w);
    // The slit, and the great eye that looks out of it.
    for (const [y, r] of [[1.28, .79], [1.47, .72], [1.65, .58]]) b.box(0x7c83f5, x, y, z + r, .34, .2, .04);
    b.box(0xd9dcf7, x, 1.62, z + .8, .24, .24, .6);
    b.box(0xffd451, x, 1.62, z + 1.1, .3, .3, .08);
    b.box(wood, x - .3, .5, z + .82, .4, .76, .05);
    light.box(glow, x + .36, .68, z + .82, .3, .32, .05);
    light.box(glow, x + .82, .68, z, .05, .32, .34);
    const star = (px, y, pz, s, hex) => {
      light.box(hex, px, y, pz, s, s * .36, s * .36);
      light.box(hex, px, y, pz, s * .36, s, s * .36);
      light.box(hex, px, y, pz, s * .36, s * .36, s);
    };
    stones.forEach(([px, pz], i) => {
      const tall = .5 + (i % 3) * .16;
      b.box(0x7f86a8, px, tall / 2, pz, .34, tall, .34);
      b.box(0x9aa1c4, px, tall + .04, pz, .26, .1, .26);
      star(px, tall + .26, pz, .26, tints[i % 4]);
    });
    for (const [px, pz, i] of [[0, 1.9, 0], [0, 2.9, 1], [-2, 0, 2], [-1.1, -1.1, 3], [-.6, -2.2, 0], [-.8, -3.3, 1]]) {
      light.box(tints[i], px, .015, pz, .44, .02, .15);
      light.box(tints[i], px, .015, pz, .15, .02, .44);
    }
  },
  // A cart with hay for the farm, and flour from the mill.
  mill(b, light) {
    lanterns(b, light, 0x2a9ccb);
    b.box(wood, 1, .4, 3, .92, .1, .62);
    for (const s of [-1, 1]) {
      b.box(0xc98a4b, 1, .53, 3 + s * .3, .92, .18, .06);
      for (const [w, h] of [[.46, .18], [.34, .34], [.18, .46]]) b.box(dark, .9, .25, 3 + s * .38, w, h, .07);
      b.box(0xffd451, .9, .25, 3 + s * .42, .1, .1, .05);
      b.box(wood, 1.66, .4, 3 + s * .2, .44, .06, .06);
    }
    for (const [x, y, z, w, h, d] of [[1, .66, 3, .8, .3, .5], [.94, .88, 3.02, .6, .2, .42], [.9, 1.02, 3, .34, .14, .28]]) b.box(y > .8 ? 0xffe27a : 0xf2c14e, x, y, z, w, h, d);
    for (const [x, z] of [[.36, 3.3], [.42, 2.76]]) {
      b.box(cream, x, .18, z, .26, .34, .24);
      b.box(0xe8d9b5, x, .38, z, .14, .08, .14);
    }
  },
  // A well under a roof of flowers.
  bloom(b, light) {
    lanterns(b, light, 0xe2527a);
    b.box(0x9aa4ad, 1, .22, 3, .86, .44, .6);
    b.box(0xb4bdc6, 1, .22, 3, .6, .45, .86);
    b.box(0x2a9ccb, 1, .43, 3, .54, .05, .54);
    for (const s of [-1, 1]) b.box(wood, 1 + s * .36, .84, 3, .09, .9, .09);
    b.box(wood, 1, 1.02, 3, .7, .07, .07);
    b.box(dark, 1.06, .84, 3, .03, .34, .03);
    b.box(0xc98a4b, 1.06, .66, 3, .2, .18, .2);
    for (const [y, w] of [[1.3, 1.06], [1.42, .76], [1.54, .42]]) b.box(y > 1.4 && y < 1.5 ? 0xff94a6 : 0xe2527a, 1, y, 3, w, .13, .82);
    for (const [x, y, z, hex] of [[.66, 1.42, 3.36, 0xffe16b], [1.3, 1.4, 3.3, cream], [.98, 1.52, 3.38, 0xffc7c1], [1.36, .12, 3.42, 0xff94a6], [.6, .12, 3.4, 0xffe16b], [.5, .1, 2.8, cream]]) {
      b.box(hex, x, y, z, .16, .1, .16);
      b.box(0x57b963, x, y - .08, z, .22, .08, .22);
    }
  },
  // Here people look at the stars around a small fire.
  cape(b, light) {
    lanterns(b, light, 0x5a5fd0);
    for (let i = 0; i < 8; i++) b.box(i % 2 ? 0x9aa4ad : 0x7f8a94, 1 + Math.cos(i * Math.PI / 4) * .32, .07, 3 + Math.sin(i * Math.PI / 4) * .32, .17, .14, .17);
    b.box(dark, 1, .12, 3, .44, .1, .12);
    b.box(wood, 1, .18, 3, .12, .1, .44);
    for (const [y, w, hex] of [[.28, .3, 0xff7a3d], [.44, .22, 0xffab29], [.6, .13, 0xffe27a]]) light.box(hex, 1, y, 3, w, .2, w);
    for (const [x, z, w, d] of [[1, 2.36, .8, .2], [.36, 3, .2, .8]]) {
      b.box(wood, x, .14, z, w, .22, d);
      b.box(0xc98a4b, x, .26, z, w * .94, .04, d * .8);
    }
  },
  // Planks, bricks, a mixer and two lamps for the evening shift. The town replaces all of it.
  town(b, light) {
    for (let i = 0; i < 9; i++) b.box(i % 2 ? 0xe0a562 : 0xc98a4b, -.27 + (i % 3) * .27, .1 + Math.floor(i / 3) * .13, -2, .24, .11, 1.1 - (i % 2) * .08);
    for (let i = 0; i < 12; i++) b.box(i % 3 ? 0xd2603f : 0xe5806a, .8 + (i % 2) * .38, .1 + Math.floor(i / 4) * .16, -1.2 + (Math.floor(i / 2) % 2) * .38, .35, .14, .35);
    b.box(dark, 2, .16, 1, .62, .1, .5);
    for (const s of [-1, 1]) b.box(0x3b4652, 1.86, .14, 1 + s * .28, .24, .24, .08);
    for (const [x, w, hex] of [[1.8, .34, 0xffb52b], [2, .52, 0xffcf5f], [2.2, .42, 0xffb52b], [2.34, .28, 0x5d6b78]]) b.box(hex, x, .5, 1, .18, w, w);
    for (const [x, z] of shines.town) {
      for (let i = 0; i < 5; i++) b.box(i % 2 ? 0x3b4652 : 0xffcf5f, x, .13 + i * .24, z, .11, .24, .11);
      light.box(glow, x, 1.38, z, .26, .22, .26);
      b.box(0x3b4652, x, 1.53, z, .32, .07, .32);
    }
    for (const [x, z] of [[-1.5, 1.5], [.5, 2.5], [2.5, -.5]]) for (const [y, w, hex] of [[.05, .32, 0x3b4652], [.16, .22, 0xff7a3d], [.28, .15, cream], [.39, .09, 0xff7a3d]]) b.box(hex, x, y, z, w, .13, w);
  },
};

export function quietPlaces(place, b, light) {
  const lit = [], puffs = [], embers = [];
  place.toys = [];
  for (const [id, cells] of Object.entries(closed)) {
    if (id === 'town' && place.district) continue;
    const { x, z } = placeOf(id), at = cells.map(([dx, dz]) => place.cellAt(x + dx, z + dz));
    if (!at.every(c => c?.walk && !c.h) || cells.some(([dx, dz]) => place.landmarks.has(`${x + dx},${z + dz}`))) continue;
    const p = place.worldPos(x, z), from = batch => ({ box: (hex, dx, y, dz, ...size) => batch.box(hex, p.x + dx, p.y + y, p.z + dz, ...size) });
    build[id](from(b), from(light));
    for (const c of at) c.walk = false;
    lit.push(...(shines[id] || []).map(([dx, dz]) => p.clone().add({ x: dx, y: 1, z: dz })));
    place.toys.push(...toys[id].map(([[dx, y, dz, wide], sound, colours, step, more]) => ({ spot: p.clone().add({ x: dx, y, z: dz }), wide, sound, colours, step, last: step === scale.length,
      ...more, ...more?.seat && { seat: p.clone().add({ x: more.seat[0], y: more.seat[1], z: more.seat[2] }) } })));
    if (id === 'coast') puffs.push([p.x - .9, p.y + 1.98, p.z + 4.1]);
    if (id === 'cape') embers.push([p.x + 1, p.y + .6, p.z + 3]);
  }
  return { lit, puffs, embers };
}
