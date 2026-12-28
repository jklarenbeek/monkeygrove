import * as THREE from 'three';
import { sculptor } from '../grove/sculptor.js';
import { reducedMotion } from '../a11y.js';
import { islandTime } from '../seasons.js';
import { renderSettings } from '../state.js';
import { windowlight } from '../windowlight.js';

// Everything in a shop that is not a station: walls, oven, display case, tables and the
// things a child has bought or earned. Solid shapes are merged, so a full room costs a
// handful of draw calls. Place owns and frees the geometry.
const looks = {
  bakery: { trim: 0x187f80, dark: 0x0f5f63, cloth: [0xffffff, 0x3fa7a3], brick: [0xc9714c, 0xb85f3f, 0xd98a60] },
  pizzeria: { trim: 0xb53942, dark: 0x8d2831, cloth: [0xfff6ea, 0xd8434a], brick: [0xb9583f, 0xa34a36, 0xcf7450] },
};
// What the windows show, by the time of day.
const glass = { dawn: 0xffd9c2, day: 0x8bd7df, dusk: 0xffb08e, night: 0x24376e };
const wood = 0x9b5632, darkWood = 0x673625, honey = 0xd89a55, cream = 0xffefb7;

function loaf(b, x, y, z, k = 0, s = 1) {
  const crust = [0xd98d3b, 0xc9772f, 0xe9ab55][k % 3];
  b.box(crust, x, y + .06 * s, z, .3 * s, .13 * s, .19 * s);
  b.box(0xf0c27a, x, y + .13 * s, z, .22 * s, .04 * s, .13 * s);
}
function pie(b, x, y, z, s = 1) {
  b.box(0xd98d3b, x, y + .025 * s, z, .38 * s, .05 * s, .38 * s);
  b.box(0xe4552f, x, y + .055 * s, z, .3 * s, .03 * s, .3 * s);
  for (const [i, k] of [[-.08, -.06], [.09, -.02], [-.02, .1]]) b.box(0xffe08a, x + i * s, y + .075 * s, z + k * s, .08 * s, .02 * s, .08 * s);
  b.box(0x63b936, x + .04 * s, y + .08 * s, z - .1 * s, .05 * s, .02 * s, .05 * s);
}
function tart(b, x, y, z, s = 1) {
  b.box(0xe0a552, x, y + .05 * s, z, .24 * s, .1 * s, .24 * s);
  b.box(0x7a4bc2, x, y + .11 * s, z, .17 * s, .05 * s, .17 * s);
  b.box(0xfff6ea, x, y + .15 * s, z, .07 * s, .05 * s, .07 * s);
}
const treat = { flatbread: loaf, berry_tart: (b, x, y, z, k, s) => tart(b, x, y, z, s) };
export const dish = id => treat[id] || ((b, x, y, z, k, s) => pie(b, x, y, z, s));

function walls(place, b, { trim, dark }) {
  const bakery = place.shopId === 'bakery', rows = place.zone.rows, { phase } = islandTime(new Date(), renderSettings()), windows = [];
  for (const side of [0, 1]) {
    const count = side ? rows.length : rows[0].length;
    for (let i = 0; i < count; i++) {
      const first = side ? rows[i].indexOf('.') : rows.findIndex(row => row[i] === '.');
      if (first < 0) continue;
      const p = side ? place.worldPos(first, i) : place.worldPos(i, first);
      const box = (c, y, depth, width, height, d, along = 0) => {
        if (side) b.box(c, p.x + depth, y, p.z + along, d, height, width);
        else b.box(c, p.x + along, y, p.z + depth, width, height, d);
      };
      box(bakery ? 0xf3d9ae : 0xf0cfa8, 1.22, -.59, 1, 2.44, .23);
      box(wood, .4, -.52, 1, .84, .19);
      box(0xb96f44, .4, -.42, .8, .56, .03);
      box(darkWood, 2.47, -.54, 1, .18, .38);
      box(trim, .84, -.43, 1, .13, .27);
      // Bunting along the beam, in the colours of the shop.
      for (const k of [-.25, .25]) box(k < 0 ? trim : 0xffcf67, 2.28, -.36, .2, .2, .04, k);
      if (i % 4 === 0) box(0x8c4b35, 1.25, -.43, .23, 2.5, .23);
      else if (i % 4 === 2) {
        windows.push({ at: (along, into) => side ? [p.x - .3 + into, p.z + along] : [p.x + along, p.z - .3 + into], wide: .76, low: 1.02, high: 2.02, lean: .5 });
        box(cream, 1.52, -.42, .94, 1.18, .12);
        box(glass[phase], 1.52, -.35, .76, 1, .09);
        if (phase === 'night') for (const [k, y] of [[-.22, 1.86], [.2, 1.74]]) box(0xfff3b0, y, -.3, .06, .06, .02, k);
        box(0xffffd6, 1.52, -.29, .08, 1, .06);
        box(0xffffd6, 1.57, -.27, .8, .08, .08);
        box(dark, .98, -.24, .9, .14, .26);
        for (const [k, c] of [[-.28, 0xf74f7e], [0, 0xffd451], [.28, 0xf74f7e]]) {
          box(0x3f9e57, 1.1, -.24, .14, .12, .14, k);
          box(c, 1.2, -.24, .12, .1, .12, k);
        }
      } else for (const [n, h] of [1.01, 1.6].entries()) {
        box(0x914825, h, -.3, 1, .09, .4);
        for (const k of [-.3, 0, .3]) {
          const odd = (i + n + Math.round(k * 4)) & 1;
          if (bakery && !odd) { box(0xd98d3b, h + .13, -.26, .24, .17, .24, k); box(0xf0c27a, h + .22, -.26, .16, .04, .16, k); }
          else {
            box([0xe35437, 0x86bd55, 0xf2b84b, 0x7a4bc2][(i + n + Math.round(k * 4) + 8) % 4], h + .15, -.27, .19, .22, .19, k);
            box(cream, h + .29, -.27, .2, .06, .2, k);
          }
        }
      }
    }
  }
  const candles = place.zone.tables.map(({ x, z }) => { const p = place.worldPos(x, z); return { x: p.x + .06, y: .43, z: p.z + .06 }; });
  place.group.add(windowlight(windows, candles, phase, (x, z) => !!place.cellAt(Math.floor(x + place.size.w / 2), Math.floor(z + place.size.d / 2))));
  if (phase === 'dusk' || phase === 'night') for (const { x, y, z } of candles) {
    b.box(0xfffaf0, x, y + .07, z, .1, .14, .1);
    b.box(0xffc23c, x, y + .19, z, .06, .1, .06);
  }
}

// A brick oven, one step of dome above the other. Its mouth looks into the room.
function hearth(place, look) {
  const { x, z, turn = 0 } = place.zone.hearth, art = sculptor(), g = new THREE.Group();
  const p = place.worldPos(x, z);
  g.position.set(p.x, 0, p.z);
  g.rotation.y = turn;
  const b = art.batch(g), brick = (i, ...r) => b.box(look.brick[i % 3], ...r);
  b.box(0x8a8178, 0, .22, 0, 2.5, .44, 1.7);
  b.box(0xb5aba0, 0, .46, .06, 2.66, .08, 1.84);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
    const wide = 2.2 - row * .16, at = -wide / 2 + wide / 6 * (i + .5);
    if (row > 1 || i < 1 || i > 4) brick(i + row, at, .64 + row * .29, .06, wide / 6 - .02, .27, 1.44 - row * .08);
  }
  brick(1, 0, 1.5, 0, 1.7, .24, 1.2);
  brick(2, 0, 1.7, -.1, 1.1, .2, .84);
  b.box(cream, 0, 1.16, .8, 1.66, .1, .1);
  b.box(look.trim, 0, 1.35, .74, 1.1, .16, .08);
  // The mouth is shallow and the hearth stone long, so the camera above still sees the fire.
  b.box(0x2b1712, 0, .82, .3, 1.5, .62, .5);
  b.box(0xd8cfc2, 0, .52, .86, 1.5, .06, .34);
  for (const s of [-1, 1]) { b.box(0x5a2f22, s * .4, .57, .74, .44, .1, .12); b.box(0x7c4631, s * .3, .63, .68, .3, .1, .12); }
  brick(0, 0, 2.3, -.42, .62, 1.2, .56);
  b.box(0x8a8178, 0, 2.93, -.42, .78, .12, .72);
  // The wood pile and the long shovel.
  for (let i = 0; i < 4; i++) b.box(i & 1 ? 0xa8683c : 0x8c5230, -.75 + i % 2 * .3, .1 + (i >> 1) * .16, 1.02, .26, .14, .3);
  b.box(honey, 1.18, .95, .98, .06, 1.6, .06);
  b.box(0xb9c4c8, 1.18, 1.82, .98, .34, .3, .04);
  b.finish();
  const flame = art.batch(g, true);
  for (const [i, x0] of [-.42, -.14, .14, .42].entries()) {
    flame.box(0xff7a1f, x0, .74 + (i & 1) * .04, .58, .25, .36, .08);
    flame.box(0xffd451, x0, .68, .64, .14, .22, .06);
  }
  const fire = flame.finish();
  fire.material._owned = true;
  place.group.add(g);
  let clock = 0;
  place.heat = 0;
  place.addEntity({ update(dt) {
    if (place.calm || reducedMotion()) { fire.scale.y = .72 + place.heat * .5; return; }
    clock += dt / 1000;
    // Glowing embers, and tall flames while something bakes.
    fire.scale.y = .72 + place.heat * .55 + Math.sin(clock * 7) * .05 + Math.sin(clock * 12.7) * .05;
    fire.position.x = Math.sin(clock * 5.3) * .02;
  } });
  return g;
}

function displayCase(place, b, look) {
  const { x0, x1, z } = place.zone.counter, a = place.worldPos(x0, z), e = place.worldPos(x1, z);
  const x = (a.x + e.x) / 2, wide = e.x - a.x + .94;
  b.box(look.dark, x, .1, a.z, wide, .2, .74);
  b.box(look.trim, x, .3, a.z, wide - .06, .3, .68);
  b.box(honey, x, .5, a.z, wide + .06, .1, .8);
  for (let i = 0; i <= x1 - x0; i++) b.box(cream, a.x + i, .3, a.z + .35, .62, .16, .03);
  b.box(0xbfe3e6, x, .93, a.z - .3, wide, .05, .3);
  for (let i = 0; i < 2; i++) b.box(0xf6fbfa, x + (i ? 1 : -1) * (wide / 2 - .04), .74, a.z - .3, .06, .4, .3);
  b.box(0xfff6ea, x, .72, a.z - .3, wide - .1, .03, .3);
  const n = Math.round(wide * 2.4), goods = place.shopId === 'bakery' ? [loaf, (...r) => tart(r[0], r[1], r[2], r[3], .8), loaf] : [(...r) => pie(r[0], r[1], r[2], r[3], .7)];
  for (let i = 0; i < n; i++) {
    const gx = x - wide / 2 + wide / n * (i + .5);
    goods[i % goods.length](b, gx, .55, a.z + .1, i, .85);
    goods[(i + 1) % goods.length](b, gx, .74, a.z - .3, i, .62);
  }
}

function tables(place, b, { cloth: [light, tint] }) {
  for (const { x, z } of place.zone.tables) {
    const p = place.worldPos(x, z);
    b.box(darkWood, p.x, .17, p.z, .14, .34, .14);
    b.box(darkWood, p.x, .03, p.z, .5, .06, .5);
    // The cloth hangs over the edge, with a coloured hem, so a table stands out from a floor of the same warm colours.
    b.box(light, p.x, .345, p.z, .94, .15, .94);
    b.box(tint, p.x, .25, p.z, .96, .06, .96);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) if ((i + k) & 1) b.box(tint, p.x - .345 + i * .23, .423, p.z - .345 + k * .23, .23, .012, .23);
    b.box(0xffffff, p.x + .28, .49, p.z + .28, .1, .13, .1);
    b.box(0xf74f7e, p.x + .28, .6, p.z + .28, .13, .1, .13);
    for (const s of seats({ x, z })) {
      const q = place.worldPos(s.x, s.z);
      b.box(wood, q.x, .09, q.z, .44, .18, .44);
      b.box(tint, q.x, .2, q.z, .5, .05, .5);
    }
  }
}
const seats = ({ x, z }) => [{ x: x - 1, z, dx: .3, dz: 0 }, { x, z: z - 1, dx: 0, dz: .3 }];

function sacks(place, b) {
  for (const [i, { x, z }] of place.zone.sacks.entries()) {
    const p = place.worldPos(x, z), bakery = place.shopId === 'bakery';
    b.box(bakery ? 0xe8d6ae : 0xd7b98a, p.x, .26, p.z, .56, .52, .46);
    b.box(bakery ? 0xd9c394 : 0xc2a06f, p.x, .56, p.z, .4, .12, .32);
    if (bakery) b.box(0xf2b84b, p.x, .28, p.z + .24, .2, .2, .02);
    else for (let k = 0; k < 4; k++) b.box(i & 1 ? 0xe35437 : 0x86bd55, p.x - .13 + (k & 1) * .26, .66, p.z - .08 + (k >> 1) * .18, .2, .16, .17);
  }
}

export function furnish(place) {
  const look = looks[place.shopId] || looks.bakery, b = sculptor().batch(place.group);
  walls(place, b, look);
  displayCase(place, b, look);
  tables(place, b, look);
  sacks(place, b);
  const rug = place.worldPos(place.spawn.x, place.spawn.z);
  for (const [layer, tint] of [look.trim, 0xffcf67, look.trim].entries()) {
    b.box(tint, rug.x, .009 + layer * .005, rug.z, 3.65 - layer * .29, .008, 2.36 - layer * .24);
  }
  b.finish();
  const { tables: t, sacks: s, counter: c, hearth: h } = place.zone;
  const solid = [...t, ...t.flatMap(seats), ...s, ...h.blocks];
  for (let x = c.x0; x <= c.x1; x++) solid.push({ x, z: c.z });
  for (const { x, z } of solid) { const cell = place.cellAt(x, z); if (cell) cell.walk = false; }
  return hearth(place, look);
}

// What the shop has bought stands in the room: a bigger fire, a full shelf and lights.
export function equip(place, owned) {
  place.gear?.removeFromParent();
  place.gear?.traverse(o => o.isMesh && o.geometry.dispose());
  const look = looks[place.shopId] || looks.bakery, art = sculptor(), g = place.gear = new THREE.Group(), b = art.batch(g);
  if (owned.includes('extra_oven')) {
    const p = place.worldPos(place.zone.stove.x, place.zone.stove.z);
    b.box(0x48545c, p.x, .42, p.z, .84, .84, .8);
    b.box(0x6b7a83, p.x, .88, p.z, .92, .09, .88);
    for (const [dx, dz, w, d] of [[.43, 0, .03, .5], [0, .41, .5, .03]]) b.box(0xffa53a, p.x + dx, .42, p.z + dz, w, .3, d);
    b.box(0x48545c, p.x - .2, 1.4, p.z - .2, .2, 1, .2);
    loaf(b, p.x + .1, .92, p.z + .1, 0, 1.2);
  }
  if (owned.includes('bigger_pantry')) {
    const p = place.worldPos(place.zone.larder.x, place.zone.larder.z);
    b.box(wood, p.x, .75, p.z - .2, .94, 1.5, .1);
    for (const [i, h] of [.12, .6, 1.08].entries()) {
      b.box(honey, p.x, h, p.z, .94, .08, .5);
      for (const k of [-.28, 0, .28]) b.box([look.trim, 0xf2b84b, 0x86bd55][(i + Math.round(k * 4) + 3) % 3], p.x + k, h + .17, p.z, .22, .26, .26);
    }
  }
  b.finish();
  if (owned.includes('bright_sign')) {
    const lights = art.batch(g, true), rows = place.zone.rows;
    for (let i = 0; i < rows[0].length; i++) {
      const first = rows.findIndex(row => row[i] === '.');
      if (first < 0) continue;
      const p = place.worldPos(i, first);
      for (const k of [-.25, .25]) lights.box([0xfff0a0, 0xffd451, 0xff9fb8][(i * 2 + (k > 0)) % 3], p.x + k, 2.66, p.z - .36, .13, .15, .13);
    }
    lights.finish().material._owned = true;
  }
  place.group.add(g);
}

// Served guests sit down and stay for the day.
export function seat(place, i) {
  const all = place.zone.tables.flatMap(table => seats(table).map(s => ({ ...s, table })));
  return all[i % all.length];
}
export function plate(place, { table, dx, dz }, recipeId, i) {
  const b = sculptor().batch(place.group), p = place.worldPos(table.x, table.z);
  b.box(0xffffff, p.x - dx * .75, .44, p.z - dz * .75, .36, .02, .36);
  dish(recipeId)(b, p.x - dx * .75, .45, p.z - dz * .75, i, .8);
  return b.finish();
}
