import { crops } from '../atlas/grove.js';
import { gardenArt } from '../atlas/garden.js';
import { col, row, colours, lot } from './plan.js';
import { block, model, asphalt } from './models.js';

// Both the paper map and the walk use the saved lot, miniature street
// or the real home plot. The latter is distinct from a decorative flowerbed.
export function design(ref, tiles, plot) {
  if (ref === 'garden') return { id: 'estate', plot };
  if (ref === 'district') return { id: 'district', tiles };
  return tiles[ref];
}

// Keep personal landmarks on the verge when a cart or boat crosses the
// centre. Choose a corner as far as possible from the transport lanes.
export function verge(sides) {
  if (!/[rw]/.test(sides)) return { x: 0, z: 0 };
  const lanes = [[2,0],[1,2],[-1,2],[-2,0],[-1,-2],[1,-2]].filter((_, i) => /[rw]/.test(sides[i]));
  const score = ([x,z]) => Math.max(...lanes.map(([u,v]) => x*u + z*v));
  const [x,z] = [[-1,-1],[1,-1],[1,1],[-1,1],[0,-2],[0,2]].sort((a,b) => score(a) - score(b))[0];
  return { x, z };
}

function district(tiles, b) {
  let out = b(3,3,0,54,54,3,'#f8cb74') + b(4,4,3,52,52,1,'#84cf51','turf');
  tiles.forEach((tile, i) => {
    if (!tile) return;
    const x = 5 + col(i)*10, z = 5 + row(i)*10, c = colours[tile.paint];
    const id = tile.id;
    if (id === 'road') out += b(x,z,4,10,10,1,asphalt[tile.style]) + b(x+3,z+4,5,4,2,1,'#ffec82');
    else if (['wood','park','garden'].includes(id)) {
      out += b(x+3,z+3,4,4,4,6,'#a55c33') + b(x,z,9,10,10,8,c,'paint') + b(x+2,z+2,17,6,6,4,'#67b839','crown');
    } else {
      const h = id === 'flat' ? 22 : id === 'wind' || id === 'wheel' ? 16 : 8;
      out += b(x+1,z+1,4,8,8,h,'#fff1c7') + b(x+3,z+8,4,4,2,h-3,'#39798b') +
        b(x,z,h+4,10,10,4,c) + b(x+2,z+1,h+8,6,8,3,c);
    }
  });
  return out;
}

function garden(plot, b) {
  const crop = crops[plot.crop - 1], cream = '#fff8d9', wood = '#c07a40';
  let out = b(1,7,0,58,46,2,'#9bda4e','turf');
  // A picket fence, stepping stones and the building actually in use.
  for (const x of [3,11,19,27,35,43,51]) out += b(x,6,1,5,4,13,cream);
  out += b(2,8,7,55,3,4,cream);
  if (plot.house != null) {
    const small = (x,z,y,w,d,h,c,kind) => b(18+x*.4,5+z*.4,2+y*.52,w*.4,d*.4,h*.52,c,kind);
    const mill = plot.house === 1;
    if (!mill) out += model(lot(plot.house === 0 ? 'home' : 'shop', 0), false,
      { b: small, top: (x,z,y,w,d,c) => small(x,z,y,w,d,.4,c) });
    if (mill) out += b(25,10,2,10,10,21,wood) + b(22,9,23,16,12,6,'#ef4e36') +
      b(20,21,21,20,2,3,cream) + b(28,21,12,3,2,20,cream);
  } else {
    out += b(27,14,2,4,4,16,wood) + b(20,14,15,20,5,14,cream) +
      b(29,19,16,3,1,8,'#398b4e') + b(26,19,21,9,1,6,'#ff5379');
  }
  for (const z of [28,38,48]) out += b(26,z,2,8,7,2,'#ffebac');
  for (const x of [2,36]) {
    out += b(x,20,2,22,32,5,wood) + b(x+2,22,7,18,28,1,'#77442e');
    if (!crop) {
      for (const z of [25,33,41]) out += b(x+3,z,8,16,4,2,'#a8613e');
      continue;
    }
    const count = crop.count / 2;
    for (let k = 0; k < count; k++) {
      const z = 23 + k*22/(count-1), h = plot.watered ? 9 : 5;
      out += b(x+9,z,8,4,4,h,'#178149') + b(x+5,z,10,6,5,4,'#78d83c') + b(x+12,z,12,5,4,4,'#4ab43d');
      if (plot.watered) out += b(x+7,z-1,17,9,7,7,'#' + crop.colour.toString(16));
    }
  }
  return out;
}

export function siteModel(tile, art) {
  const b = art?.b || block;
  if (tile.id === 'estate') {
    if (!tile.plot.flowers?.some(Boolean)) return garden(tile.plot, b);
    const half = offset => (x, z, y, w, d, h, c, kind) => b(offset + x / 2, 14 + z / 2, y / 2, w / 2, d / 2, h / 2, c, kind);
    return garden(tile.plot, half(0)) + gardenArt(tile.plot, half(30));
  }
  if (tile.id === 'district') return district(tile.tiles, b);
  return model(tile, true, art);
}
