import * as T from 'three';
import { makeCharacter } from '../entities.js';
import { getCreature, CHARS } from '../models.js';
import { sculptor } from '../grove/sculptor.js';
import { shopStreet, shopInterior } from './shop-art.js';
import { chores, seasonalScene } from './season-art.js';
import { toys } from './festival.js';
import { nightBay, mapWhale } from './nori.js';
import { journey } from './moon.js';
import { fly, mapPlane } from './plane.js';
import { cottage, planter } from './cottages.js';
import { seaside } from './seaside.js';
import { route, shallow } from './lagoon.js';
import { findGlass } from '../lamps.js';
import { activities, paint, stopIndex, villages, yard } from './atlas.js';
import { does, Hops, near } from './touch.js';
import { balance, celebration, frogRun } from './toys.js';

const hues = [
  [0x4398ea, 0x7ad4fa, 0xffe6a8, 0x7ec5ac, 0x22a2bd, 0x155386],
  [0xf49383, 0xffb98a, 0xffefac, 0x9aca7c, 0x49b8aa, 0x196588],
  [0x082b40, 0x21617b, 0xf6a667, 0x37757a, 0x1b6380, 0x0b344b],
];

function background(art, scene, town, map, night) {
  const idx = night || town?.id === 'cape' ? 2 : town?.id === 'bloom' ? 1 : 0;
  const [high, low, dawn, hill, sea, deep] = hues[idx];
  const colours = map ? [0x8be3ce, 0x39cacc, 0x1297bd, 0x1465a5] : [high, low, dawn, sea, deep, deep];
  const horizon = night ? -3.4 : .26;
  const sky = art.gradient(scene, colours, map ? [40, 6, -2, -26]
    : [35, 4.7, horizon, horizon - .16, -8, -50], true, map);
  sky.position.set(0, -6.25, -25);
  const clouds = art.batch(scene, true);
  const waves = art.batch(scene, true);
  if (!map) {
    for (let i = -7; i <= 7; i++) {
      const x = 4.19 * i - .94;
      const h = Math.abs(Math.sin(i * 5.86)) * .78;
      for (let j = 0; j < 5; j++) {
        clouds.box(hill, x, horizon + h * j / 3 + j * .189, -23, 5.32 - j * 1.06, .48, .08);
      }
      if (!night) {
        const y = 2.92 + Math.sin(i * 2.3) * .75;
        const tint = idx === 2 ? 0xf7a1b0 : 0xfff9e3;
        clouds.box(tint, x, y, -20, 2.93, .165, .16);
        clouds.box(tint, x - .26, y + .17, -20, 1.67, .216, .15);
        clouds.box(tint, x - .44, y + .34, -20, .79, .205, .14);
      }
    }
    const disc = art.batch(scene, true);
    for (const [w, h] of [[.72, 1.41], [1.18, 1.13], [1.43, .71]]) {
      disc.box(0xfff6b6, 3.21, 3.85, -21, w, h, .09);
    }
    art.sun = disc.finish();
    art.sun.position.y = -5.47;
    // The light of the sun lies on the water as a path towards the viewer. It goes when the sun goes.
    const path = art.batch(art.sun, true);
    for (let i = 0; i < 46; i++) {
      const down = (i / 46) ** 1.5, y = horizon - .12 - down * 9.4;
      path.box(i % 3 ? 0xfff0b0 : 0xfffbe2, 3.21 + ((i * 7.31) % 2 - 1) * (.42 + down * 1.5) - down * 1.2, y, 3.1, .16 + (i * .37) % .4 + down * .3, .045 + down * .05, .05);
    }
    art.glitter = path.finish();
    // High in the sky, above the roofs, long thin clouds drift by.
    if (!night) {
      const high = art.batch(scene, true);
      for (const [x, y, w] of [[-12.4, 5.9, 2.6], [-7.6, 6.5, 1.9], [-2.4, 6.15, 2.8], [3.1, 6.75, 2.1], [8.2, 5.95, 2.5], [13.1, 6.6, 2]]) {
        high.box(idx === 2 ? 0xf7a1b0 : 0xfffdf4, x, y, -20.5, w, .16, .1);
        high.box(idx === 2 ? 0xf7a1b0 : 0xfffdf4, x + .2, y + .15, -20.5, w * .58, .15, .1);
        high.box(idx === 2 ? 0xf7a1b0 : 0xfffdf4, x - w * .32, y - .14, -20.5, w * .5, .12, .1);
      }
      art.drift = art.air(high.finish());
      art.drift.position.y = -5.47;
    }
    art.starlight(scene, horizon - 5.47, -22);
  }
  for (let i = 0; i < 185; i++) {
    const x = i * 7.676 % 39 - 19.5;
    const y = (map ? 16 : horizon - .8) - i * 13.11 % (map ? 34 : 18);
    waves.box(map ? 0x73ddde : idx === 2 ? 0x6683c3 : 0x68d2cd, x, y, -18, .29 + i % 5 * .127, .06, .05);
  }
  const far = art.air(clouds.finish());
  far.position.y = -5.47;
  if (!map && !night) art.lawn(far, hill, idx === 2 ? .25 : .38);
  const wave = art.ripples(art.air(waves.finish(), .5), 185);
  wave.position.y = -4.5;
  return wave;
}

function islet(art, parent, w, d, colour, y = 0) {
  const b = art.batch(parent);
  for (const [height, tint, offset] of [[-.64, 0x247990, .28], [-.46, 0xd98051, .12],
    [-.28, 0xffd074, .22], [-.114, colour, -.07]]) {
    b.box(tint, 0, height + y, 0, w + offset, .22, d * .67);
    b.box(tint, 0, height + y, 0, w * .818, .225, d + offset);
  }
  // A line of foam in front, where the sea washes against it.
  for (const [long, z] of [[w * .818 + .5, d / 2 + .16], [w + .36, d * .335 + .12]]) b.box(0xa9ece2, 0, y - .735, z, long, .07, .16);
  art.lawn(b.finish(), colour);
  if (!y) shallow(art, parent, w, d);
}

function actor(art, parent, id, height, x, y, z) {
  const friend = makeCharacter(id === 'crab' ? CHARS.crab : getCreature(id).full, height, null, 'post:' + id);
  friend.position.set(x, y, z);
  parent.add(friend);
  const shade = art.batch(parent, true);
  shade.box(0x589853, x, y + .008, z, height * .78, .031, height * .38);
  shade.finish();
  return friend;
}

function buildTown(art, parent, town, post, wheels, small) {
  const plot = yard(post, town.id);
  const site = paint(town, plot);
  const group = art.group(parent);
  const grass = [0x86d462, 0xa2d751, 0x4dbc93][villages.indexOf(town)];
  islet(art, group, 9.42, 4.41, grass);
  for (const [i, x] of [-2.504, 0, 2.504].entries()) {
    const { group: house, wheel } = cottage(art, group, site, i, !!post.plays[stopIndex(town.id, activities[i])]);
    house.position.set(x, 0, i === 1 ? -1.02 : -.516);
    house.rotation.y = -x * .137;
    house.scale.setScalar(i === 1 ? 1.218 : 1.024);
    if (wheel) wheels.push(wheel);
    if (!small) does(house, activities[i]);
  }
  for (const s of [-1, 1]) {
    art.prop(group, 'palmSmall', 3.97 * s, .01, -.87, 2.82, s * .49);
    art.prop(group, 'bush', 3.819 * s, .008, .62, .938, s * .4);
    art.prop(group, 'flowerPink', 3.291 * s, .015, 1.089, .61);
    if (!small) {
      art.prop(group, 'flowerYellow', 3.851 * s, .012, 1.45, .55);
      art.prop(group, 'bush', 1.25 * s, .015, -.21, 1.07, s * .12);
    }
  }
  const planterBox = planter(art, group, plot);
  planterBox.position.set(1.54, .017, 1.21);
  if (!small) does(planterBox, 'garden');
  const mailbox = art.batch(group);
  mailbox.box(0x8a4c30, -1.904, .519, 1.14, .203, 1.041, .205);
  mailbox.box(0xde423e, -1.904, 1.113, 1.14, .78, .622, .628);
  mailbox.box(0xff7970, -1.904, 1.433, 1.14, .917, .126, .772);
  mailbox.box(0x69364c, -1.904, 1.202, 1.486, .59, .119, .11);
  mailbox.box(0xfff4dc, -1.815, 1.136, 1.564, .342, .17, .187);
  mailbox.finish();
  const friend = actor(art, group, town.friend, town.id === 'mill' ? 1.46 : 1.79, -.494, .037, 1.33);
  if (plot.water === 4) {
    const gift = art.batch(friend);
    gift.box(0x399344, .601, .386, .84, .07, .54, .08);
    const tint = [0xff68a4, 0xfd4944, 0xffab29][plot.crop];
    gift.box(tint, .606, .69, .885, .385, .242, .229);
    gift.box(tint, .606, .69, .885, .214, .416, .23);
    gift.box(0xffe569, .606, .69, 1.02, .135, .152, .085);
    gift.finish();
  }
  return { group, friend };
}

function party(art, scene, play) {
  const group = art.group(scene, 0, -1.19, 0);
  islet(art, group, 9.69, 4.56, 0x92d970);
  const picnic = play?.gift === 'picnic';
  const cast = ['turtle', 'bunny', 'crab', 'owl', 'duckling'];
  if (picnic) cast.push('kitten');
  const friends = cast.map((id, i) => actor(art, group, id, picnic ? 1.26 : i === 2 ? 1.68 : 1.46,
    picnic ? (i - 2.5) * 1.504 : (i - 2) * 1.635, .03, !picnic && i === 2 ? 1.05 : -.24));
  const b = art.batch(group);
  for (const s of [-1, 1]) {
    art.prop(group, 'palm', 3.91 * s, 0, -.99, 3.88, .25);
    b.box(0x99512e, s * 3.6, 1.646, -.49, .113, 3.284, .155);
  }
  b.box(0x814f41, 0, 3.21, -.49, 7.31, .092, .106);
  for (let i = -5; i <= 5; i++) {
    const hex = [0xff6462, 0xffdc57, 0x23ccb4][(i + 5) % 3];
    b.box(hex, i * .633, 3.017, -.49, .51, .316, .19);
    b.box(hex, i * .633, 2.773, -.49, .254, .184, .15);
  }
  b.finish();
  return { friends, animate: play && toys[play.gift](art, group, play) };
}

export class Landscape {
  constructor(v) {
    const { mode, town, post, board, calm, flight, play } = v;
    const art = this.art = sculptor(), scene = this.scene = new T.Scene();
    this.camera = new T.OrthographicCamera(-5, 5, 5, -5, .1, 160);
    this.camera.position.set(0, 17, 68);
    this.camera.lookAt(0, 0, 0);
    const sun = new T.DirectionalLight(0xffe6be, 2.28);
    sun.position.set(-5, 9, 6);
    scene.add(sun, new T.HemisphereLight(0xe8f5ff, 0xffe4ca, 1.83));
    this.calm = calm;
    this.wind = v.now?.breeze;
    this.time = 0;
    this.wheels = [];
    this.friends = [];
    this.hops = new Hops();
    const bay = ['moon', 'signal', 'discovery'].includes(mode);
    const { trips } = journey(v.profile?.trail);
    this.waves = v.basket ? art.group(scene) : background(art, scene, bay ? { id: 'cape' } : town, mode === 'map', board?.type === 'mirror');
    this.fixedLight = bay || board?.type === 'mirror' ? 'night' : null;
    if (mode === 'shops') {
      const root = art.group(scene, 0, -1.7, 0);
      islet(art, root, 9.55, 3.9, 0x85c965);
      this.animate = shopStreet(art, root, v.now);
      this.street = { root, door: ({ x, y }) => y < -1.55 ? null : { does: x < -1.5 ? 'supermarket' : x < 1.5 ? 'bakery' : 'pizzeria' } };
    } else if (v.basket) {
      this.indoors = true;
      this.animate = shopInterior(art, scene, v);
      if (mode === 'receipt') this.celebrate();
    } else if (v.visit) {
      const root = art.group(scene, 0, mode === 'task' ? -1.53 : -1.89, 0);
      islet(art, root, 9.41, 3.74, 0x8edf62);
      Object.assign(this, seasonalScene(art, root, v));
      if (mode === 'gift') this.celebrate();
    } else if (bay) {
      if (!v.signal) Object.assign(this, nightBay(art, scene, trips, v));
    } else if (mode === 'flight') {
      this.animate = fly(art, scene, flight, post.flights);
    } else if (mode === 'map') {
      if (trips) this.nori = mapWhale(art, scene);
      if (post.flights) this.postPlane = mapPlane(art, scene, post.flights);
      const towns = villages.map((row) => buildTown(art, scene, row, post, this.wheels, true));
      this.isles = towns.map((site) => site.group);
      this.route = route(art, scene);
      const shifts = towns.map((site, i) => chores(art, site, villages[i], v.now, v.profile.starTree?.stars));
      this.animate = (dt, t) => shifts.forEach((move) => move(t));
    } else if (mode === 'ending' || mode === 'party') {
      Object.assign(this, party(art, scene, play));
    } else {
      const { group, friend } = buildTown(art, scene, town, post, this.wheels, false);
      if (mode === 'town' || mode === 'garden') {
        const shift = chores(art, { group, friend }, town, v.now, v.profile.starTree?.stars);
        this.animate = (dt, t) => shift(t);
      } else this.friends.push(friend);
      group.position.y = -1.21;
      if (mode === 'garden') {
        group.position.set(-.86, -1.39, 0);
        group.scale.setScalar(1.52);
      }
      if (board) {
        group.scale.setScalar(.674);
        group.position.set(0, board.type === 'mirror' ? -7.08 : .54, -1.32);
        if (board.type === 'river') this.animate = frogRun(art, scene, board);
        if (board.type === 'scales') this.animate = balance(art, scene, board);
      }
    }
    if (mode === 'won' || mode === 'party' || (mode === 'garden' && yard(post, town.id).water === 4)) {
      this.confetti = celebration(art, scene, mode === 'party' && post.gift);
    }
    art.panes(scene, findGlass(scene).position);
    if (['map', 'town', 'garden', 'shops', 'won', 'party', 'ending'].includes(mode)) this.life = seaside(art, scene, mode === 'map');
    this.friends.forEach((f) => { f.userData.baseY = f.position.y; });
  }

  celebrate() {
    this.confetti = celebration(this.art, this.scene);
  }

  // `x` and `y` are pixels in a page of `w` by `h`.
  under(x, y, w, h, look = near) { return look(this, x, y, w, h); }

  resize(rect, w, h) {
    const wide = rect.width > rect.height * 1.23;
    const across = this.isles ? wide ? 3 : 2 : 1;
    const span = this.isles ? wide ? 6.01 : 15.4 : 6.28;
    const scale = Math.max(.1, Math.min(rect.width / (across * 10.36), rect.height / span, 130));
    const mx = rect.x + rect.width * .5, my = rect.y + rect.height * .5 + (this.isles ? 0 : .55 * scale);
    const c = this.camera;
    Object.assign(c, { left: -mx / scale, right: (w - mx) / scale, top: my / scale, bottom: (my - h) / scale });
    c.updateProjectionMatrix();
    if (this.isles) this.isles.forEach((group, i) => {
      const x = wide ? (i - 1) / 3 : i === 1 ? .248 : -.248;
      const y = wide ? .09 : (1 - i) / 3;
      group.position.set(x * rect.width / scale, (y * rect.height / scale - 1.14) * 1.031, 0);
    });
    this.route?.lay(this.isles.map((group) => group.position), wide);
    if (this.nori || this.postPlane) this.area = [wide, rect.width / scale, rect.height / scale];
    this.scale = scale;
    return wide;
  }

  draw(renderer, dt) {
    const t = this.time += this.calm ? 0 : dt;
    this.hops.rest();
    for (const wheel of this.wheels) wheel.rotation.z = .64 - t * (this.wind ? 2.25 : .69);
    this.friends.forEach((f, i) => {
      f.position.y = f.userData.baseY + (this.calm ? 0 : this.confetti
        ? .271 * Math.abs(Math.sin(Math.min(t, 1.58) * 5.96 + i * .414)) : .041 * Math.abs(Math.sin(t * 2.42)));
      f.rotation.y = .142 * Math.sin(t * 1.71 + i * .81);
    });
    this.waves.position.x = Math.sin(t * .81) * .213;
    if (this.art.glitter) this.art.glitter.position.x = Math.sin(t * 1.3) * -.12;
    if (this.art.drift) this.art.drift.position.x = 1.6 * Math.sin(t * .045);
    this.life?.move(t);
    this.route?.move(t, this.calm);
    if (this.confetti) this.confetti.position.y = .172 * Math.sin(t * 2.38);
    this.animate?.(dt, t, this.calm);
    this.hops.update(dt, this.calm);
    if (this.postPlane && this.area) this.postPlane(t, ...this.area);
    if (this.nori && this.area) this.nori(t, ...this.area);
    renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.life?.dispose();
    this.route?.dispose();
    this.art.dispose();
  }
}
