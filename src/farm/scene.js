import * as THREE from 'three';
import { Place } from '../chamber/index.js';
import { RIM, surround } from '../chamber/land.js';
import { makeCharacter, makeTextSprite } from '../entities.js';
import { getCreature } from '../models.js';
import { makeProp } from '../entities.js';
import { PROPS } from '../models.js';
import { sculptor } from '../grove/sculptor.js';
import { cottage } from '../villages/cottages.js';
import { reducedMotion } from '../a11y.js';
import { t } from '../i18n.js';
import { folk } from '../voxel.js';
import { beds, boxesOf, icons } from './fields.js';
import { Hens } from './hens.js';

// Tuk's farm: three fields in front, and behind them the mill, the barn, the cow and the
// stall. Everything a child has done stands there: the rows they sowed and the boxes they packed.
const BOARD = [
  '#################',
  '#...............#',
  '#...............#',
  '#...............#',
  '#,,,,,,,,,,,,,,,#',
  '#.oooo,oooo,oooo#',
  '#.oooo,oooo,oooo#',
  '#.oooo,oooo,oooo#',
  '#,,,,,,,,,,,,,,,#',
  '#...............#',
  '#...............#',
  '#################',
];
const at = (x, z) => ({ x: x + RIM, z: z + RIM });
const plots = { bakery: at(3, 6), pizzeria: at(8, 6), grocery: at(13, 6) };
const stations = { mill: at(2, 2), barn: at(6, 2), cow: at(10, 2), stall: at(14, 2) };
const LAMPLIGHT = 0xffe27a; // the windows of the barn, lit after dark (lamps.js)
const area = { mill: [1, 1], barn: [1, 1], cow: [1, 1], stall: [1, 1] };

const plant = {
  flour(b, x, y, z, s, full) {
    const h = full ? .62 : .2;
    b.box(full ? 0xd9a72e : 0x7cc04a, x, y + h / 2, z, .07 * s, h, .07 * s);
    if (full) { b.box(0xf4c95d, x, y + h, z, .15 * s, .24, .15 * s); b.box(0xffe08a, x, y + h + .14, z, .08 * s, .08, .08 * s); }
  },
  berries(b, x, y, z, s, full) {
    b.box(0x3f9e57, x, y + (full ? .16 : .07), z, (full ? .34 : .16) * s, full ? .3 : .13, (full ? .34 : .16) * s);
    if (full) for (const [i, k] of [[.13, .13], [-.1, .16], [.16, -.08]]) b.box(0x6a3fc0, x + i * s, y + .26, z + k * s, .11 * s, .11, .11 * s);
  },
  tomato(b, x, y, z, s, full) {
    b.box(0x8c5230, x, y + (full ? .3 : .12), z, .05, full ? .6 : .24, .05);
    b.box(0x4aa650, x, y + (full ? .32 : .12), z, (full ? .28 : .15) * s, full ? .4 : .12, (full ? .28 : .15) * s);
    if (full) for (const [i, h, k] of [[.14, .2, .1], [.02, .42, .16], [.16, .38, -.06]]) b.box(0xe8432e, x + i * s, y + h, z + k * s, .14 * s, .14, .14 * s);
  },
  mushroom(b, x, y, z, s, full) {
    const h = full ? .22 : .08;
    b.box(0xfff3e0, x, y + h / 2, z, .12 * s, h, .12 * s);
    b.box(full ? 0xc98a58 : 0xe8c8a4, x, y + h + .04, z, (full ? .34 : .16) * s, .1, (full ? .34 : .16) * s);
    if (full) b.box(0xe0a875, x, y + h + .12, z, .2 * s, .07, .2 * s);
  },
  carrot(b, x, y, z, s, full) {
    if (full) b.box(0xff8a2b, x, y + .06, z, .15 * s, .13, .15 * s);
    for (const k of [-.05, .05]) b.box(0x58b548, x + k * s, y + (full ? .26 : .09), z, .06 * s, full ? .28 : .16, .06 * s);
  },
};
export const crateTint = { flour: 0xf4c95d, berries: 0x6a3fc0, tomato: 0xe8432e, mushroom: 0xc98a58, carrot: 0xff8a2b, milk: 0xf6fbfa };

function crate(b, x, y, z, tint) {
  b.box(0xb9793f, x, y + .15, z, .56, .3, .46);
  b.box(0x8c5230, x, y + .15, z + .235, .58, .06, .02);
  b.box(tint, x, y + .32, z, .46, .1, .36);
}

function fence(b, place, from, to) {
  const p = place.worldPos(from.x, from.z), q = place.worldPos(to.x, to.z), n = Math.max(Math.abs(q.x - p.x), Math.abs(q.z - p.z));
  for (let i = 0; i <= n; i++) b.box(0xfff6ea, p.x + (q.x - p.x) * i / n, .24, p.z + (q.z - p.z) * i / n, .12, .5, .12);
  for (const h of [.18, .38]) b.box(0xf1e2cc, (p.x + q.x) / 2, h, (p.z + q.z) / 2, Math.abs(q.x - p.x) || .06, .07, Math.abs(q.z - p.z) || .06);
}

export class FarmPlace extends Place {
  constructor(world, farm) {
    super(world, 'hub');
    this.yard = true; // nobody counts these tiles: the whole ground follows the season
    this.buildFrom(surround(BOARD, 'farm', 4711), { seed: 4711, board: BOARD });
    this.spawn = at(8, 4);
    this.board = BOARD;
    this.signs = [];
    this.fields = {};
    this._yard();
    for (const bed of beds) {
      const { x, z } = plots[bed.id];
      for (let i = -1; i <= 2; i++) for (let k = -1; k <= 1; k++) this.cellAt(x + i, z + k).walk = false;
      this._sign(() => bed.face + ' ' + this.shopName(bed.id), this.worldPos(x + .5, z + 1.45, .5), plots[bed.id], 1.25);
    }
    for (const [id, spot] of Object.entries(stations)) {
      if (id !== 'mill') this._sign(() => t('farm.' + id), this.worldPos(spot.x, spot.z, { cow: 1.35, barn: 2.75, stall: 2.2 }[id]), spot, 1.25);
      const [w, d] = area[id];
      for (let i = -w; i <= w; i++) for (let k = -d; k <= (id === 'cow' ? d : 0); k++) { const c = this.cellAt(spot.x + i, spot.z + k); if (c) c.walk = false; }
    }
    this.show(farm);
  }

  shopName(id) { return t(id === 'grocery' ? 'farm.grocery' : 'business.zone.' + id); }

  _sign(text, position, cell, scale) {
    const record = { text, position, cell, scale };
    this.signs.push(record);
    this._draw(record);
  }

  _draw(record) {
    if (record.sprite) {
      this.unregisterPickable(record.sprite);
      this.group.remove(record.sprite);
      record.sprite.material.map?.dispose();
      record.sprite.material.dispose();
    }
    record.sprite = makeTextSprite(record.text(), { bg: '#fff8ecee', scale: record.scale, fontSize: 38, named: true });
    record.sprite.position.copy(record.position);
    this.group.add(record.sprite);
    this.registerPickable(record.sprite, record.cell, { magnet: 0 });
  }

  refreshLanguage() { for (const record of this.signs) this._draw(record); }

  _yard() {
    const art = sculptor(), b = art.batch(this.group);
    const mill = cottage(art, this.group, { id: 'mill', roof: 0x14acb4, trim: 0x88473b }, 1, true);
    mill.group.position.copy(this.worldPos(stations.mill.x, stations.mill.z));
    mill.group.rotation.y = .3;
    mill.group.scale.setScalar(1.15);
    if (mill.wheel) this.addEntity({ update: dt => { if (!reducedMotion()) mill.wheel.rotation.z -= dt * .0007; } });
    this._barn(b);
    const stall = art.batch(this.group); // its vegetables stay dry
    this._stall(stall);
    stall.finish();
    const { x, z } = stations.cow, pen = [[-1.45, -1.45], [1.45, -1.45], [1.45, 1.4], [-1.45, 1.4]].map(([i, k]) => ({ x: x + i, z: z + k }));
    fence(b, this, pen[0], pen[1]);
    fence(b, this, pen[0], pen[3]);
    fence(b, this, pen[1], pen[2]);
    const hay = this.worldPos(x - .9, z - .8);
    b.box(0xe9bd4f, hay.x, .2, hay.z, .7, .4, .5);
    b.box(0xc99a35, hay.x, .2, hay.z, .1, .42, .52);
    // A straw man watches over the fields.
    const s = this.worldPos(at(11, 9).x, at(11, 9).z);
    b.box(0x8c5230, s.x, .55, s.z, .08, 1.1, .08);
    b.box(0x8c5230, s.x, .8, s.z, .9, .07, .07);
    b.box(0x3b7fc4, s.x, .72, s.z, .4, .42, .26);
    b.box(0xf4d58a, s.x, 1.1, s.z, .3, .28, .28);
    b.box(0xd99c3a, s.x, 1.28, s.z, .56, .06, .52);
    b.box(0xd99c3a, s.x, 1.38, s.z, .3, .16, .28);
    this.cellAt(at(11, 9).x, at(11, 9).z).walk = false;
    // Lanterns between the houses and beside the rows, where nobody has to pass.
    for (const [i, k] of [[4, 2], [12, 2], [1, 9], [15, 9]]) {
      const post = makeProp(PROPS.lantern, .72, 'prop:lantern'), spot = at(i, k);
      post.position.copy(this.worldPos(spot.x, spot.z));
      this.group.add(post);
      for (const c of [this.cellAt(spot.x, spot.z), k === 2 && this.cellAt(spot.x, spot.z - 1)]) if (c) c.walk = false; // nor behind it
    }
    const yard = b.finish();
    yard.snow = true;
    yard.glass = [LAMPLIGHT];
    // Straw flies when a finger touches him (rustle.js).
    this.toys = [{ spot: s.clone().setY(s.y + .95), wide: .45, sound: 'boop', colours: [0xf4d58a, 0xe9bd4f, 0xd99c3a, 0x3b7fc4] }];
    this._animals(art);
  }

  _barn(b) {
    const p = this.worldPos(stations.barn.x, stations.barn.z), red = 0xc8452f;
    b.box(red, p.x, .75, p.z - .2, 2.5, 1.5, 1.7);
    for (let i = 0; i < 5; i++) b.box(i & 1 ? 0x7d4a33 : 0x8f573c, p.x, 1.55 + i * .18, p.z - .2, 2.8 - i * .5, .2, 1.9);
    b.box(red, p.x, 1.7, p.z + .6, 1.1, .5, .1);
    for (const k of [-1.25, 1.25]) b.box(0xfff3da, p.x + k, .75, p.z + .66, .1, 1.5, .06);
    b.box(0xfff3da, p.x, 1.5, p.z + .67, 2.5, .1, .06);
    b.box(0x5a2f22, p.x, .55, p.z + .66, 1, 1.1, .04);
    for (const k of [-.5, 0, .5]) b.box(0xfff3da, p.x + k, .55, p.z + .69, .07, 1.1, .03);
    b.box(0xfff3da, p.x, 1.1, p.z + .69, 1.1, .08, .03);
    b.box(LAMPLIGHT, p.x, 1.72, p.z + .68, .26, .26, .04);
    for (const k of [-.86, .86]) {
      b.box(0xfff3da, p.x + k, .86, p.z + .66, .5, .5, .04);
      b.box(LAMPLIGHT, p.x + k, .86, p.z + .69, .36, .36, .03);
      b.box(0xfff3da, p.x + k, .86, p.z + .71, .05, .36, .02);
      b.box(0xfff3da, p.x + k, .86, p.z + .71, .36, .05, .02);
    }
  }

  _stall(b) {
    const p = this.worldPos(stations.stall.x, stations.stall.z);
    b.box(0xb9793f, p.x, .35, p.z, 2.3, .7, .8);
    b.box(0xe0a45c, p.x, .74, p.z, 2.46, .1, .96);
    for (const k of [-1.1, 1.1]) b.box(0x8c5230, p.x + k, .95, p.z - .3, .1, 1.9, .1);
    for (let i = -3; i <= 3; i++) {
      b.box(i & 1 ? 0xfff6ea : 0x2f9e57, p.x + i * .36, 1.9, p.z - .05, .36, .1, 1.15);
      b.box(i & 1 ? 0xfff6ea : 0x2f9e57, p.x + i * .36, 1.78, p.z + .52, .36, .18, .06);
    }
    for (const [i, id] of ['tomato', 'carrot', 'berries', 'flour'].entries()) crate(b, p.x - .82 + i * .55, .74, p.z + .06, crateTint[id]);
  }

  _animals(art) {
    const cow = new THREE.Group(), b = art.batch(cow), white = 0xfdf8f0, brown = 0x8a5a3c;
    b.box(white, 0, .52, 0, 1, .5, .52);
    for (const [i, h, w] of [[.2, .62, .34], [-.3, .5, .26]]) b.box(brown, i, h, 0, w, .34, .54);
    for (const i of [-.36, .36]) for (const k of [-.17, .17]) { b.box(white, i, .16, k, .14, .32, .14); b.box(0x4a3a30, i, .03, k, .15, .06, .15); }
    b.box(white, .66, .74, 0, .36, .36, .36);
    b.box(0xf5b5a8, .86, .66, 0, .1, .18, .32);
    for (const k of [-.24, .24]) b.box(brown, .6, .86, k, .12, .1, .14);
    for (const k of [-.1, .1]) { b.box(0xefe2c4, .62, .97, k, .07, .12, .07); b.box(0x2a2420, .845, .8, k * 1.2, .03, .07, .06); }
    b.box(0xf5b5a8, -.1, .24, 0, .26, .1, .22);
    b.box(0xffd451, .56, .5, 0, .1, .12, .12);
    b.finish();
    cow.position.copy(this.worldPos(stations.cow.x, stations.cow.z));
    cow.rotation.y = -.75;
    this.group.add(folk(cow));
    this.registerPickable(cow, stations.cow, { anchorY: .6, magnet: 30 });
    const tuk = makeCharacter(getCreature('turtle').full, .9, null, 'creature:turtle:f'), spot = at(6, 9);
    tuk.position.copy(this.worldPos(spot.x, spot.z));
    tuk.rotation.y = .6;
    this.group.add(tuk);
    this.cellAt(spot.x, spot.z).walk = false;
    this.registerPickable(tuk, spot, { anchorY: .45 });
    this.farmer = spot;
    // The hens keep to the two rows in front, clear of the signs of the fields, of Tuk, who
    // answers a finger from a tile away, and of the sea.
    const homes = [[9, 10, 0xfdf8f0, 0xfff1da], [10, 9, 0xb5653a, 0xe0a273], [13, 10, 0xfdf8f0, 0xfff1da]].map(([x, z, ...tints]) => [at(x, z).x, at(x, z).z, ...tints]);
    const near = at(8, 9), far = at(15, 10);
    this.hens = this.addEntity(new Hens(this, art, homes, { free: (x, z) => x >= near.x && x <= far.x && z >= near.z && z <= far.z && this.cellAt(x, z)?.walk }));
    let clock = 0;
    this.addEntity({ update: dt => {
      if (reducedMotion()) return;
      clock += dt / 1000;
      cow.scale.y = 1 + Math.sin(clock * 1.7) * .012;
      cow.rotation.y = -.75 + Math.sin(clock * .4) * .12;
    } });
  }

  // Draw each field from what is saved. Only a field that changed is built again.
  show(farm) {
    for (const bed of beds) {
      const job = farm.beds[bed.id], key = JSON.stringify(job), old = this.fields[bed.id];
      if (old?.key === key) continue;
      if (old) {
        this.unregisterPickable(old.group);
        old.group.removeFromParent();
        old.group.traverse(o => o.isMesh && o.geometry.dispose());
      }
      const group = new THREE.Group(), b = sculptor().batch(group), { x, z } = plots[bed.id];
      group.position.copy(this.worldPos(x + .5, z));
      for (let i = 0; i < 6; i++) b.box(i & 1 ? 0x8a5634 : 0x9c6440, 0, .02, -1.2 + i * .48, 3.7, .06, .34);
      if (!job) {
        b.box(0x8c5230, 0, .3, 0, .09, .6, .09);
        b.box(0xffe9bd, 0, .62, 0, .7, .4, .08);
        for (const [i, id] of bed.crops.entries()) b.box(crateTint[id], (i - (bed.crops.length - 1) / 2) * .3, .62, .05, .2, .2, .03);
      } else if (job.step < 3) this._plants(b, job);
      else for (let i = 0; i < boxesOf(job); i++) crate(b, -1.35 + i % 5 * .67, .04 + (i / 5 | 0) * .001, -.6 + (i / 5 | 0) * .8, crateTint[job.crop]);
      b.finish();
      this.group.add(group);
      this.registerPickable(group, plots[bed.id], { anchorY: .3, magnet: 26 });
      this.fields[bed.id] = { key, group };
      if (old && job && !reducedMotion()) this._pop(group);
    }
  }

  _plants(b, job) {
    if (job.step === 0) return;
    const { rows, inRow } = job, s = Math.min(1.15, 3.6 / inRow / .4, 2.6 / rows / .4);
    for (let r = 0; r < rows; r++) for (let c = 0; c < inRow; c++) {
      plant[job.crop](b, (c - (inRow - 1) / 2) * Math.min(.8, 3.5 / inRow), .05, (r - (rows - 1) / 2) * Math.min(.8, 2.6 / rows), s, job.step === 2);
    }
  }

  // New plants rise out of the ground.
  _pop(group) {
    let clock = 0;
    const grow = { update: dt => {
      clock += dt / 420;
      group.scale.y = clock >= 1 ? 1 : .1 + .9 * (1 + 1.7 * (clock - 1) ** 3 + .7 * (clock - 1) ** 2);
      if (clock >= 1) this.entities = this.entities.filter(e => e !== grow);
    } };
    this.addEntity(grow);
  }

  stationAt(x, z) {
    for (const bed of beds) {
      const p = plots[bed.id];
      if (x >= p.x - 1 && x <= p.x + 2 && Math.abs(z - p.z) <= 1) return bed.id;
    }
    for (const [id, p] of Object.entries(stations)) if (Math.abs(x - p.x) <= 1 && Math.abs(z - p.z) <= 1) return id === 'mill' ? 'barn' : id;
    return x === this.farmer.x && z === this.farmer.z ? 'next' : null;
  }

  spotOf(id) { return plots[id] || stations[id]; }
}
export { icons };
