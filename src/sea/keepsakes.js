import { villages } from '../villages/atlas.js';
import { receipts } from './deals.js';
import { numbers } from './isle.js';

// A village keeps its own stop, flower stand or ice cart after its first
// order, even when the island it was for is cleared or built again.
export function keepsakes(place, art, p) {
  const built = new Set();
  place.deliver = () => {
    let mask = 0;
    for (let n = 0; n < numbers; n++) mask |= receipts(p, n);
    villages.forEach(({ x, z }, i) => {
      if (!(mask & (1 << i)) || built.has(i)) return;
      built.add(i);
      const stand = art.group(place.group);
      stand.position.copy(place.worldPos(x + 1, z));
      const { box, finish } = art.batch(stand);
      box(0xad6032, 0, .23, 0, .86, .32, .5);
      box(0xffc653, 0, .39, 0, .93, .08, .58);
      if (i === 0) {
        box(0x1d626b, 0, .49, 0, .8, .14, .2);
        box(0xf78635, .29, .72, 0, .08, .78, .08);
        box(0xffce39, .29, 1.09, 0, .4, .33, .09);
        box(0x287a8a, .29, 1.1, .05, .28, .13, .04);
      } else {
        for (const n of [-1, 0, 1]) {
          box(i === 1 ? 0x359456 : 0xe7a454, n * .26, .54, 0, .09, .26, .09);
          box([0xff715d, 0xffe26b, 0xff97ab][n + 1], n * .26, .71, 0, .22, .2, .22);
        }
        for (const side of [-.35, .35]) box(0x175776, side, .65, -.19, .06, 1, .06);
        for (let j = -2; j < 3; j++) box(j % 2 ? 0xfff3ce : i === 1 ? 0x26bf74 : 0xf76458, j * .2, 1.13, 0, .2, .16, .7);
      }
      finish();
      place.cellAt(x + 1, z).walk = false;
      place.registerPickable(stand, { x: x + 1, z }, { magnet: 14 });
      place.landmarks.set((x + 1) + ',' + z, { x: x + 1, z, kind: 'partner', who: i });
    });
  };
  place.deliver();
}
