import { PALETTE } from '../config.js';

const hills = [0x99d6bf, 0x81c7bb], reeds = [0x238b66, 0x72c967, 0x2cab6f, 0x8dd75c, 0x65be63, 0xacdf72];

function skyline(art, scene) {
  const sky = art.gradient(scene, [0x53baf3, 0x9be5fc, 0xffefbf, 0xffde9d], [14, 2, -3, -20], true);
  sky.position.z = -36;
  art.starlight(scene, -2, -34, .4); // calm lights: children count in front of it
  const b = art.batch(scene, true);
  const disc = art.batch(scene, true);
  for (const [w, h] of [[1.12, 2], [1.71, 1.64], [2, .92]]) disc.box(0xfff9d1, 1.98, -.49, -33, w, h, .09);
  art.sun = disc.finish();
  for (let i = -5; i <= 5; i++) {
    const x = 5 * i + .8, y = 2.49 + 1.3 * Math.sin(i * 5 + 2.6);
    b.box(0xfffdf7, x, y, -30, 2.89, .39, .46);
    b.box(0xfffdf7, x + .24, y + .33, -30, 1.53, .43, .46);
    b.box(0xfffdf7, x + .35, y + .62, -30, .67, .23, .46);
    for (let k = 0; k < 4; k++) {
      b.box(hills[Math.abs(i % 2)], 3.25 * i, -1.32 + k * .29 + Math.sin(i) * .43, -28 + i % 2, 5.2 - k * 1.29, .41, .47);
    }
  }
  const far = art.air(b.finish());
  for (const hill of hills) art.lawn(far, hill, .38);
}

function islandsAtSea(art, scene) {
  const islands = art.group(scene);
  const shore = art.batch(islands);
  for (const s of [-1, 1]) {
    const x = 4.77 * s;
    shore.box(PALETTE.sandDark, x, .046, -20, 4.93, .26, 3.3);
    shore.box(PALETTE.sand, x, .222, -20, 4.5, .15, 2.86);
    shore.box(PALETTE.grass, x, .411, -20.1, 4.02, .26, 2.24);
    art.prop(islands, 'palmSmall', s * 5.63, .51, -20.42, 2.4, .44);
    art.prop(islands, 'bush', s * 4.47, .54, -19.34, .71, -.25);
    art.prop(islands, 'bush', s * 5.58, .54, -19.37, .88, .27);
    art.prop(islands, 'flowerPink', s * 3.02, .54, -19.38, .44);
  }
  art.lawn(shore.finish(), PALETTE.grass);
  art.prop(islands, 'palm', -3.84, .54, -20, 3.4, .32);
  art.prop(islands, 'bush', -3.53, .54, -19.42, .62);
  art.prop(islands, 'lighthouse', 3.56, .54, -20, 2.73, -.37);
  const shine = art.batch(scene, true);
  shine.box(0xffd23c, 3.56, 2.589, -20, .79, .29, .79);
  shine.box(0xfff9c4, 3.56, 2.589, -19.57, .41, .29, .12);
  for (const s of [-1, 1]) {
    shine.box(0xffeb77, 3.56 + s * .77, 2.6, -19.57, .47, .084, .1);
    for (const d of [-1, 1]) shine.box(0xffeb77, 3.56 + s * .59, 2.6 + d * .41, -19.57, .17, .14, .1);
  }
  return { islands, shine: shine.finish() };
}

function seaAndShore(art, scene, picnic) {
  const sea = art.gradient(scene, [0x77daca, 0x3fbbc1, 0x349bbb, 0x146e9c], [23, 3, -12, -43]);
  sea.position.y = -.03;
  const b = art.batch(scene, true);
  for (let i = 1; i < 145; i++) {
    const x = ((i * 3.7419) % 23) - 11.5;
    const z = ((i * 13.157) % 51) - 22;
    b.box(i % 3 ? 0x72d9d3 : 0xb5efe0, x, 0, z, .24 + .63 * Math.abs(Math.sin(i)), .017, .21);
  }
  if (picnic) {
    b.box(PALETTE.sand, 0, .04, 5, 37, .12, 32);
    b.box(PALETTE.grass, 0, .123, 5, 36, .061, 31);
    for (let i = -12; i <= 12; i++) {
      b.box(i % 2 ? 0x74c779 : 0x82cd82, i * 1.6, .16, -9.83 + (i * i % 5), 1.6, .024, 1.46);
    }
    for (let x = -6; x <= 6; x++) for (let z = -3; z < 9; z++) {
      b.box(x % 2 && z % 2 ? 0xe86a5e : x % 2 || z % 2 ? 0xffad98 : 0xfff6d8, x * .87, .182, z * .86, .87, .059, .86);
    }
  } else {
    b.box(0x29869a, 0, .01, .19, 7.24, .011, 2.92);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        b.box(i % 3 ? 0x9ae6dd : 0xf6ffed, s * (i * .56 + .255), .031, 1.66 - .29 * Math.max(0, i - 5), .51, .04, .23);
      }
      b.box(0x9ae6dd, s * 4.43, .031, -.31, .75, .04, .55);
    }
  }
  const mesh = art.ripples(art.air(b.finish(), .5), 144);
  if (picnic) art.lawn(mesh, PALETTE.grass);
  return mesh;
}

function celebration(art, scene) {
  const bow = art.batch(scene, true);
  const colours = [0xff7663, 0xffad41, 0xffea70, 0x69dc90, 0x61b9e8, 0xae91dd];
  // Square voxels on a common grid keep the stripes touching.
  const unit = .143;
  for (let y = 0; y < 24; y++) {
    for (let x = -23; x < 24; x++) {
      const band = 23 - Math.floor(Math.hypot(x, y));
      if (band >= 0 && band < colours.length) bow.box(colours[band], x * unit, y * unit - .672, -23.6, unit, unit, unit);
    }
  }
  const stars = art.batch(scene, true);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
    const x = s * (3.4 + (i % 3) * .532), y = 1.65 + i * .48;
    stars.box(0xfffcab, x, y, 1, .086, .38, .09);
    stars.box(0xfffcab, x, y, 1, .32, .088, .09);
  }
  return { rainbow: bow.finish(), glints: stars.finish() };
}

export function leaves(art, scene, s) {
  const b = art.batch(scene, true);
  for (let i = 0; i < 6; i++) {
    const x = (.17 + i * .3) * s;
    b.box(i < 4 ? 0x238b66 : 0x72c967, x, .15 - i * .074, 0, .315, .63, .43);
    b.box(i < 4 ? 0x2cab6f : 0x8dd75c, x, 1.05 - i * .263, -.25, .31, .633, .32);
    b.box(i < 3 ? 0x65be63 : 0xacdf72, .11 * s, .16 + .26 * i, -.45, .35, .29, .32);
  }
  const mesh = art.air(b.finish(), .7);
  for (const green of reeds) art.lawn(mesh, green, .5);
  return mesh;
}

export function horizon(art, scene, picnic) {
  skyline(art, scene);
  return { ...islandsAtSea(art, scene), waves: seaAndShore(art, scene, picnic), ...celebration(art, scene) };
}
