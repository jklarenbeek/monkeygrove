import { duckling } from '../mesh/duckling.js';
import { folk } from '../voxel.js';
export { sculptor } from './sculptor.js';

// Close-up rig of the island duckling. The cap, cheeks and eye glints
// remain legible on a small screen, even with motion switched off.
const { Y, y: gold, O, E } = duckling.modelFull.palette;
const sides = [-1, 1];

export function duck(art, parent, x, i, picnic) {
  const actor = art.group(parent, x, picnic ? .22 : 1.53, -.16);
  const body = art.batch(actor);
  const yellow = [0xffd24b, Y, 0xffc44e][i];
  body.box(gold, 0, .4, 0, 1.48, .48, 1.24);
  body.box(yellow, 0, .89, 0, 1.84, .89, 1.36);
  body.box(0xffefbf, 0, .78, .68, 1.22, .78, .15);
  body.box(0xffefbf, 0, 1.18, .67, .86, .28, .14);
  body.box([0x237fb3, 0xf36043, 0xd9537a][i], 0, 1.36, 0, 1.8, .2, 1.46);
  const wings = sides.map((s) => {
    body.box(O, s * .47, .11, .38, .59, .22, .97);
    const shoulder = art.group(actor, .87 * s, 1.25, .02);
    const wing = art.batch(shoulder);
    wing.box(yellow, s * .18, -.41, 0, .44, .85, .92);
    wing.box(gold, s * .18, -.95, .04, .4, .23, .62);
    wing.box(gold, s * .49, -.62, 0, .19, .43, .69);
    wing.finish();
    return shoulder;
  });
  body.finish();
  const head = art.group(actor, 0, 2.16, .08);
  const face = art.batch(head);
  face.box(yellow, 0, .06, 0, 2.18, 1.42, 1.64);
  face.box(yellow, 0, -.75, 0, 1.73, .2, 1.39);
  face.box(yellow, 0, .88, 0, 1.71, .22, 1.38);
  const eyes = art.batch(head);
  const smile = art.batch(head);
  for (const s of sides) {
    const cx = .51 * s;
    eyes.box(E, cx, .08, .857, .254, .364, .092);
    eyes.box(0xffffff, cx - .046, .181, .912, .102, .11, .036);
    smile.box(E, cx, .15, .854, .238, .113, .09);
    for (const d of sides) smile.box(E, cx + d * .144, .055, .854, .104, .14, .09);
    face.box(0xff9273, s * .78, -.182, .845, .31, .178, .069);
  }
  face.box(0xd7582c, 0, -.264, .98, .51, .16, .42);
  face.box(0xff912e, 0, -.102, 1.035, .726, .19, .54);
  face.box(0xffc15e, -.128, -.059, 1.316, .19, .05, .025);
  if (!i) {
    const cap = art.group(head, -.17, .951, 0);
    cap.rotation.z = .107;
    const c = art.batch(cap);
    c.box(0x235785, 0, .093, .05, 1.12, .24, 1.07);
    c.box(0x256fa2, 0, .01, .69, 1.31, .13, .57);
    c.box(0xfffbef, 0, .34, -.04, 1.41, .32, 1.32);
    c.box(0xfffbef, 0, .56, -.04, 1.04, .14, 1.02);
    c.box(0xffb52b, 0, .235, .662, .21, .21, .096);
    c.finish();
  } else {
    face.box(yellow, -.087, 1.075, .05, .38, .3, .46);
    face.box(gold, -.222, 1.274, .05, .238, .133, .4);
    face.box(gold, .197, 1.02, .05, .198, .18, .42);
    if (i === 2) {
      for (const s of sides) face.box(0xec3f67, .32 + s * .27, .889, .777, .348, .421, .242);
      face.box(0xff7975, .32, .889, .852, .25, .248, .225);
    }
  }
  face.finish();
  const looks = { eyes: eyes.finish(), smile: smile.finish() };
  return { actor: folk(actor), head, wings, ...looks, x, y: actor.position.y };
}

export function boat(art, group) {
  const hull = art.batch(group);
  // A clinker hull with cutaway ends, a brass waterline and a red pennant.
  let base = -.2;
  for (const [w, h, d, hex] of [
    [6.4, .45, 2.06, 0x7d3430], [7.28, .32, 2.45, 0xa9442f],
    [8.14, .28, 2.64, 0xce5834], [8.55, .136, 2.68, 0xffcc66],
    [8.82, .31, 2.79, 0x147881], [9.18, .192, 2.9, 0x21989a],
    [9.48, .202, 3.03, 0xffbc5a], [8.98, .1, 2.8, 0xad542f],
  ]) {
    hull.box(hex, 0, base + h / 2, 0, w, h, d);
    base += h;
  }
  for (const s of sides) {
    const x = s * 3.76;
    hull.box(0xffcc6b, x, 1.15, 1.468, .56, .55, .21);
    hull.box(0x193e59, x, 1.15, 1.593, .37, .36, .12);
    hull.box(0x92e4f3, x - .05, 1.21, 1.664, .144, .139, .04);
    hull.box(0xf59940, 4.46 * s, 1.81, 0, .55, .21, 2.88);
  }
  hull.box(0x884a2e, 0, 3.17, -.69, .175, 3.29, .21);
  hull.box(0xffc139, 0, 4.84, -.69, .32, .28, .31);
  hull.box(0xf54837, .51, 4.286, -.69, .89, .7, .111);
  hull.box(0xce3c34, 1.073, 4.202, -.69, .264, .45, .11);
  hull.box(0xfff6cf, .48, 4.27, -.613, .27, .27, .076);
  hull.finish();
}

export function basket(art, group, x, picnic) {
  if (!picnic) {
    const nest = art.prop(group, 'basket', x, 1, 1.504, 1.177, x * .027);
    nest.scale.x = .429;
    nest.scale.z = .302;
    const rim = art.batch(group);
    rim.box(0xffc267, x, 2.153, 2.429, 2.36, .141, .171);
    rim.box(0xf6ad53, x, 1.418, 2.429, 2.39, .102, .172);
    rim.finish();
    return;
  }
  const b = art.batch(group);
  // The top surface is deep enough to count two rows without overlap.
  // The cut corners separate each plate from the checks on the blanket.
  for (const [w, depth, offset] of [[1.82, 4.2, 0], [2.41, 3.64, .001], [2.83, 2.71, .002]]) {
    b.box(0x18878a, x, .402 + offset, 3.38, w, .278, depth);
    b.box(0xffface, x, .58 + offset, 3.38, w, .15, depth);
    b.box(0xc9e9e9, x, .657 + offset, 3.38, w - .28, .02, depth - .69);
  }
  b.finish();
}

export function cargo(art, parent, picnic) {
  if (!picnic) {
    const group = art.group(parent);
    const nut = art.prop(group, 'coconut', 0, -.25, 0, .5);
    nut.scale.y = .207;
    const detail = art.batch(group);
    for (const [x, y] of [[-.08, .01], [.052, .01], [-.014, -.075]]) {
      detail.box(0x492c28, x, y + .028, .342, .075, .077, .036);
    }
    detail.box(0xd79853, -.051, .303, .161, .171, .076, .071);
    detail.finish();
    return group;
  }
  const b = art.batch(parent);
  b.box(0xc86a28, 0, -.117, 0, .69, .19, .55);
  b.box(0xf5a239, 0, .041, 0, .8, .21, .66);
  b.box(0xffc458, 0, .198, 0, .615, .106, .53);
  for (const x of [-.133, .13]) b.box(0xffefaa, x, .202, .088, .097, .127, .414);
  return b.finish();
}
