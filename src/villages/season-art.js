import { makeCharacter } from '../entities.js';
import { getCreature } from '../models.js';
import { resting } from '../seasons.js';
import { amount } from './daily.js';

const sides = [-1, 1];
const petals = [0xff647e, 0xffc225, 0xa474ff, 0xff8a35];
const leaf = { spring: 0xff94be, summer: 0x7ad657, autumn: 0xff862d, winter: 0xb5eaff };
const hosts = { buds: 'bunny', pool: 'turtle', market: 'redpanda', mittens: 'owl' };

export function animal(parent, id, height, x, y, z) {
  const friend = makeCharacter(getCreature(id).full, height, null, 'post:' + id);
  friend.position.set(x, y, z);
  parent.add(friend);
  return friend;
}

function shine(b, x, y, z, s, colour = 0xffdf53) {
  b.box(colour, x, y, z, s * .36, s, .12);
  b.box(colour, x, y, z, s, s * .36, .12);
  b.box(0xffffb2, x, y, z + .01, s * .54, s * .54, .13);
}

function snowman(b, x, y, z) {
  b.box(0xc8eeff, x, y + .33, z, .72, .67, .64);
  b.box(0xecfcff, x, y + .92, z, .59, .54, .56);
  b.box(0xee4762, x, y + .65, z, .76, .13, .73);
  b.box(0x235c84, x, y + 1.22, z, .74, .11, .69);
  b.box(0x338ca1, x, y + 1.36, z, .51, .22, .45);
  for (const s of sides) b.box(0x1e3547, x + s * .15, y + 1, z + .29, .09, .11, .04);
  b.box(0xff8234, x, y + .89, z + .36, .12, .09, .2);
}

function acorn(b, x, y, z) {
  b.box(0xfdb040, x, y, z, .38, .48, .38);
  b.box(0x9c5033, x, y + .21, z, .5, .19, .45);
  b.box(0x794134, x + .06, y + .35, z, .09, .15, .12);
}

// Build the little awning, umbrella or clothing once per weather change.
// Everything stays on the resident's own plot, outside the garden buttons.
function dress(art, group, friend, now) {
  const h = friend.userData.headH, x = -.49;
  if (now.shelter || now.weather === 'rain') {
    const b = art.batch(group);
    const roof = now.shelter, w = roof ? 2.75 : 2.27, y = h + .39;
    if (roof) {
      for (const s of sides) b.box(0x87532b, x + s * 1.07, y / 2, 1, .13, y, .14);
    } else b.box(0x874125, x + .59, y - .69, 1.79, .085, 1.48, .09);
    for (let i = -3; i <= 3; i++) {
      const dh = (3 - Math.abs(i)) * (roof ? .08 : .14);
      b.box(i % 2 ? 0xff3963 : 0xffec6a, x + i * w / 7, y + dh, 1.49, w / 7, .24, 1.72);
    }
    b.finish();
  }
  if (now.breeze || now.weather === 'snow') {
    const scarf = art.batch(friend);
    scarf.box(0xe83e5d, 0, h * .41, .15, h * .91, .21, .78);
    scarf.box(0xff5d68, .68, h * .36, .51, .64, .18, .16);
    scarf.box(0xffcd43, 1.07, h * .36, .51, .19, .19, .17);
    scarf.finish();
  }
  if (now.weather === 'fog') {
    const light = art.batch(friend, true);
    light.box(0x69412f, .72, .62, .68, .48, .69, .36);
    light.box(0xffed75, .72, .62, .7, .5, .47, .39);
    shine(light, .72, .62, .99, .68);
    light.finish();
  }
}

// Each villager keeps a work spot beside the planter. The lamp comes
// on at dusk and nocturnal Olli watches over the other villages.
export function chores(art, { group, friend }, town, now, stars) {
  const { phase, season, pace } = now;
  dress(art, group, friend, now);
  const dark = phase === 'dusk' || phase === 'night' || now.weather === 'fog' || now.shelter;
  const asleep = resting(town.friend, now);
  const post = art.batch(group);
  const x = .76, z = 1.54;
  if (season === 'winter') snowman(post, x, .01, z);
  if (season === 'spring') art.prop(group, 'flowerYellow', x, .03, z, 1.06);
  if (season === 'autumn' || season === 'summer') {
    const fall = season === 'autumn';
    post.box(fall ? 0x9a4f26 : 0x229bbb, x, .33, z, .68, .59, .6);
    post.box(fall ? 0xf39841 : 0x6aedff, x, .6, z, .81, .13, .72);
    if (fall) for (const s of sides) acorn(post, x + s * .216, .72, z);
    else post.box(0xffba39, x, .7, z, .17, .87, .19);
  }
  post.box(0x834326, -2.91, 1.05, 1.15, .12, 2.15, .11);
  post.box(0xaf5033, -2.91, 2.32, 1.15, .61, .15, .61);
  post.finish();
  const lamp = art.batch(group, true);
  lamp.box(dark ? 0xffed75 : 0xffe6c6, -2.91, 2.01, 1.15, .43, .49, .43);
  if (dark) shine(lamp, -2.91, 2.01, 1.4, .76);
  if (stars) shine(lamp, -1.9, 1.81, 1.16, .51);
  lamp.finish();
  return (time) => {
    const t = time * pace, work = .5 + .5 * Math.sin(t * 2.62);
    const busy = phase === 'day' && !asleep && !now.shelter && now.weather !== 'rain';
    friend.rotation.z = now.breeze ? .11 + work * .09 : 0;
    friend.rotation.y = asleep ? -.25 : dark ? -.83 + .35 * Math.sin(t) : busy ? .48 + .39 * work : .21 * Math.sin(t);
    friend.rotation.x = asleep ? .38 : phase === 'dawn' ? -.17 : busy ? .26 * work : -.08;
    friend.scale.y = asleep || now.shelter ? .73 : 1;
    friend.position.y = .037 + (asleep ? 0 : phase === 'dawn' ? .19 * work : .04 * work);
    friend.position.x = -.52 + (busy ? .31 * work : 0);
  };
}

function starTree(art, root, season, stars) {
  const b = art.batch(root), light = art.batch(root, true);
  b.box(0x773d39, 0, 1.6, -.73, .8, 3.2, .8);
  b.box(0xa8593b, -.18, 1.35, -.28, .29, 2.7, .17);
  for (const s of sides) {
    b.box(0x8e4733, s * .57, .21, -.57, .52, .43, .81);
    b.box(0x884234, s * .83, 2.53, -.67, 1.22, .43, .51);
    b.box(0x8d4932, s * 1.47, 2.82, -.67, .39, .87, .52);
  }
  for (const [x, y, w] of [[-1.6, 3.13, 2.64], [1.73, 3.27, 2.77], [0, 4.07, 3.35]]) {
    b.box(0x227e73, x, y - .39, -.75, w * .91, .85, 1.48);
    b.box(leaf[season], x, y, -.77, w, 1.06, 1.84);
    b.box(leaf[season], x - .2, y + .68, -.75, w * .63, .53, 1.53);
    b.box(0xfff3ce, x - .42, y + .31, .173, .27, .16, .12);
  }
  for (let i = 0; i < 8; i++) {
    const x = (i % 2 ? 1 : -1) * (Math.floor(i / 2) * .652 + .34);
    const y = 2.05 + (i % 4) * .21;
    b.box(0x884527, x, (y + 3.41) / 2, .28, .05, 3.41 - y, .09);
    if (i < stars) shine(light, x, y, .38, .57);
    else b.box(0x248067, x, y, .28, .16, .18, .16);
  }
  b.finish();
  shine(light, 0, 5.19, -.58, stars >= 8 ? 1.16 : .68);
  return light.finish();
}

// The guest casts one little voxel motif. All copies share a single
// batch, even when a child presses Dance over and over.
function surprise(art, root, guest) {
  const motifs = {
    duckling: ['00100', '00100', '01110', '12111', '01110', 0x4fe9ff],
    redpanda: ['00100', '01110', '11211', '01210', '00200', 0xffae38],
    kitten: ['01010', '12111', '11111', '01110', '00100', 0xff456d],
    turtle: ['01110', '12001', '10001', '10001', '01110', 0x82ffff],
    dragon: ['01110', '12221', '23032', '30003', '00000', 0xff617d],
    piglet: ['00110', '00101', '00100', '11100', '11100', 0xff80bf],
    owl: ['01110', '11000', '12000', '11000', '01110', 0xffdb43],
    bunny: ['00330', '00111', '01120', '11100', '10000', 0xff8930],
  };
  const motif = motifs[guest];
  const b = art.batch(root, true);
  const colours = [0, motif[5], 0xffffb3, 0x56efad];
  for (const s of sides) for (let i = 0; i < 4; i++) {
    const x = s * (i % 2 ? 3.92 : 3.08), y = 1.17 + i * 1.08 + s * .18;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
      const col = colours[motif[r][c]];
      if (col) b.box(col, x + (c - 2) * .137, y + (2 - r) * .137, 2.4, .14, .14, .13);
    }
  }
  const mesh = b.finish();
  mesh.visible = false;
  return mesh;
}

function clearing(art, root, v) {
  const { id, season, guest } = v.visit;
  const won = v.mode === 'gift';
  const lights = starTree(art, root, season, v.profile.starTree?.stars || 0);
  const friends = [animal(root, hosts[id], 2.04, -1.44, .03, 1)];
  if (won) friends.push(animal(root, guest, 1.73, 1.27, .03, 1.16));
  else {
    const box = art.batch(root);
    box.box(0xe7445c, 1.4, .58, 1.04, 1.26, 1.14, 1.08);
    box.box(0xff7970, 1.4, 1.11, 1.04, 1.46, .28, 1.25);
    box.box(0xffda49, 1.4, .64, 1.04, .27, 1.33, 1.32);
    for (const s of sides) box.box(0xffbc22, 1.4 + s * .25, 1.42, 1.04, .39, .36, .32);
    box.finish();
  }
  const motif = won && surprise(art, root, guest);
  let dance = -10;
  return {
    dance(t) {
      dance = t;
      motif.visible = true;
      motif.scale.x *= -1;
    },
    animate(dt, t, calm) {
      const beat = t - dance;
      if (won && motif.visible && !calm) {
        motif.position.y = Math.min(1, beat * 3) - 1 + .21 * Math.sin(beat * 4);
        motif.rotation.z = .056 * Math.sin(beat * 5);
      }
      lights.position.y = .049 * Math.sin(t * 2.37);
      friends.forEach((f, i) => {
        const jump = !calm && beat < 2;
        const hop = jump ? Math.abs(Math.sin(beat * 2 * Math.PI)) : 0;
        f.rotation.y = (i ? -1 : 1) * (.28 + .15 * Math.sin(2 * t));
        f.rotation.z = jump ? (i ? 1 : -1) * .32 * Math.sin(beat * Math.PI * 3) : 0;
        f.position.y = .03 + .71 * hop + .066 * Math.abs(Math.sin(t * 2.6 + i));
      });
    },
  };
}

function bouquet(art, parent, x, n) {
  const b = art.batch(parent);
  for (let i = 0; i < n; i++) {
    const dx = x + (i - (n - 1) / 2) * .19, h = i % 2 ? 1.66 : 1.18;
    b.box(0x259c68, dx, h / 2, 1.13, .08, h, .12);
    b.box(petals[n - 1], dx, h, 1.13, .32, .2, .21);
    b.box(petals[n - 1], dx, h, 1.13, .21, .37, .22);
    b.box(0xfff4aa, dx, h, 1.26, .12, .12, .06);
  }
  return b.finish();
}

export const potX = (i, unit) => (i - unit.length - .5) * 9.17 / (unit.length * 2 + 2);

function garden(art, root, b) {
  const pots = art.batch(root);
  const choices = [];
  for (let i = 0; i < b.unit.length * 2 + 2; i++) {
    const x = potX(i, b.unit), slot = i - b.unit.length * 2;
    pots.box(0xa64c33, x, .35, 1.13, .58, .62, .55);
    pots.box(slot < 0 ? 0xef8948 : 0xffda55, x, .68, 1.13, .78, .17, .69);
    if (slot < 0) bouquet(art, root, x, b.unit[i % b.unit.length]);
    else choices.push(b.options.map((n) => bouquet(art, root, x, n)));
  }
  pots.finish();
  const bee = art.group(root, 0, 3.4, 1.45);
  const stripes = art.batch(bee);
  stripes.box(0xffc737, 0, 0, 0, 1.18, .7, .69);
  for (const s of sides) {
    stripes.box(0x5d3637, s * .27, 0, 0, .18, .73, .72);
    stripes.box(0xd0ffff, s * .28, .53, -.11, .45, .55, .28);
  }
  stripes.box(0x382f37, .47, .12, .36, .1, .14, .1);
  stripes.finish();
  return (dt, t) => {
    bee.position.x = 2.7 * Math.sin(t * .93);
    bee.position.y = 3.4 + .21 * Math.sin(t * 3.26);
    choices.forEach((row, i) => row.forEach((mesh, n) => { mesh.visible = b.picks[i] === n; }));
  };
}

function pool(art, root, b) {
  const tank = art.batch(root);
  for (const s of sides) {
    tank.box(0x177596, 2.88 * s, 1.74, .1, .23, 3.45, 1.82);
    tank.box(0xffcd48, 2.88 * s, 3.45, .1, .44, .12, 2.01);
  }
  tank.box(0x185987, 0, 1.71, -.82, 5.72, 3.41, .15);
  for (let i = 1; i < b.goal; i++) {
    tank.box(0xfff9d6, -2.49, 3.42 * i / b.goal, 1.08, i % 5 ? .47 : .95, .045, .12);
  }
  tank.finish();
  const level = art.group(root);
  level.scale.y = 0;
  const water = art.batch(level, true);
  water.box(0x15bdd8, 0, .5, .08, 5.54, 1, 1.71);
  water.box(0x8affed, 0, 1, .08, 5.53, .042, 1.75);
  water.finish();
  const duck = animal(root, 'duckling', 1.53, .52, 0, .29);
  return (dt, t, calm) => {
    const depth = 3.42 * Math.min(1.09, amount(b) / b.goal);
    level.scale.y += (depth - level.scale.y) * (calm ? 1 : Math.min(1, dt * 10));
    duck.position.y = level.scale.y + .05;
    duck.rotation.z = Math.sin(t * 2.3) * .083;
  };
}

function stall(art, root, b) {
  const market = b.id === 'market';
  const wood = art.batch(root);
  for (const s of sides) wood.box(0x9a543b, s * 3.47, 2.04, -.44, .23, 4.05, .26);
  animal(root, market ? 'redpanda' : 'owl', 2.46, 0, market ? .49 : .04, -.56);
  if (market) {
    for (let i = -4; i <= 4; i++) {
      const c = i % 2 ? 0xfff4b7 : 0xf35749;
      wood.box(c, i * .89, 4.05, .05, .89, .32, 2.31);
      wood.box(c, i * .89, 3.72, 1.09, .89, .48, .29);
    }
    wood.box(0x91422d, 0, .51, .93, 7.63, 1.04, .79);
    wood.box(0xffab5d, 0, 1.08, .93, 7.93, .26, 1.34);
    for (const s of sides) for (let i = 0; i < 3; i++) acorn(wood, s * (1.84 + i * .55), 1.48, .93);
  } else {
    wood.box(0x693951, 0, 3.88, 0, 7.09, .093, .16);
    for (const s of sides) snowman(wood, s * 2.15, .04, 1);
  }
  wood.finish();
  const pieces = b.options.map((_, i) => {
    const piece = art.batch(root);
    if (market) {
      piece.box(0xffbd30, 0, 0, 0, .65, .21, .51);
      piece.box(0xffffae, 0, .11, 0, .54, .04, .47);
    } else {
      const c = petals[Math.floor(i / 2)];
      piece.box(c, 0, 0, 0, .49, .76, .28);
      piece.box(c, i % 2 ? -.3 : .3, -.06, 0, .22, .36, .29);
      piece.box(0xfffaff, 0, .32, 0, .54, .17, .33);
      piece.box(0x90503d, 0, .45, 0, .1, .36, .13);
    }
    const mesh = piece.finish();
    mesh.position.set(market ? 0 : (i - (b.options.length - 1) / 2) * .77, market ? 1.35 + i * .24 : 3.39, market ? 1.47 : .06);
    return mesh;
  });
  return (dt, t) => pieces.forEach((m, i) => {
    m.visible = i < (market ? b.picks : b.pairs).length;
    if (!market) m.rotation.z = Math.sin(t * 2 + i * .7) * .088;
  });
}

export function seasonalScene(art, root, v) {
  for (const side of sides) {
    art.prop(root, 'palmSmall', side * 3.88, .01, -1.15, 2.68, side * .52);
    art.prop(root, 'bush', side * 3.76, .01, -.41, 1.17);
    art.prop(root, 'flowerPink', side * 3.94, .02, .38, .54);
  }
  if (!v.task) return clearing(art, root, v);
  const build = { pool, buds: garden, market: stall, mittens: stall }[v.task.id];
  return { animate: build(art, root, v.task) };
}
