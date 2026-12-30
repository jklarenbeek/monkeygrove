import { settleHexes } from './hex-world.js';
import { sculptor } from '../grove/sculptor.js';
import { makeTextSprite } from '../entities.js';
import { rotor } from './rotor.js';
import { model, asphalt } from './models.js';
import { linksAt, address, board, pier, quay, working } from './life.js';
import { closet, soils } from './wear.js';
import { lampWindows } from './models.js';
import { east, row } from './plan.js';
import { name } from './names.js';
import { commute, keepsakes } from './visitors.js';

function street(art, place, d) {
  const { box, finish } = art.batch(place.group), lawns = closet(), grass = soils[d.index % soils.length];
  const road = art.batch(place.group);
  // Every lot is a lawn, as on the plan. The footpaths run in between.
  d.tiles.forEach((tile, i) => {
    const cell = address(d.index, i), { x, z } = place.worldPos(cell.x, cell.z), c = grass[(i + row(i) + d.index) % grass.length];
    if (tile?.id === 'road') return;
    const grow = (kind, colour, ...at) => lawns.hang(box(colour, ...at), kind, colour, i);
    grow('turf', c, x, -.04, z, 1.7, .09, 1.7);
    if (tile) return;
    // Nothing built yet: a flower and some grass, never in the middle where the explorer stands.
    const a = i * 2.4 + d.index, px = x + .56 * Math.cos(a), pz = z + .56 * Math.sin(a);
    grow('hedge', '#429544', px, .1, pz, .07, .16, .07);
    grow('bloom', ['#fe6977', '#ffdb37', '#fffceb'][i % 3], px, .2, pz, .16, .1, .16);
    for (const [u, v] of [[-.42, .3], [.36, .46]]) grow('hedge', '#69be39', x + u * Math.cos(a) - v * Math.sin(a), .07, z + u * Math.sin(a) + v * Math.cos(a), .12, .1, .1);
  });
  for (const [i, tile] of d.tiles.entries()) {
    if (tile?.id !== 'road') continue;
    const cell = address(d.index, i);
    const { x, z } = place.worldPos(cell.x, cell.z);
    const colour = asphalt[tile.style];
    box(0xfff9d8, x, .005, z, 1.24, .012, 1.24);
    road.box(colour, x, .014, z, 1.08, .01, 1.08);
    for (const delta of linksAt(d.tiles, i, d.index)) {
      const along = Math.abs(delta) === 1;
      const side = Math.sign(delta);
      const ox = along ? side * .76 : 0, oz = along ? 0 : side * .76;
      box(0xfff9d8, x + ox, .0055, z + oz, along ? .5 : 1.24, .01, along ? 1.24 : .5);
      road.box(colour, x + ox, .015, z + oz, along ? .5 : 1.08, .01, along ? 1.08 : .5);
      road.box(0xffdf62, x + ox, .023, z + oz, along ? .33 : .08, .01, along ? .08 : .33);
    }
  }
  for (let i = quay.x + 1; i < pier.x; i++) {
    const { x, z } = place.worldPos(i, pier.z);
    box(0xb46736, x, -.095, z, 1, .14, 1.15);
    for (const side of [-.54, .54]) {
      box(0xffb354, x, .25, z + side, 1, .09, .09);
      box(0x935835, x, .06, z + side, .11, .56, .12);
      box(i % 2 ? 0xffd451 : 0x13cdbb, x, .39, z + side, .15, .16, .15);
      if (i % 2) road.box(0xfff8a6, x, .5, z + side, .11, .08, .11);
    }
  }
  lawns.close(finish());
  road.finish();
}

function premises(place, art, d, tile, i) {
  const cell = address(d.index, i);
  const g = art.group(place.group);
  g.position.copy(place.worldPos(cell.x, cell.z));
  g.scale.setScalar(1 / 32);
  const batch = art.batch(g), leaves = closet();
  function b(x, z, y, w, depth, h, c, kind) {
    leaves.hang(batch.box(c, x + w / 2 - 30, y + h / 2, z + depth / 2 - 30, w, h, depth), kind, c, x + z + y);
    return '';
  }
  const live = working(d.tiles, d.info, i);
  model(tile, live, { b, top: (x, z, y, w, depth, c) => b(x, z, y, w, depth, .3, c) });
  const walls = leaves.close(batch.finish());
  if (live) walls.glass = lampWindows; // no road or no power: no light

  if (tile.id === 'wheel' || (tile.id === 'wind' && tile.style !== 1)) {
    const hub = rotor(place, art, art.group(g, -30, 0, -30), tile, live);
    if (tile.id === 'wheel') place.gondolas.set(i, hub);
  }
  place.cellAt(cell.x, cell.z).walk = false;
  place.addGroundShadow(cell.x, cell.z, { radius: .94, opacity: .24 });
  place.landmarks.set(cell.x + ',' + cell.z, { ...cell, kind: 'premises', i });
  place.registerPickable(g, cell, { anchorY: .6, magnet: 14 });
}

// The bus waits by the eastern flag. Leave the entire edge path walkable.
function stop(place, art, d) {
  if (!d.info.route || !d.source.districts[d.index + 1]) return;
  const { x, z } = address(d.index, east(d.index));
  const cell = { x: x + 1, z };
  const bus = art.group(place.group);
  bus.position.copy(place.worldPos(x + 1, z));
  const { box, finish } = art.batch(bus);
  box(0xffb52c, 0, .32, 0, .97, .43, .56);
  box(0xffef99, 0, .57, 0, .99, .09, .58);
  for (const side of [-.29, .29]) {
    for (const n of [-.3, 0, .3]) box(0x14637e, n, .4, side, .22, .18, .025);
    for (const n of [-.28, .28]) box(0x153950, n, .12, side, .19, .2, .07);
  }
  box(0x20617e, .49, .4, 0, .04, .18, .48);
  for (const n of [-.18, .18]) box(0xfff8d7, .5, .21, n, .04, .09, .09);
  finish();
  bus.position.z -= .34;
  place.registerPickable(bus, cell, { anchorY: .32, magnet: 17 });
  place.landmarks.set(cell.x + ',' + cell.z, { ...cell, kind: 'bus' });
}

function rim(place, art, d) {
  const b = art.batch(place.group), lights = art.batch(place.group, true);
  const mid = address(d.index, 12);
  for (let side = 0; side < 4; side++) {
    for (let j = -5; j < 5; j++) {
      const along = side % 2, edge = side < 2 ? -5.42 : 5.42;
      const x = mid.x + (along ? edge : j + .5);
      const z = mid.z + (along ? j + .5 : edge);
      if (along && edge < 0 && Math.abs(z - pier.z) < 1) continue;
      if (d.coast && along && edge > 0 && Math.abs(z - pier.z) < 1) continue;
      const a = place.worldPos(x, z);
      const wood = (j + side) % 3 === 0;
      b.box(wood ? 0xb86941 : 0xe7a55a, a.x, -.14, a.z, along ? .3 : 1, .24, along ? 1 : .3);
      b.box(0xffde8a, a.x, -.055, a.z, along ? .38 : 1, .075, along ? 1 : .38);
      if (!wood) continue;
      b.box(0x965639, a.x, .1, a.z, .16, .43, .16);
      b.box(0x186c73, a.x, .34, a.z, .25, .08, .25);
      lights.box(0xffdb72, a.x, .235, a.z, .2, .14, .2);
    }
  }
  b.finish();
  lights.finish();
}

function notice(place, art, d) {
  const post = art.group(place.group);
  post.position.copy(place.worldPos(board.x, board.z));
  const b = art.batch(post);
  for (const side of [-.3, .3]) b.box(0x995431, side, .43, 0, .1, .86, .1);
  b.box(0x12626c, 0, .73, 0, 1.04, .56, .18);
  for (let i = -2; i < 3; i++) b.box(i % 2 ? 0xfff5dc : 0xff9752, i * .23, 1.06, 0, .23, .14, .44);
  b.box(0xffde72, 0, .75, .1, .68, .28, .04);
  b.finish();
  place.cellAt(board.x, board.z).walk = false;
  place.landmarks.set(board.x + ',' + board.z, { ...board, kind: 'orders' });
  place.registerPickable(post, board, { magnet: 22, anchorY: .85 });
  let tag;
  function refresh() {
    if (tag) {
      post.remove(tag);
      tag.material.map.dispose();
      tag.material.dispose();
    }
    tag = makeTextSprite('✉ ' + name(d.index), { scale: .96, fontSize: 44, bg: '#fff4bd', named: true });
    tag.position.y = 1.52;
    post.add(tag);
  }
  refresh();
  place.dockLabels.push(refresh);
}

export function settleStreet(place, p, d) {
  if (!d) return;
  const art = sculptor();
  // The island normalises its garden while furnishing the home plots.
  // Remember the records we actually rendered, after that step.
  place.district = d;
  d.garden = p.groveLand;
  d.freight = p.freight;
  place.gondolas = new Map();
  street(art, place, d);
  rim(place, art, d);
  stop(place, art, d);
  notice(place, art, d);
  d.tiles.forEach((tile, i) => {
    if (tile && tile.id !== 'road') premises(place, art, d, tile, i);
  });
  keepsakes(place, art, p);
  settleHexes(place, art, d, p);
  commute(place, d);
}
