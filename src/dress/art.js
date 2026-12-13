import { sculptor } from '../grove/sculptor.js';
import { item } from './catalog.js';
import { looks } from '../atlas/grove.js';

// Voxel units. Face the viewer (+Z). Stamps have real thickness so they
// still read in profile and from behind while exploring.
const ink = 0x24203d, milk = 0xfff8de, rose = 0xff467b, pink = 0xff9fca, red = 0xe43442;
const gold = 0xffb11e, sun = 0xffe33f, lime = 0x9cdf38, leaf = 0x21aa76;
const mint = 0x41ffe4, blue = 0x2074d8, sky = 0x48ceff, plum = 0x5d369f, lilac = 0xab71ff;
const sides = [-1, 1];
function stamp(box, rows, hues, x, bottom, z, step, depth) {
  rows.forEach((row, i) => {
    for (let j = 0; j < row.length; j++) {
      const col = hues[row[j]];
      if (col) box(col, x + (j - (row.length - 1) / 2) * step,
        bottom + (rows.length - i - .5) * step, z, step, step, depth);
    }
  });
}

function headwear(b, id, half) {
  switch (id) {
    case 'duck':
      b(gold, 0, .35, 0, 3.8, 1.2, 3);
      b(sun, 0, 1.45, .2, 3, 1.9, 2.5);
      b(0xff7623, 0, 1.06, 1.7, 1.65, .54, 1.2);
      for (const d of sides) {
        b(ink, d * .86, 1.75, 1.5, .47, .55, .25);
        b(sun, d * 1.95, .6, -.2, .7, .8, 2);
      }
      break;
    case 'bloom':
      b(leaf, 0, .15, 0, 6, .65, 3.4);
      for (const d of sides) {
        b(lime, d * 2.4, .72, 1.72, 1.35, .76, .64);
        b(pink, d * 3.1, .2, 1.68, 1, 1, .9);
      }
      stamp(b, ['.ww.','wyyw','wyyw','.ww.'], { w: milk, y: gold }, 0, -.62, 2.2, .82, .9);
      break;
    case 'hawk':
      for (let i = -2; i <= 2; i++) {
        const h = 3.4 - Math.abs(i) * .68;
        b(i % 2 ? rose : red, 0, h / 2 - .45, i, 1.72, h, 1);
        b(i % 2 ? gold : 0xff6633, 0, h - .34, i, 1.65, .66, 1);
      }
      break;
    case 'sprout':
      b(leaf, 0, 1, 0, .51, 2.8, .51);
      stamp(b, ['....ggg','LL.ggg.','.LLg...'], { L: lime, g: leaf }, 0, 1.45, 0, .74, 1.2);
      break;
    case 'stack':
      for (let i = 0; i < 3; i++) {
        b(0xc36821, 0, i * .79, 0, 5.3, .61, 3.9);
        b(0xffbf55, 0, i * .79 + .33, 0, 5.4, .34, 4);
      }
      b(0x9e3f17, .7, 2.1, .65, 2.85, .24, 2.96);
      b(0x9e3f17, 1.7, 1.47, 2.07, .82, 1.31, .23);
      b(sun, -.45, 2.45, .36, 1.7, .5, 1.6);
      break;
    case 'saturn':
      b(plum, 0, .36, 0, 4, 1.36, 3.6);
      b(lilac, 0, 1.66, 0, 3.95, 1.3, 3.6);
      b(pink, 0, 2.54, 0, 2.3, .5, 2.3);
      for (const d of sides) {
        b(gold, 0, 1.22, 2.35 * d, 7.6, .48, .8);
        b(sun, d * 3.4, 1.22, 0, .8, .48, 4);
      }
      break;
    case 'froggy':
      b(leaf, 0, .31, 0, 7, 1.3, 4);
      b(lime, 0, 1, .24, 5.9, .8, 3.5);
      for (const d of sides) {
        b(lime, 2 * d, 1.8, .7, 2, 2, 2);
        b(milk, 2 * d, 1.9, 1.76, 1.68, 1.68, .25);
        b(ink, 1.8 * d, 1.9, 1.96, .75, .85, .2);
      }
      break;
    case 'disco':
      b(ink, 0, .32, 0, half * 2 + 1, .86, 1.52);
      for (const d of sides) {
        b(plum, d * half, -1.32, 0, .95, 3.8, 1.51);
        b(rose, d * (half + .32), -2.52, .2, 1.71, 3.48, 3.6);
        b(sky, d * (half + 1.21), -2.52, .2, .4, 2.6, 2.7);
        b(ink, d * (half + 1.48), -2.52, .2, .19, 1.8, 1.8);
        for (let i = -1; i < 2; i++) b(mint, d * (half + 1.6), -2.52, .2 + i * .48, .12, i ? .68 : 1.36, .29);
      }
  }
}

function glasses(b, id, gap, nose) {
  if (!id) return;
  if (id === 'moustache') {
    stamp(b, ['..KK.KK..','KKKKKKKKK','.KK...KK.'], { K: 0x422337 }, 0, -2.78, nose + .21, .53, .58);
    return;
  }
  if (id === 'clown') {
    b(red, 0, -1.28, nose + .38, 1.87, 1.52, 1.38);
    b(milk, -.42, -.93, nose + 1.1, .47, .4, .1);
    return;
  }
  const rim = { shades: ink, blush: red, specs: 0x442445, visor: plum, mask: red, goggles: blue }[id];
  if (!rim) return;
  b(rim, 0, .2, .23, gap * 2, .45, .45);
  if (id === 'visor') {
    b(plum, 0, 0, .42, gap * 2 + 2.9, 2.18, .62);
    b(ink, 0, 0, .8, gap * 2 + 2.58, 1.7, .31);
  }
  for (const d of sides) {
    const x = gap * d;
    b(rim, x + 1.26 * d, .41, -.7, .49, .51, 2.06);
    if (id === 'blush') {
      stamp(b, ['.r.r.','rwppp','rpppp','.rpp.','..r..'], { r: red, w: milk, p: rose }, x, -1.28, .5, .59, .54);
    } else if (id === 'specs' || id === 'mask') {
      for (const k of sides) {
        b(rim, x, 1.05 * k, .4, 2.66, .46, .56);
        b(rim, x + k * 1.13, 0, .4, .46, 1.86, .56);
      }
      if (id === 'mask') b(red, x + d * 1.62, .83, .4, .91, 1.48, .58);
    } else if (id === 'visor') {
      b(mint, x, 0, 1, 2.2, .51, .16);
    } else {
      b(rim, x, 0, .47, 2.94, 2.25, .75);
      b(id === 'goggles' ? sky : 0x30274b, x, 0, .9, 2.41, 1.74, .19);
      b(milk, x - .63, .37, 1.03, .57, .57, .12);
      b(id === 'goggles' ? mint : lilac, x - .11, -.13, 1.03, .4, .4, .12);
    }
  }
}

function clothes(b, id, scarf) {
  const pattern = {
    bee: [ink, gold, ink, sun], petals: [rose, pink, pink, rose], rock: [ink, ink, ink, ink],
    overalls: [blue, blue, lime, lime], mariner: [blue, milk, blue, milk],
    star: [plum, lilac, plum, plum], hero: [gold, blue, blue, blue], melon: [leaf, lime, rose, rose],
  }[id];
  if (pattern) {
    pattern.forEach((c, i) => b(c, 0, 1.41 + i * .9, 0, 5.28, .91, 3.4));
    for (const d of sides) {
      b(pattern[3], 3.26 * d, 3.27, .05, 1.57, 1.78, 3.2);
      b(pattern[0], 3.26 * d, 2.23, .05, 1.51, .38, 3.21);
      if (id === 'petals') {
        b(rose, 2.74 * d, 1.64, .1, 1.76, .85, 3.6);
        b(pink, 1.64 * d, 1.32, 1.83, 1.7, .84, .5);
      } else if (id === 'overalls' || id === 'rock') {
        b(id === 'rock' ? 0x645486 : blue, 1.35 * d, 3.54, 1.8, .87, 2.26, .35);
        b(gold, 1.35 * d, 2.94, 2, .45, .45, .2);
      } else if (id === 'melon') b(ink, 1.47 * d, 3, 1.8, .38, .52, .38);
    }
    if (id === 'rock') stamp(b, ['.yy','yy.','.yy','.y.'], { y: sun }, 0, 1.3, 1.96, .52, .56);
    if (id === 'star' || id === 'hero' || id === 'petals') {
      stamp(b, ['..o..','..o..','ooooo','.ooo.','.o.o.'], { o: sun }, 0, 1.64, 1.9, .54, .52);
    }
    if (id === 'mariner') b(red, 0, 3.27, 1.88, 1.35, 1.43, .58);
  }
  if (scarf) {
    b(scarf.color, 0, 4.3, 0, 6.1, 1.17, 4.45);
    b(scarf.color, 1.65, 3.32, 2.35, 1.45, 2.81, .7);
    b(milk, 1.65, 2.3, 2.38, 1.48, .34, .78);
  }
}

function wings(b, id) {
  const wing = {
    butterfly: [['....ppp','..ppwwp','.ppwwwp','pppwwp.','ppppp..','yyppp..','.ypllp.','..pllp.','...pp..'], { p: rose, w: pink, l: lilac, y: sun }],
    bat: [['.....kk','....kk.','..kkkk.','.kkppkk','kkppppk','kkpkpkk','.kk.k.k','..k...k'], { k: ink, p: plum }],
    splash: [['.....m.','....mm.','..mmmb.','.mmmbbb','mmmbbb.','mbbbaa.','.bbaa..','..aa...'], { m: mint, b: blue, a: sky }],
  }[id];
  if (wing) {
    for (const d of sides) stamp((c, x, ...rest) => b(c, d * x, ...rest), wing[0], wing[1], 5.16, 1.42, -2.17, 1, .72);
  } else if (id === 'cape') {
    for (let i = 0; i < 4; i++) b(i === 3 ? gold : red, 0, 4.11 - i, -2.07 - i * .38, 5.96 + i, 1.15, .81);
  } else if (id === 'pack') {
    b(leaf, 0, 3.5, -2.44, 5.34, 4.68, 2.26);
    b(mint, 0, 4.86, -2.74, 5.68, 1.62, 2.18);
    b(gold, 0, 3.91, -3.92, 1.08, 1.13, .52);
    b(0x257383, 0, 2.34, -3.61, 3.84, 1.31, .52);
    for (const d of sides) b(gold, 2.74 * d, 3.81, -.12, .62, 2.84, 4.14);
  } else if (id === 'rocket') {
    for (const d of sides) {
      b(milk, d * 3.61, 3.6, -2.66, 2.67, 4.24, 2.7);
      b(red, d * 3.61, 5.96, -2.66, 2.1, 1.13, 2.1);
      b(sky, d * 3.61, 3.9, -4.1, 1.42, 1.42, .6);
      b(gold, d * 3.61, .91, -2.66, 1.72, 1.36, 1.72);
    }
  } else if (id === 'windup') {
    b(gold, 0, 3.4, -3, 1.37, 1.37, 4);
    stamp(b, ['.yy...yy.','y..y.y..y','y..yyy..y','.yy...yy.'], { y: sun }, 0, 1.74, -5, .86, .9);
  } else if (id === 'rainbow') {
    [rose, gold, lime, mint, lilac].forEach((col, i) => {
      const r = 8.86 - i * .82;
      for (const d of sides) {
        b(col, d * r, 5, -2.7, .83, 5.58, .98);
        b(col, d * (r - .63), 8.3, -2.7, 1.5, 1.1, .98);
      }
      b(col, 0, 9.16 - .1 * i, -2.7, r * 2 - 1.9, 1.16, 1.06);
    });
    for (const d of sides) {
      b(milk, d * 7.86, 2.31, -2.65, 5.21, 1.76, 2.15);
      b(milk, d * 7.86, 3.47, -2.65, 2.32, 1.16, 2.07);
    }
  }
}

export function accessories(group, creature, avatar, book) {
  const id = creature.id;
  const ape = id === 'monkey' || id === 'mimi', tiny = id === 'turtle';
  const scarf = looks[book?.scarf], paint = looks[book?.paint];
  if (!avatar || !(avatar.hat || avatar.face || avatar.coat || avatar.back || scarf || paint)) return;
  const part = k => item(k, avatar[k])?.id;
  const b = sculptor().batch(group);
  let count = 0;
  function anchor(x, y, z, sx = 1, sy = sx, sz = sx) {
    return (c, a, h, f, w, l, d) => {
      count++;
      b.box(c, x + a * sx, y + h * sy, z + f * sz, w * sx, l * sy, d * sz);
    };
  }
  const x = tiny ? .5 : 0;
  const eyes = ape ? 8 : tiny ? 2.6 : id === 'owl' ? 6.5 : 7.5;
  const front = tiny ? 2.5 : ['duckling', 'piglet', 'dragon'].includes(id) ? 1.5 : 2;
  const head = ape ? 11.68 : tiny ? 4.82 : id === 'owl' ? 8.9 : 9.83;
  const gap = ape ? 1.56 : id === 'owl' ? 2.48 : 2;
  const face = anchor(x, eyes, front, tiny ? .52 : 1);
  headwear(anchor(x, head, tiny ? .7 : 0, tiny ? .65 : 1), part('hat'), ape ? 4.85 : 4.25);
  glasses(face, part('face'), gap, front === 2 ? (ape ? 1 : 0) : 1);
  if (paint) for (const d of sides) face(paint.color, d * (gap + .44), -1.46, .14, 1.25, .71, .35);
  clothes(anchor(x, 0, tiny ? .42 : front - 1.4, 1, tiny ? .32 : 1, tiny ? 1.28 : 1), part('coat'), scarf);
  wings(anchor(x, 0, .08, 1, tiny ? .51 : 1, 1), part('back'));
  if (count) b.finish().scale.setScalar(group.userData.voxelScale);
}
