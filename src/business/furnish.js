import { sculptor } from '../grove/sculptor.js';

// One batch for both walls, shelves and the rug. Everything sits outside
// the walkable area or flush with the floor. Place owns the final geometry.
export function furnish(place) {
  const b = sculptor().batch(place.group);
  const bakery = place.shopId === 'bakery';
  const trim = bakery ? 0x187f80 : 0xb53942;
  const rows = place.zone.rows;
  for (const side of [0, 1]) {
    const count = side ? rows.length : rows[0].length;
    for (let i = 0; i < count; i++) {
      const first = side ? rows[i].indexOf('.') : rows.findIndex(row => row[i] === '.');
      if (first < 0) continue;
      const p = side ? place.worldPos(first, i) : place.worldPos(i, first);
      const box = (c, y, depth, width, height, d) => {
        if (side) b.box(c, p.x + depth, y, p.z, d, height, width);
        else b.box(c, p.x, y, p.z + depth, width, height, d);
      };
      box(0xe4ac73, 1.22, -.59, 1, 2.44, .23);
      box(0x9b5632, .4, -.52, 1, .84, .19);
      box(0x673625, 2.47, -.54, 1, .18, .38);
      box(trim, .84, -.43, 1, .13, .27);
      if (i % 4 === 0) box(0x8c4b35, 1.25, -.43, .23, 2.5, .23);
      else if (i % 4 === 2) {
        box(0xffefb7, 1.64, -.42, .94, 1.31, .12);
        box(0x8bd7df, 1.64, -.35, .76, 1.12, .09);
        box(0xffffd6, 1.64, -.29, .08, 1.12, .06);
        box(0xffffd6, 1.69, -.27, .8, .08, .08);
        box(trim, 2.32, -.31, 1, .26, .32);
      } else {
        for (const h of [1.01, 1.65]) {
          box(0x914825, h, -.3, 1, .11, .38);
          box(bakery ? 0xffc550 : 0xe35437, h + .24, -.25, .75, .33, .29);
          box(bakery ? 0xffda73 : 0x86bd55, h + .43, -.25, .58, .1, .22);
        }
      }
    }
  }
  const rug = place.worldPos(place.spawn.x, place.spawn.z);
  for (const [layer, tint] of [trim, 0xffcf67, trim].entries()) {
    b.box(tint, rug.x, .009 + layer * .005, rug.z, 3.65 - layer * .29, .008, 2.36 - layer * .24);
  }
  b.finish();
}
