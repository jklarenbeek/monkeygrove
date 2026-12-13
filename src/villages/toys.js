// Motion is attached to the objects that represent the quantities. The frog
// moves across the same seven positions as the labels. Both pans hang level.
import { weight } from './boards.js';

export const padX = (i) => (i - 3) * 1.35;
const sides = [-1, 1];

export function frogRun(art, scene, board) {
  const pads = art.batch(scene);
  for (let i = 0; i < 7; i++) {
    const x = padX(i);
    for (const [w, depth] of [[1.14, 1.07], [.8, 1.65]]) {
      pads.box(0x26785c, x, -.85, 1, w, .29, depth);
      pads.box(i === board.target ? 0xffc42b : 0x8cdd55, x, -.68, 1, w, .127, depth);
    }
    pads.box(0xb8ed62, x - .26, -.603, .91, .126, .03, .55);
  }
  pads.finish();
  const frog = art.group(scene, padX(board.pos), -.595, 1);
  const f = art.batch(frog);
  f.box(0x55be58, 0, .39, 0, .85, .62, .59);
  f.box(0xc9f08f, 0, .285, .2, .54, .38, .31);
  f.box(0x76da49, 0, .71, .05, 1.07, .53, .78);
  f.box(0x195044, 0, .565, .47, .28, .055, .074);
  for (const s of sides) {
    f.box(0x46aa47, s * .43, .154, .11, .33, .239, .715);
    f.box(0xff9a73, s * .409, .683, .447, .171, .093, .057);
    f.box(0x76da49, s * .313, 1.007, .138, .42, .41, .517);
    f.box(0xfffce9, s * .313, .984, .397, .322, .31, .173);
    f.box(0x113344, s * .313, .993, .499, .188, .25, .143);
    f.box(0xffffff, s * .313 - .047, 1.06, .579, .07, .07, .033);
  }
  f.finish();
  const bug = art.group(scene, padX(board.target), .27, 1);
  const fly = art.batch(bug, true);
  fly.box(0xff9b27, 0, 0, 0, .339, .411, .28);
  fly.box(0xfffb84, 0, .056, .166, .27, .244, .15);
  for (const s of sides) fly.box(0xc4ffff, s * .236, .183, 0, .239, .161, .179);
  fly.finish();
  let elapsed = 1, start = 0, at = board.pos;
  return (dt, t, calm) => {
    if (at !== board.pos) {
      at = board.pos;
      start = frog.position.x;
      elapsed = 0;
    }
    elapsed = calm ? 1 : Math.min(1, elapsed + dt / .33);
    const jump = Math.sin(elapsed * Math.PI);
    frog.position.x = start * (1 - elapsed) + padX(at) * elapsed;
    frog.position.y = -.595 + jump * 1.59;
    frog.rotation.y = Math.sign(padX(at) - start) * jump * .58;
    bug.position.y = .27 + Math.sin(t * 3.2) * .17;
    bug.rotation.z = Math.cos(t * 3.1) * .16;
  };
}

export const fruitColours = [0xff624a, 0xfbba36, 0x94d545, 0xbb7dec];
export function balance(art, scene, board) {
  const pivot = art.group(scene, 0, .346, 1);
  const fixed = art.batch(scene);
  fixed.box(0x784635, 0, -.346, 1, .34, 2.58, .38);
  fixed.box(0x993c2b, 0, -1.72, 1, 2.14, .29, 1.13);
  fixed.box(0xffbc38, 0, -1.48, 1, 1.42, .24, .91);
  fixed.finish();
  const beam = art.batch(pivot);
  beam.box(0x147988, 0, 0, 0, 6.32, .254, .364);
  beam.box(0xffc155, 0, .086, .088, 6.39, .113, .415);
  beam.box(0xffae26, 0, .01, .28, .62, .62, .343);
  beam.box(0xffdf7c, 0, .01, .468, .397, .397, .21);
  beam.finish();
  const pans = sides.map((sign) => {
    const hanger = art.group(pivot, sign * 2.81);
    const pan = art.batch(hanger);
    for (const s of sides) pan.box(0x9c5e35, s * 1.298, -.687, 0, .094, 1.426, .09);
    pan.box(0xf7a035, 0, -1.39, 0, 2.97, .233, 1.31);
    pan.box(0xba5537, 0, -1.55, 0, 2.51, .18, 1.18);
    if (sign > 0) {
      pan.box(0x235274, 0, -.899, 0, 1.52, .736, .88);
      pan.box(0x438ab1, 0, -.49, 0, 1.088, .216, .653);
      pan.box(0xffc94a, 0, -.89, .465, .586, .4, .11);
    }
    pan.finish();
    return hanger;
  });
  const fruits = fruitColours.map((colour, i) => {
    const f = art.batch(pans[0]);
    const x = (i - 1.5) * .551;
    f.box(colour, x, -.964, 0, .509, .398, .49);
    f.box(colour, x, -.96, 0, .384, .604, .494);
    f.box(0xffeaaa, x - .107, -.862, .241, .103, .091, .043);
    f.box(0x72ba40, x + .088, -.619, 0, .289, .13, .17);
    return f.finish();
  });
  pivot.rotation.z = -.16;
  return (dt, t, calm) => {
    const target = Math.max(-.191, Math.min(.191, (weight(board) - board.goal) * .21 / board.goal));
    pivot.rotation.z += (target - pivot.rotation.z) * (calm ? 1 : 1 - Math.exp(-dt * 10));
    for (const pan of pans) pan.rotation.z = -pivot.rotation.z;
    fruits.forEach((f, i) => { f.visible = !!(board.selected & (1 << i)); });
  };
}

export function celebration(art, scene, gift) {
  const group = art.group(scene);
  const b = art.batch(group, true);
  for (const s of sides) for (let i = 0; i < 14; i++) {
    const x = s * (2.43 + (i * 3.41 % 2.04)), y = i * .346 - 1.37;
    const c = [0xffda46, 0xff8664, 0x8bfaf3, 0xfff5ac][i % 4];
    if (gift === 'song') {
      b.box(c, x, y, 3, .159, .104, .094);
      b.box(c, x + .067, y + .09, 3, .049, .227, .068);
    } else {
      b.box(c, x, y, 3, .212, .071, .07);
      b.box(c, x, y, 3, .069, .25, .075);
    }
  }
  b.finish();
  return group;
}
