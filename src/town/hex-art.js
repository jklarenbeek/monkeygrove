import { tufts, turf } from './wear.js';

// The SVG tray and the walking surface use the same polygons. One unit here
// is a footstep. Consecutive corners define the outward sides in hex.js.
export const corners = [[3,-5/3], [3,5/3], [0,10/3], [-3,5/3], [-3,-5/3], [0,-10/3]];
const paths = {
  r: ['#ae6a38', '#ffcf73', 1.08],
  w: ['#fdf2be', '#0ea3df', 1.30],
  v: ['#ae402b', '#f87c4b', 1.84],
};

export function landscape(sides, draw, season = 'summer') {
  const [blade, light, petal] = tufts(season);
  function plate(c, h, radius) {
    draw(c, h, corners.map(([x, y]) => [x * radius, y * radius]));
  }
  plate('#e6ab59', -.08, 1);
  plate('#fff0ad', -.05, .978);
  plate(turf(sides === 'gggggg' ? '#6ac869' : '#9bda5d', season), -.02, .94);
  for (const [k, [x, y]] of corners.entries()) {
    const [u, v] = corners[(k + 1) % 6];
    const dx = (u + x) / 2, dy = (y + v) / 2;
    const edge = sides[k];
    const point = (r, w) => [dx * r + (u - x) * w, dy * r + (v - y) * w];
    const stripe = (c, h, start, end, width, offset = 0) => {
      const a = offset - width / 6.66, b = offset + width / 6.66;
      draw(c, h, [point(start, a), point(end, a), point(end, b), point(start, b)]);
    };
    if (edge === 'g') {
      stripe(blade, -.012, .53, .65, .25, -.16);
      stripe(light, -.011, .61, .69, .43, .12);
      stripe(petal, -.01, .69, .78, .23, .09);
      continue;
    }
    const [rim, fill, width] = paths[edge], h = { w: 0, v: .014, r: .028 }[edge];
    stripe(rim, h, -.12, 1, width + .25);
    stripe(fill, h + .006, -.105, 1, width);
    if (edge === 'r') {
      for (const r of [.38, .78]) stripe('#fffbee', h + .012, r, r + .16, .18);
    } else if (edge === 'v') {
      for (const r of [.55, .81]) stripe('#ffd789', h + .011, r, r + .06, width);
      stripe('#fff1aa', h + .012, .62, .8, .1);
    } else {
      stripe('#82f2ff', h + .012, .71, .91, .21, -.09);
      stripe('#e0fcff', h + .012, .37, .55, .14, .09);
    }
  }
  if (sides.includes('w') && sides.includes('r')) {
    const k = sides.indexOf('r'), [x, y] = corners[k], [u, v] = corners[(k + 1) % 6];
    for (let j = -2; j <= 2; j++) {
      const pt = (d, w) => [(x + u) * d + (u - x) * w, (y + v) * d + (v - y) * w];
      const a = j * .06 - .027, b = a + .054;
      draw(j % 2 ? '#a95930' : '#d48343', .045, [pt(a,-.24), pt(b,-.24), pt(b,.24), pt(a,.24)]);
    }
  }
}

// A striped light, shared by the paper lamp and the full-size landing.
export function beacon(lit, box) {
  let out = box(8, 8, 0, 44, 44, 8, '#216075');
  for (let j = 0; j < 5; j++) {
    const x = 12 + j;
    out += box(x, x, 8 + j * 10, 60 - 2*x, 60 - 2*x, 10, j % 2 ? '#ff563c' : '#fff3d4');
  }
  out += box(25, 48, 8, 10, 2, 15, '#1d5763') + box(26, 46, 39, 8, 2, 7, '#21597a');
  out += box(8, 8, 58, 44, 44, 5, '#17657a') + box(16, 16, 63, 28, 28, 17, lit ? '#ffdc39' : '#4886a3');
  for (const x of [15, 42]) for (const z of [15, 42]) out += box(x, z, 63, 3, 3, 17, '#17425a');
  return out + box(11, 11, 80, 38, 38, 5, '#e34b31') + box(17, 17, 85, 26, 26, 6, '#ff7643') +
    box(25, 25, 91, 10, 10, 6, '#ffb935');
}
