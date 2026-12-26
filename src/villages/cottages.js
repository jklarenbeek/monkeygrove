// One kit of hand-built voxel houses for the actual coast and the close-ups.
// Each house is one batched mesh, with a separate moving part for the sails.
export function cottage(art, parent, town, index, lit) {
  const group = art.group(parent);
  const { roof, trim, id } = town;
  const centre = index === 1;
  const h = centre ? 1.37 : 1;
  const { box, finish } = art.batch(group);
  const plaster = [0xffe6b1, 0xfff0ce, 0xffd69a][index];
  box(0x89503c, 0, .1, 0, 1.54, .2, 1.33);
  box(plaster, 0, h * .5 + .13, 0, 1.42, h, 1.21);
  for (const sign of [-1, 1]) {
    const x = .484 * sign;
    box(trim, x, .67, .625, .32, .39, .09);
    box(lit ? 0xffe75a : 0x85e2ef, x, .68, .68, .235, .282, .075);
    box(0xfffaf3, x, .68, .72, .045, .28, .035);
    box(roof, x, .46, .74, .41, .093, .25);
    box(0x57b963, x, .52, .78, .35, .08, .125);
    box(0xff5673, x + .087, .59, .786, .106, .11, .13);
    box(0xffd23c, x - .107, .57, .81, .1, .098, .11);
    box(0x935031, .69 * sign, .12 + h * .5, .61, .095, h, .11);
    box(trim, .718 * sign, .69, 0, .082, .4, .44);
    box(lit ? 0xffe070 : 0x75bddd, .753 * sign, .69, 0, .062, .31, .346);
  }
  box(trim, 0, .524, .624, .49, .788, .16);
  box(roof, 0, .497, .72, .37, .711, .06);
  box(0xffd353, .111, .473, .789, .078, .078, .06);
  box(0xefbd78, 0, .083, .79, .65, .166, .35);
  box(0x874c3d, -.46, h + .55, -.29, .263, .83, .278);
  box(0xc95b49, -.46, h + .966, -.29, .349, .15, .34);
  for (let i = 0; i < 6; i++) {
    const y = h + .173 + i * .135, w = 1.8 - i * .277;
    box(i === 0 ? trim : roof, 0, y, 0, w, .15, 1.62);
    box(i === 0 ? trim : plaster, 0, y, .818, w - .245, .148, .06);
  }
  box(trim, 0, h + .662, .856, .248, .231, .103);
  box(lit ? 0xffeb93 : 0x8fddea, 0, h + .665, .922, .129, .113, .067);
  if (lit) {
    box(0x814132, .48, h + .74, 0, .067, 1.11, .067);
    box(0xffbf34, .724, h + 1.21, 0, .52, .28, .072);
    box(0xff6945, .944, h + 1.21, 0, .128, .28, .084);
  }
  if (centre && id === 'bloom') {
    for (const [x, y, size] of [[-.61, 2.12, .92], [.52, 2.29, .88], [-.08, 2.57, 1.16]]) {
      box(0xe2527a, x, y, -.12, size, .54, .87);
      box(0xff94a6, x, y + .199, -.1, size, .35, .98);
      box(0xffc7c1, x, y + .425, -.097, size - .269, .17, .72);
      box(0xffe16b, x + .16, y + .055, .39, .19, .19, .15);
      box(0xa6da58, x - .13, y + .131, .41, .34, .16, .15);
    }
  }
  if (centre && id === 'cape') {
    box(trim, 0, 2.14, -.13, .86, .4, .82);
    box(0xffd769, 0, 2.459, -.13, .627, .36, .59);
    box(0x50cbd6, 0, 2.668, -.13, .89, .14, .82);
    box(0x7be6d6, 0, 2.805, -.13, .67, .14, .62);
    box(0xffdf52, 0, 3.06, -.13, .17, .46, .18);
    box(0xffdf52, 0, 3.09, -.13, .44, .156, .18);
  }
  const walls = finish();
  walls.snow = true;
  walls.puffs = [[-.46, h + 1.06, -.29]]; // smoke.js
  // Only a house with a finished task has its lights on.
  if (lit) walls.glass = [0xffe75a, 0xffe070, 0xffeb93];
  let wheel;
  if (centre && id === 'mill') {
    wheel = art.group(group, 0, 1.923, 1.005);
    const blade = art.batch(wheel);
    for (const s of [-1, 1]) {
      blade.box(0x8b432c, s * .55, 0, 0, 1.16, .081, .085);
      blade.box(0x8b432c, 0, s * .55, 0, .081, 1.16, .085);
      blade.box(0xfff6d2, s * .736, s * .13, 0, .8, .25, .079);
      blade.box(0xfff6d2, -s * .13, s * .736, 0, .25, .8, .079);
      blade.box(0xff9a41, s * 1.059, s * .13, 0, .15, .25, .086);
      blade.box(0xff9a41, -s * .13, s * 1.059, 0, .25, .15, .086);
    }
    blade.box(0xffb226, 0, 0, .1, .272, .272, .236);
    blade.finish();
    wheel.rotation.z = .64;
  }
  return { group, wheel };
}

export function planter(art, parent, plot) {
  const b = art.batch(parent);
  b.box(0x9b472c, 0, .165, 0, 1.65, .33, .71);
  b.box(0xeb8a48, 0, .327, 0, 1.78, .154, .79);
  b.box(0x784235, 0, .405, 0, 1.59, .081, .63);
  const height = [.05, .26, .53, .78, .78][plot.water];
  for (let i = -1; i <= 1; i++) {
    const x = i * .519;
    const h = height * (1 - .18 * Math.abs(i));
    if (!plot.water) b.box(0xffd568, x, .48, 0, .16, .089, .14);
    else {
      b.box(0x31854f, x, .46 + h / 2, 0, .085, h, .09);
      b.box(0x80cc43, x + .097, .424 + h * .65, .015, .225, .111, .14);
      b.box(0x62b855, x - .106, .511 + h * .65, .017, .215, .096, .109);
    }
    if (plot.water < 2) continue;
    const y = .49 + h;
    const colour = [0xff68a4, 0xf54343, 0xfca523][plot.crop];
    if (plot.water === 2) b.box(colour, x, y, 0, .162, .178, .18);
    else if (plot.crop === 0) {
      b.box(colour, x, y, 0, .416, .175, .194);
      b.box(colour, x, y, 0, .178, .408, .193);
      b.box(0xffdf55, x, y, .122, .16, .16, .129);
    } else {
      b.box(colour, x, y, 0, .371, .295, .32);
      b.box(colour, x, y, 0, .288, .38, .31);
      b.box(0xffe98a, x - .091, y + .073, .16, .061, .07, .034);
      b.box(0x77ca39, x + .07, y + .21, 0, .22, .095, .127);
    }
  }
  return b.finish();
}
