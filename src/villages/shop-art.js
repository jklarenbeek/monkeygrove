import { animal } from './season-art.js';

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

export function shopInterior(art, scene, v) {
  const root = art.group(scene, 0, -1.6, 0);
  const b = art.batch(root);
  // A warm shop interior stays legible at night.
  const room = art.batch(root, true);
  room.box(0x8edace, 0, 3, -6, 500, 300, .5);
  for (let i = -10; i <= 10; i++) room.box(0x80cec4, i * 1.33, 2, -5.6, .35, 100, .1);
  room.box(0xffd798, 0, -52.1, -5, 500, 100, .4);
  room.box(0xe4aa67, 0, -2.05, -5, 500, .22, .4);
  room.finish();
  b.box(0x8e462f, 0, -.23, 0, 9.69, .46, 4.2);
  for (let i = -5; i <= 5; i++) b.box(i % 2 ? 0xffce84 : 0xffdf9a, i * .87, .01, 0, .87, .14, 4.15);
  b.box(0x974930, 0, 1.86, -1.77, 9.49, 3.74, .48);
  b.box(0x6bb3a1, 0, 1.31, -1.42, 9.18, 2.43, .22);
  b.box(0xf8b451, 0, 2.43, -1.21, 9.5, .2, 1.11);
  for (let i = -4; i <= 4; i++) product(b, (i + 4) % 3, i, 2.53, -1.15);
  awning(b, 0, 3.95, -1.34, 1.09);
  b.box(0x238884, 0, .56, 1.33, 8.67, 1.13, 1.21);
  b.box(0xffd18c, 0, 1.16, 1.3, 8.87, .19, 1.38);
  for (let i = -4; i <= 4; i++) b.box(0x37b49c, i * .92, .61, 1.97, .68, .69, .09);
  b.finish();
  const rin = animal(root, 'redpanda', 2.52, -3.11, .43, .23);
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
    rin.rotation.y = .25 + Math.sin(t * 1.6) * .16;
    rin.position.y = .43 + .06 * Math.sin(t * 3);
    stacks.forEach((items, i) => items.forEach((item, j) => { item.visible = j < v.basket.count[i]; }));
  };
}
