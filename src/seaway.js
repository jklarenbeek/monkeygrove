// What the little boats (boats.js) and the balloon (balloon.js) share: the way round the islands, and
// the yellow arrow above something that takes you along.
import { Vector3 } from 'three';

export const STEPS = 144;
const ROOM = 3;

// A closed way round everything that is land, in places of the group.
const ways = new WeakMap();
export function seaway(place) {
  if (!ways.has(place)) ways.set(place, around(place));
  return ways.get(place);
}
function around(place) {
  const { w, d } = place.size, far = Math.hypot(w, d) / 2 + 2;
  const land = (x, z) => place.cellAt(Math.floor(x + w / 2), Math.floor(z + d / 2))
    || place.moored?.some(b => Math.abs(b.x - x) < b.wide && Math.abs(b.z - z) < .5);
  const shore = Array.from({ length: STEPS }, (_, i) => {
    const a = i / STEPS * Math.PI * 2;
    for (let r = far; r > 0; r -= .5) if (land(Math.cos(a) * r, Math.sin(a) * r)) return r;
    return 0;
  });
  // First as wide as the widest neighbour, then smooth. The mean of maxima never cuts a cape.
  const wide = 6, turn = i => (i + STEPS * 2) % STEPS;
  const near = (list, i, f) => f(Array.from({ length: wide * 2 + 1 }, (_, k) => list[turn(i + k - wide)]));
  const reach = shore.map((_, i) => near(shore, i, l => Math.max(...l)));
  const even = reach.map((_, i) => near(reach, i, l => l.reduce((n, v) => n + v, 0) / l.length));
  return even.map((r, i) => {
    const a = i / STEPS * Math.PI * 2;
    return new Vector3(Math.cos(a) * (r + ROOM), 0, Math.sin(a) * (r + ROOM));
  });
}

// A yellow arrow hops above a boat that is close enough to jump aboard.
export function arrow(art, place) {
  const sign = art.group(place.group), b = art.batch(sign, true);
  [[.6, .2, 0], [.42, .14, .14], [.24, .14, .28], [.1, .12, .4]].forEach(([w, h, y]) => {
    b.box(0xfffaf0, 0, -y - .02, 0, w + .1, h + .06, .16);
    b.box(0xffc83d, 0, -y, .03, w, h, .16);
  });
  b.finish();
  sign.visible = false;
  return sign;
}
