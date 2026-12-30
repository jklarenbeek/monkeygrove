import { reducedMotion } from '../a11y.js';
import { sculptor } from '../grove/sculptor.js';
import { cottage } from '../villages/cottages.js';
import { makeTextSprite } from '../entities.js';
import { t } from '../i18n.js';
import { at } from './origin.js';
import { readGrove, crops, looks, routes } from './grove.js';
import { gardenArt } from './garden.js';

const dye = n => '#' + n.toString(16).padStart(6, '0');

// Colour the actual front voxels. Both the wardrobe preview and the walking
// model use this same copy. No changes to the pet or the shared creature.
export function dressed(model, book) {
  if (!book || (!looks[book.scarf] && !looks[book.paint])) return model;
  const layers = model.layers.map(rows => [...rows]);
  const palette = { ...model.palette };
  function tint(frac, slot, cheeks) {
    const rows = layers[Math.floor(layers.length * frac)];
    const width = Math.max(...rows.map(s => s.length));
    for (let x = 0; x < width; x++) {
      const dx = (x - (width - 1) / 2) / width;
      if (cheeks ? Math.abs(Math.abs(dx) - .208) > .073 : Math.abs(dx) > .32) continue;
      const z = rows.findLastIndex(r => r[x] && r[x] !== '.' && r[x] !== ' ');
      if (z < 0 || (cheeks && 'EW'.includes(rows[z][x]))) continue;
      rows[z] = rows[z].slice(0, x) + slot + rows[z].slice(x + 1);
    }
  }
  if (looks[book.scarf]) {
    palette['!'] = dye(looks[book.scarf].color);
    tint(.345, '!', false);
    tint(.255, '!', false);
  }
  if (looks[book.paint]) {
    palette['%'] = dye(looks[book.paint].color);
    tint(.51, '%', true);
  }
  return { ...model, layers, palette };
}

function pennant(art, parent, color, flags, height) {
  const b = art.batch(parent);
  b.box(0x935835, 0, height / 2, 0, .085, height, .085);
  b.box(0xffd451, 0, height + .04, 0, .14, .14, .14);
  for (let i = 0; i < 5; i++) {
    b.box(flags ? color : 0xe9ebd8, .085 + i * .145, height - .28 + .045 * (i % 3), 0, .15, .48 - Math.max(i - 2, 0) * .1, .075);
  }
  if (flags) b.box(0xfffaeb, .27, height - .24, .047, .16, .15, .025);
  b.finish();
}

function bed(art, parent, plot) {
  const { box, finish } = art.batch(parent);
  box(0x9e593b, 0, .06, 0, .95, .18, .89);
  for (const i of [-1, 1]) {
    box(0xffbd66, i * .44, .14, 0, .085, .15, .95);
    box(0xf6ae65, 0, .14, i * .43, .95, .15, .09);
  }
  const crop = crops[plot.crop - 1];
  const count = crop ? crop.count / 2 : 0;
  for (let i = 0; i < count; i++) for (const z of [-.2, .2]) {
    const x = (i / (count - 1) - .5) * .58;
    box(0x61b64a, x, .24, z, .068, plot.watered ? .38 : .16, .063);
    box(0x95d345, x - .05, .26, z, .13, .06, .12);
    if (plot.watered) box(crop.colour, x, .44, z, .17, .18, .17);
  }
  finish();
}

function sign(art, parent, { icon, id, colour }) {
  const b = art.batch(parent);
  b.box(0x7d492a, 0, .4, 0, .1, .86, .1);
  b.box(colour, 0, .68, 0, .76, .35, .15);
  b.box(0xfff0ce, .28, .68, .01, .13, .17, .165);
  b.finish();
  let sprite;
  function refresh() {
    if (sprite) {
      parent.remove(sprite);
      sprite.material.map?.dispose();
      sprite.material.dispose();
    }
    sprite = makeTextSprite(icon + ' ' + t('world.' + id), { scale: .92, bg: '#fff7de', fontSize: 44, named: true });
    sprite.position.y = 1.24;
    parent.add(sprite);
  }
  refresh();
  return refresh;
}

// A timber deck under the old stepping planks, paired rails, warm lights
// and distinctive flowers make each crossing legible at night. The last bridge is all light.
export function buildBridge(place, art, { from, to, colour }, bright = false) {
  const p = place.worldPos(from.x, from.z);
  const deck = art.group(place.group, p.x, 0, p.z);
  deck.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
  const { box, finish } = art.batch(deck), light = art.batch(deck, true);
  const length = Math.abs(to.x - from.x) + Math.abs(to.z - from.z);
  for (let n = 1; n < length; n++) {
    (bright ? light.box : box)(bright ? 0xffe9a0 : 0xb46736, 0, -.085, n, 1.05, .13, 1);
    for (const dir of [-1, 1]) {
      box(0xefaa50, dir * .51, .28, n, .065, .08, 1.02);
      box(0x995131, dir * .51, .09, n, .1, .52, .11);
      box(colour, dir * .51, .33, n, .13, .14, .14);
    }
  }
  finish();
  for (const n of [1, length - 1]) for (const dx of [-.51, .51]) light.box(0xffdf74, dx, .46, n, .1, .15, .12);
  light.finish();
}

function borders(place, art) {
  const { box, finish } = art.batch(place.group);
  const light = art.batch(place.group, true);
  function hedge(x, z, count, colour) {
    const p = place.worldPos(x, z);
    for (let n = 0; n < count; n++) {
      const px = p.x + n * .31;
      box(n % 2 ? 0x429563 : 0x51af68, px, .14, p.z, .34, .29, .32);
      box(colour, px, .34, p.z, .16, .14, .16);
      light.box(0xffdf86, px - .025, .4, p.z + .07, .065, .068, .06);
    }
    for (const i of [-1, count]) {
      const px = p.x + .31 * i;
      box(0x98572e, px, .33, p.z, .1, .7, .1);
      box(colour, px, .95, p.z, .29, .09, .29);
      light.box(0xffda73, px, .79, p.z, .19, .22, .19);
    }
  }
  hedge(home.x - 1, home.z - .44, 4, 0xf36c89);
  hedge(home.x + .85, home.z - .65, 5, 0xffb028);
  for (const r of routes) {
    hedge(r.x + .6, r.z - 1.5 * r.dir, 5, r.colour);
    // Behind the Sharing Stump a path stays free for the bridge of the thirteenth hour.
    hedge(r.x + (r.id === 'stump' ? .6 : -1), r.z + 2.35 * r.dir, r.id === 'stump' ? 4 : 7, r.colour);
  }
  finish();
  light.finish();
}

// A little welcoming garden at the dock. Small corner decorations leave the
// centre of each walkable tile available, including on the Low graphics tier.
function welcomeGrove(place, art) {
  const spawn = place.markers.P[0];
  if (!spawn) return;
  for (const [dx, dz, plant] of [[-2, -1, 'palmSmall'], [2, -1, 'palmSmall'], [-2, 1, 'flowerPink'],
    [2, 1, 'flowerYellow'], [-1, 2, 'bush'], [1, 2, 'flowerBlue']]) {
    const x = spawn.x + dx, z = spawn.z + dz, cell = place.cellAt(x, z);
    if (!cell?.walk || cell.ch !== '.' || place.landmarks.has(x + ',' + z)) continue;
    const p = place.worldPos(x, z);
    (place.loose ??= []).push(art.prop(place.group, plant, p.x + Math.sign(dx) * .28, p.y, p.z + Math.sign(dz) * .28,
      plant === 'palmSmall' ? 1.4 : .55)); // makes way for a toy (Place.mow)
  }
  const b = art.batch(place.group), light = art.batch(place.group, true);
  for (const [dx, dz] of [[1, -1], [1, 2], [3, 2]]) {
    const x = spawn.x + dx, z = spawn.z + dz, cell = place.cellAt(x, z);
    if (!cell?.walk || cell.ch !== '.' || place.landmarks.has(x + ',' + z)) continue;
    const p = place.worldPos(x, z);
    const px = p.x + .26, pz = p.z + Math.sign(dz) * .25;
    b.box(0x995931, px, p.y + .46, pz, .11, .92, .11);
    b.box(0x9b5931, px, p.y + 1.02, pz, .38, .11, .38);
    b.box(0xdd6444, px, p.y + 1.29, pz, .4, .11, .4);
    light.box(0xffdf7e, px, p.y + 1.16, pz, .29, .28, .29);
    b.box(0xd99c58, px, p.y + .15, pz, .49, .24, .49);
    b.box(0x76513b, px, p.y + .28, pz, .36, .05, .36);
    for (const [offset, color] of [[-.12,0xff85a5],[.12,0xffda73]]) {
      b.box(0x439c73, px + offset, p.y + .36, pz, .08, .27, .08);
      light.box(color, px + offset, p.y + .5, pz, .17, .14, .17);
    }
  }
  b.finish(); light.finish();
}

export const home = at(14, 10);
export function furnish(place, profile) {
  const book = profile.groveLand = readGrove(profile.groveLand);
  const art = sculptor(), cells = place.landmarks = new Map();
  function site(x, z, kind, id, solid = false) {
    const g = art.group(place.group);
    g.position.copy(place.worldPos(x, z));
    if (solid) place.cellAt(x, z).walk = false;
    cells.set(x + ',' + z, { x, z, kind, id });
    place.registerPickable(g, { x, z }, { anchorY: .6, magnet: 17 });
    return g;
  }
  function homestead(x, z, id, colour, dir = -1) {
    const lot = book.plots[id];
    bed(art, site(x, z, 'plot', id, true), lot);
    if (lot.house == null) return;
    const plot = site(x, z + dir, 'plot', id, true);
    if (lot.house === 2) art.prop(plot, 'stall', 0, 0, 0, 1.1);
    else {
      const style = { roof: colour, trim: 0x88473b, id: lot.house === 1 ? 'mill' : 'home' };
      const { group, wheel } = cottage(art, plot, style, 1, true);
      group.scale.setScalar(.59);
      if (wheel) place.addEntity({ update(dt) { if (!reducedMotion() && !place.routine?.shelter) wheel.rotation.z -= dt * .001; } });
    }
  }
  borders(place, art);
  homestead(home.x, home.z, 'home', 0xff6945);
  const gx = home.x + 1, gz = home.z;
  const available = (x, z) => place.cellAt(x, z)?.walk && !cells.has(`${x},${z}`);
  if (available(gx, gz)) {
    const neighbours = [[gx + 1, gz], [gx, gz + 1], [gx + 1, gz + 1]];
    const large = neighbours.every(([x, z]) => available(x, z));
    const plot = site(gx, gz, 'plot', 'home', true);
    if (large) {
      plot.position.lerp(place.worldPos(gx + 1, gz + 1), .5);
      for (const [x, z] of neighbours) {
        place.cellAt(x, z).walk = false;
        cells.set(`${x},${z}`, { x, z, kind: 'plot', id: 'home' });
      }
    }
    const { box, finish } = art.batch(plot);
    const scale = (large ? book.plots.home.gardenSize * .4 : 1) / 60;
    gardenArt(book.plots.home, (x, z, y, w, d, h, c) => {
      box(Number('0x' + c.slice(1)), (x + w / 2 - 30) * scale, (y + h / 2) * scale, (z + d / 2 - 30) * scale, w * scale, h * scale, d * scale);
    });
    finish();
  }
  place.dockLabels = [];
  for (const route of routes) {
    const { id, x, z, dir, colour, quay } = route;
    const count = book.plots[id].flags;
    const dock = site(quay.x - 1, quay.z, 'dock', id);
    place.dockLabels.push(sign(art, dock, route));
    // Keep the entire bridge clear, including the disembarkation tile.
    const post = site(x - 1, z - dir, 'plot', id, true);
    pennant(art, post, colour, count, 1.85);
    if (count) {
      const score = makeTextSprite('★ ' + count, { fontSize: 42, bg: '#ffefac', scale: .7 });
      score.position.y = 2.24;
      post.add(score);
      homestead(x - 1, z, id, colour, dir);
    }
    const shore = site(quay.x, quay.z, 'shore', id);
    for (const side of [-.42, .42]) art.prop(shore, 'lantern', side, 0, .33, .38);
    for (const side of [-1, 1]) {
      const p = place.worldPos(x + side * 2, z);
      art.prop(place.group, ['palmSmall', 'flowerYellow', 'bush', 'flowerBlue'][routes.indexOf(route)],
        p.x, 0, p.z, .82);
    }
  }
  welcomeGrove(place, art);
  // Village gifts turn the path over the home island into a communal flower walk.
  for (let i = 0; i < Math.min(12, Math.floor(book.shared / 2)); i++) {
    const { x, z } = at(15 + i, 14), p = place.worldPos(x, z);
    art.prop(place.group, i % 2 ? 'flowerPink' : 'flowerYellow', p.x, .08, p.z + .42, .44);
  }
}
