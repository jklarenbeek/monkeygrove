import { does } from './touch.js';

// Nori and Mum are made of the same little wooden blocks as the island.
// One geometry batch per moving piece, owned by this visit's sculptor.
function whale(art, scene, mum = false, crown = false) {
  const root = art.group(scene);
  const a = art.batch(root);
  const skin = mum ? 0x9664dd : 0x18a9e3;
  const dark = mum ? 0x6543af : 0x1363ba;
  const white = 0xfff9df, ink = 0x192449;
  a.box(dark, 0, -.12, 0, 3.96, 1.86, 2.26);
  a.box(skin, 0, .28, 0, 3.96, 1.55, 2.34);
  a.box(skin, 0, 1.08, 0, 3.24, .61, 1.95);
  a.box(skin, 0, .21, 1.18, 3.36, 1.53, .59);
  a.box(white, 0, -.74, 1.11, 3.38, .56, .76);
  a.box(white, 0, -1.02, .38, 2.54, .4, 1.92);
  a.box(ink, 0, -.41, 1.51, .54, .091, .08);
  for (const s of [-1, 1]) {
    a.box(ink, s * .315, -.321, 1.51, .106, .09, .08);
    a.box(ink, s * .94, .22, 1.51, .353, .445, .13);
    a.box(white, s * .94 - .055, .32, 1.6, .128, .15, .076);
    a.box(0xff889c, s * 1.26, -.127, 1.5, .47, .2, .08);
    a.box(skin, s * 2.01, -.53, .85, .53, .39, 1.04);
    a.box(dark, s * 2.37, -.76, .9, .37, .246, .77);
    a.box(0x9fe5ff, s * 1.26, 1.12, .98, .28, .14, .09);
  }
  if (crown) {
    a.box(0xffbf22, 0, 1.52, .31, 1.8, .38, .88);
    for (let i = -1; i <= 1; i++) a.box(0xffdc3e, i * .73, 1.85, .32, .34, i ? .41 : .7, .85);
    a.box(0xff4a66, 0, 1.6, .8, .35, .29, .13);
  }
  a.finish();
  const tail = art.group(root, 1.51, -.18, -1.34);
  const b = art.batch(tail);
  b.box(dark, .57, .2, 0, 1.39, .85, 1.06);
  b.box(skin, 1.12, .88, 0, .66, 1.13, .77);
  for (const s of [-1, 1]) {
    b.box(skin, 1.11 + s * .463, 1.46, 0, .77, .44, .6);
    b.box(dark, 1.11 + s * .75, 1.82, 0, .52, .31, .46);
  }
  b.finish();
  return { root, tail };
}

export function mapWhale(art, scene) {
  const { root, tail } = whale(art, scene);
  root.scale.setScalar(.41);
  return (t, wide, w, h) => {
    root.position.set(w * (wide ? .17 : .25) + .57 * Math.sin(t), (wide ? .12 : -.23) * h + .14 * Math.sin(2 * t), 2);
    tail.rotation.z = .18 * Math.sin(3 * t);
  };
}

function lighthouse(art, scene, lit) {
  const a = art.batch(scene);
  const x = -3.48;
  for (let i = 0; i < 5; i++) {
    const w = 1.86 - i * .195;
    a.box(i % 2 ? 0xf44858 : 0xfff0ce, x, i * .64 - .13, -2, w, .67, w);
    a.box(0x294364, x, i * .64 - .13, -2 + w / 2, .23, .36, .12);
  }
  a.box(0x193559, x, 2.84, -2, 1.69, .28, 1.69);
  a.box(lit ? 0xffe784 : 0x3c77a1, x, 3.35, -2, .97, .86, .94);
  a.box(0xf53f51, x, 3.88, -2, 1.46, .29, 1.46);
  a.box(0xff855d, x, 4.12, -2, .78, .29, .78);
  a.box(0xfbc144, x, 4.43, -2, .17, .42, .17);
  for (let i = 0; i < 3; i++) a.box(0x486598, x, -.72 - i * .35, -2, 2.45 + i * .55, .44, 2.8);
  a.finish();
}

// A second splash reveals the season. Two small meshes are enough even
// when a child keeps pressing the button.
const keepsakes = {
  heart: [0xff6381, ' ** **', '*******', '*******', ' *****', '  ***', '   *'],
  star: [0xffec65, '   *', '  ***', '*******', ' *****', ' *****', ' ** **', ' *   *'],
  spring: [0xff9fdb, '  ***', '  ***', '*** ***', '**   **', '*** ***', '  ***', '  ***'],
  summer: [0xffc025, '*  *  *', ' *   *', '  ***', '* *** *', '  ***', ' *   *', '*  *  *'],
  autumn: [0xff8421, '   *', ' * * *', ' *****', '*******', ' *****', '   *', '   *'],
  winter: [0xa1faff, '*  *  *', ' * * *', '  ***', '*******', '  ***', ' * * *', '*  *  *'],
};
function fountain(art, parent, id) {
  const b = art.batch(parent, true);
  const [ink, ...rows] = keepsakes[id];
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '*') b.box(ink, (x - 3) * .17, (3 - y) * .17, 0, .173, .173, .17);
  }));
  return b.finish();
}

export function nightBay(art, scene, trips, v) {
  const hero = whale(art, scene);
  const family = !!trips;
  const mum = family && whale(art, scene, true, trips >= 2);
  lighthouse(art, does(art.group(scene), 'beam'), v.profile.trail?.beam);
  for (const one of [hero, mum]) if (one) one.root.userData.plays = 'splash';
  hero.root.scale.setScalar(family ? .62 : 1.05);
  hero.root.rotation.y = family ? -.28 : -.24;
  if (mum) {
    mum.root.scale.set(-.83, .83, .83);
    mum.root.rotation.y = .32;
  }
  const sprays = Array.from({ length: 19 }, (_, i) => {
    const b = art.batch(scene, true);
    const tint = trips > 1 ? [0xffed7c, 0xff9ccc, 0x7affea][i % 3] : i % 2 ? 0xcffaff : 0x39e8ff;
    b.box(tint, 0, 0, 0, .129, .22, .174);
    if (i % 3 === 0) b.box(tint, 0, 0, 0, .35, .092, .19);
    return b.finish();
  });
  const prize = art.group(scene);
  prize.visible = family && v.mode === 'discovery' && v.reunited;
  const token = prize.visible && fountain(art, prize, trips >= 3 ? 'star' : 'heart');
  let special;
  let burst = 0;
  return {
    splash(season) {
      burst = 0;
      if (!token || !keepsakes[season]) return;
      special ??= fountain(art, prize, season);
      token.visible = !token.visible;
      special.visible = !token.visible;
    },
    animate(dt, t, calm) {
      burst += dt;
      const rise = calm ? 1 : Math.sin(Math.min(burst * 2.4, Math.PI * .5));
      prize.position.set(.9, .8 + 2.57 * rise, 1);
      prize.rotation.z = Math.sin(t * 3) * .13;
      const bob = .106 * Math.sin(2.21 * t);
      hero.root.position.set(family ? 2.42 : .94, -.64 + bob, .43);
      hero.tail.rotation.z = .17 * Math.cos(3.76 * t);
      if (mum) {
        mum.root.position.set(-.74, -.14 - bob, .13);
        mum.tail.rotation.z = -.13 * Math.sin(2.61 * t);
      }
      sprays.forEach((s, i) => {
        const parent = mum && i % 2 === 0;
        const u = calm ? .14 + i / 27 : (burst * .68 + i * .093) % 1;
        const high = burst < 1.7 && !calm ? 7.7 : 4.2;
        s.position.set((parent ? -.74 : family ? 2.42 : .94) + u * ((i * 13 % 19) - 9) * .224,
          (parent ? 1.1 : family ? .25 : .76) + high * u * (1 - 1.27 * u), .35);
        s.rotation.z = u * 4;
      });
    },
  };
}
