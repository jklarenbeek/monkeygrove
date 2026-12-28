import { animal } from './season-art.js';
import { islandTime } from '../seasons.js';
import { renderSettings } from '../state.js';

// Match the three shelf buttons. A milk carton, a shiny apple and a
// scored loaf are built from the same blocks on the shelves and in the bag.
function product(b, id, x, y, z) {
  if (id === 0) {
    b.box(0xec3542, x, y + .33, z, .65, .56, .57);
    b.box(0xfe5852, x, y + .61, z, .47, .12, .48);
    b.box(0xffb99c, x - .16, y + .46, z + .29, .13, .14, .04);
    b.box(0x398342, x + .13, y + .74, z, .33, .16, .2);
  } else if (id === 1) {
    b.box(0xfff8dd, x, y + .46, z, .57, .92, .54);
    b.box(0x44b4e9, x, y + .41, z, .58, .38, .56);
    b.box(0x298bd1, x, y + .97, z, .57, .17, .35);
    b.box(0xe4fdff, x, y + 1.12, z, .56, .14, .1);
  } else if (id === 3) {
    b.box(0xd88433, x, y + .09, z, 1.15, .18, 1);
    b.box(0xffda73, x, y + .2, z, 1.03, .08, .89);
    for (const [dx, dz] of [[-.31, -.18], [.26, -.21], [.07, .23]]) {
      b.box(0xe7442a, x + dx, y + .27, z + dz, .25, .08, .22);
      b.box(0x399345, x + dx + .12, y + .32, z + dz, .17, .05, .09);
    }
  } else {
    b.box(0xcb6327, x, y + .22, z, .92, .39, .53);
    b.box(0xffaf3d, x, y + .43, z, .79, .2, .5);
    for (let k = -1; k <= 1; k++) b.box(0xffdf8a, x + k * .22, y + .5, z, .1, .14, .53);
  }
}

function awning(b, x, y, z, width) {
  for (let i = -4; i <= 4; i++) {
    const tint = i % 2 ? 0xfff2c4 : 0x0d9986;
    b.box(tint, x + i * width, y, z, width, .31, 1.8);
    b.box(tint, x + i * width, y - .24, z + .8, width, .32, .22);
  }
}

export function shopStreet(art, root, now) {
  const b = art.batch(root);
  // Keep the storefronts in the same order as their three touch targets.
  art.prop(root, 'bakeryBuilding', 0, 0, -.77, 3.78, .04);
  art.prop(root, 'pizzeriaBuilding', 3.02, 0, -.68, 3.9, -.17);
  for (let i = -4; i < 5; i++) b.box(i % 2 ? 0xfabd69 : 0xffce84, .83 * i, .03, 1.12, .83, .06, 1.34);
  b.box(0xe0a14a, -3.1, 1.26, -.8, 2.89, 2.54, 1.62);
  b.box(0x6d4332, -3.1, 1.23, .05, 2.61, 2.25, .16);
  b.box(0x248077, -3.1, .49, .43, 2.89, .98, .87);
  b.box(0xffd06a, -3.1, .94, .42, 2.96, .17, 1);
  for (let j = 0; j < 3; j++) product(b, j, -3.95 + .83 * j, 1.03, .4);
  awning(b, -3.1, 2.83, .06, .34);
  product(b, 0, -3.1, 3, .04);
  product(b, 2, 0, 3.79, -.77);
  const wet = now.shelter || now.weather === 'rain';
  if (wet) awning(b, 0, 2.24, 1.14, .61);
  b.finish();
  // Little bulbs under the awning of the greengrocer, who has no windows to light.
  const bulbs = art.batch(root, true);
  for (let i = 0; i < 6; i++) bulbs.box(0xffe08a, -4.3 + i * .48, 2.3 - (i % 2) * .07, .62, .13, .15, .13);
  bulbs.finish();
  const rin = animal(root, 'redpanda', 1.67, -1.96, .1, 1.38);
  const pip = animal(root, 'piglet', 1.42, 0, .1, 1.42);
  const olli = animal(root, 'owl', 1.6, 1.95, .1, 1.35);
  return (dt, t) => {
    rin.rotation.y = now.breeze ? -.48 : .22 + Math.sin(t * 1.5) * .23;
    olli.rotation.y = -.21 + Math.sin(t * 1.2) * .28;
    pip.rotation.y = -.27;
    if (!wet) pip.position.y = .1 + .21 * Math.max(0, Math.sin(t * now.pace * 3));
  };
}

function carrots(b, x, y, z, n) {
  for (let i = 0; i < n; i++) {
    const dx = (i % 4 - 1.5) * .3, dy = (i / 4 | 0) * .2, dz = (i % 2) * .22;
    b.box(0xff8a2b, x + dx, y + .1 + dy, z + dz, .2, .19, .62);
    b.box(0x4aa650, x + dx, y + .14 + dy, z + dz - .4, .17, .14, .24);
  }
}

// Two pans on a beam. The beam leans by what is on it and comes to rest level.
function scales(art, root, b) {
  const stand = art.batch(root), beam = art.group(root, 0, 3.05, 1.3), pans = [-1.75, 1.75].map(x => art.group(root, x, 1.95, 1.3));
  stand.box(0x7c4a2d, 0, 1.36, 1.3, 1.5, .24, .9);
  stand.box(0xe7b04a, 0, 2.2, 1.3, .2, 1.6, .2);
  stand.box(0xffd76a, 0, 3.05, 1.3, .38, .38, .38);
  stand.finish();
  const bar = art.batch(beam);
  bar.box(0xe7b04a, 0, 0, 0, 3.8, .17, .17);
  for (const x of [-1.75, 1.75]) bar.box(0xffd76a, x, 0, 0, .26, .26, .26);
  bar.finish();
  for (const pan of pans) {
    const p = art.batch(pan);
    p.box(0xd4e3e8, 0, 0, 0, 1.6, .12, 1.1);
    p.box(0xa9bcc4, 0, -.09, 0, 1.1, .1, .8);
    for (const x of [-.7, .7]) p.box(0xe7b04a, x * .55, .52, 0, .05, 1, .05);
    p.finish();
  }
  const load = art.batch(pans[0]);
  carrots(load, 0, .06, 0, 10);
  load.finish();
  let drawn = '', stones = null, lean = -.2;
  return (dt) => {
    const key = b.on.join();
    if (key !== drawn) {
      drawn = key;
      if (stones) { stones.removeFromParent(); stones.traverse(o => o.geometry?.dispose()); }
      stones = art.group(pans[1]);
      const s = art.batch(stones);
      b.on.forEach((i, n) => {
        const w = .3 + .1 * (b.weights.length - 1 - i), x = (n % 3 - 1) * .5, y = .06 + (n / 3 | 0) * .42;
        s.box([0x4a6572, 0x5d7c8a, 0x7c9aa6, 0xa3bbc4][i], x, y + w / 2, 0, w, w, w);
        s.box(0xffd76a, x, y + w + .04, 0, w * .4, .08, w * .4);
      });
      s.finish();
    }
    const now = b.on.reduce((sum, i) => sum + b.weights[i], 0), goal = Math.max(-1, Math.min(1, (now - b.goal) / b.goal * 1.6)) * .2;
    lean += (goal - lean) * Math.min(1, dt * 5);
    beam.rotation.z = -lean;
    pans[0].position.y = 1.95 + 1.75 * Math.sin(lean);
    pans[1].position.y = 1.95 - 1.75 * Math.sin(lean);
  };
}

// Sky and sea through a window, by the hour.
const views = { dawn: [0xffd9c2, 0x7fc4d6, 0xfff0b0], day: [0xa9e6ff, 0x35b6d6, 0xfff4a8], dusk: [0xffb38f, 0x5f9fc0, 0xffe08a], night: [0x1d3c66, 0x1f5579, 0xfff3c4] };

// The room around the stall: windows, flags and lamps above it, plants and a rug on the floor. Nothing here
// looks like the goods, and nothing moves, so a child counts only what lies on the counter.
function furnishRoom(room) {
  const { phase } = islandTime(new Date(), renderSettings()), [sky, sea, light] = views[phase], z = -5.3;
  for (const x of [-9.3, -3.1, 3.1, 9.3]) {
    room.box(0xfffaf0, x, 6.05, z, 3.3, 2.7, .1);
    room.box(sky, x, 6.05, z + .1, 2.9, 2.3, .1);
    room.box(light, x + .75, 6.65, z + .16, .5, .5, .04);
    room.box(sea, x, 5.3, z + .16, 2.9, .8, .06);
    room.box(phase === 'night' ? 0x2b6b62 : 0x6cbf77, x - .65, 5.79, z + .18, 1.1, .2, .06);
    room.box(phase === 'night' ? 0x2b6b62 : 0x6cbf77, x - .65, 5.97, z + .18, .6, .2, .06);
    room.box(0xfffaf0, x, 6.05, z + .26, .13, 2.4, .06);
    room.box(0xfffaf0, x, 6.05, z + .26, 3, .13, .06);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) room.box(i % 2 ? 0xfff6dc : 0xf2785c, x + s * (1.62 - i * .2), 6.07, z + .4, .2, 2.6 - i * .12, .06);
    room.box(0xb5673f, x, 7.5, z + .45, 3.9, .14, .1);
    room.box(0xd98b4f, x, 4.67, z + .5, 3.2, .34, .3);
    for (let i = -3; i <= 3; i++) {
      room.box(0x3f9e57, x + i * .42, 4.93, z + .5, .4, .24, .2);
      if (i % 2) room.box([0xff7fa0, 0xffd451][(i + 3) >> 1 & 1], x + i * .42, 5.09, z + .6, .2, .2, .1);
    }
  }
  // Flags in the colours of the awning, on a line that hangs a little between its hooks.
  for (let i = -24; i <= 24; i++) {
    const x = i * .62, y = 8.75 - .34 * Math.sin(Math.PI * ((i + 24) % 12) / 12);
    room.box(0xc98a54, x, y + .3, z, .64, .06, .05);
    room.box([0x0d9986, 0xfff2c4, 0xf2785c][((i % 3) + 3) % 3], x, y + .06, z + .05, .4, .3, .05);
    room.box([0x0d9986, 0xfff2c4, 0xf2785c][((i % 3) + 3) % 3], x, y - .16, z + .05, .2, .16, .05);
  }
  // Boards on the floor, a rug before the counter and a plant on either side.
  for (let i = 0; i < 24; i++) room.box(0xf6c886, 0, -3 - i * .95, -4.7, 500, .07, .05);
  for (let i = -8; i <= 8; i++) for (let k = 0; k < 12; k++) room.box(0xf6c886, i * 3.4 + (k % 2) * 1.7, -2.53 - k * .95, -4.7, .07, .95, .05);
  for (const [w, h, c] of [[7, 1.7, 0x0d9986], [6.5, 1.35, 0xfff2c4], [6, 1, 0x2aa898]]) room.box(c, 0, -3.35, -4.6 + (7 - w) * .1, w, h, .05);
  for (const x of [-4.5, 4.5, -7.6, 7.6]) {
    room.box(0xb5593c, x, -2.62, -4, .86, .9, .3);
    room.box(0xd87a52, x, -2.2, -3.9, 1.04, .22, .3);
    for (const [dx, dy, w, h, c] of [[0, .75, .5, 1.7, 0x3f9e57], [-.42, .5, .5, 1, 0x55b862], [.42, .6, .5, 1.1, 0x55b862], [-.2, 1.35, .44, .7, 0x6fcb74], [.24, 1.2, .4, .6, 0x6fcb74]]) room.box(c, x + dx, -2 + dy, -4.1 + w * .1, w, h, .2);
  }
}

export function shopInterior(art, scene, v) {
  const root = art.group(scene, 0, -1.6, 0);
  const b = art.batch(root);
  // A warm shop interior stays legible at night.
  const room = art.batch(root, true);
  room.box(0x8edace, 0, 3, -6, 500, 300, .5);
  for (let i = -10; i <= 10; i++) room.box(0x80cec4, i * 1.33, 2, -5.6, .35, 100, .1);
  room.box(0xffd798, 0, -52.1, -5, 500, 100, .4);
  room.box(0xe4aa67, 0, -2.05, -5, 500, .22, .4);
  furnishRoom(room);
  room.finish();
  b.box(0x8e462f, 0, -.23, 0, 9.69, .46, 4.2);
  for (let i = -5; i <= 5; i++) b.box(i % 2 ? 0xffce84 : 0xffdf9a, i * .87, .01, 0, .87, .14, 4.15);
  b.box(0x974930, 0, 1.86, -1.77, 9.49, 3.74, .48);
  b.box(0x6bb3a1, 0, 1.31, -1.42, 9.18, 2.43, .22);
  b.box(0xf8b451, 0, 2.43, -1.21, 9.5, .2, 1.11);
  if (v.basket.weights) {
    // One crate for each box from the farm, as many as fit.
    const boxes = Math.min(5, v.profile.farm?.shelf || 0);
    for (let i = 0; i < 5; i++) {
      b.box(0xb9793f, (i - 2) * 1.75, 2.72, -1.1, 1.4, .4, .8);
      b.box(0x8c5230, (i - 2) * 1.75, 2.72, -.68, 1.44, .08, .04);
      if (i < boxes) carrots(b, (i - 2) * 1.75, 2.88, -1.2, 4);
    }
  } else for (let i = -4; i <= 4; i++) product(b, (i + 4) % 3, i, 2.53, -1.15);
  awning(b, 0, 3.95, -1.34, 1.09);
  b.box(0x238884, 0, .56, 1.33, 8.67, 1.13, 1.21);
  b.box(0xffd18c, 0, 1.16, 1.3, 8.87, .19, 1.38);
  for (let i = -4; i <= 4; i++) b.box(0x37b49c, i * .92, .61, 1.97, .68, .69, .09);
  b.finish();
  const rin = animal(root, 'redpanda', 2.52, -3.11, .43, .23);
  const weigh = v.basket.weights && scales(art, root, v.basket);
  const stacks = v.basket.count.map((_, id) => {
    if (v.basket.offers && id < 2) return [];
    const items = [];
    for (let j = 0; j < 3; j++) {
      const item = art.batch(root);
      if (v.basket.offers) product(item, id, -.94 + j * 1.83, 1.26, 1.32);
      else product(item, id, -1.42 + id * 1.94 + j * .62, 1.26, j % 2 ? 1.04 : 1.68);
      items.push(item.finish());
    }
    return items;
  });
  return (dt, t) => {
    weigh?.(dt);
    rin.rotation.y = .25 + Math.sin(t * 1.6) * .16;
    rin.position.y = .43 + .06 * Math.sin(t * 3);
    stacks.forEach((items, i) => items.forEach((item, j) => { item.visible = j < v.basket.count[i]; }));
  };
}
