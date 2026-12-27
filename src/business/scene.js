import { equip, furnish, plate, seat } from './furnish.js';
import * as THREE from 'three';
import { TILE } from '../config.js';
import { Place } from '../chamber/index.js';
import { makeCharacter, makeProp, makeTextSprite } from '../entities.js';
import { PROPS, getCreature } from '../models.js';
import { t } from '../i18n.js';
import { BUSINESS_CUSTOMERS, RECIPES, shopById } from './data.js';

// The bakery and the pizzeria are separate scenes now (each its own hub build +
// independent economy), so a BusinessPlace renders exactly ONE shop — whichever the
// child walked into. And they are no longer the SAME room with different props: each
// shop has its own footprint so it reads as a distinct place the moment you walk in.
// The bakery is a cozy octagonal cottage (its corners are cut off); the pizzeria is a
// wider trattoria you enter with a narrow street-side vestibule. Everything that
// depends on the footprint — layout, station coords, queue, spawn — lives per-shop in
// ZONES; only the prop + display height of each station is shop-agnostic.
const STATION_DEFS = {
  counter: { prop: 'counter', height: 0.65 },
  coinTray: { prop: 'coinTray', height: 0.24, lift: 0.42 },
  orderBoard: { prop: 'orderBoard', height: 1.05 },
  prep: { prop: 'prepBoard', height: 0.18 },
  oven: { prop: 'oven', height: 1.19 },
  pantry: { prop: 'shopTable', height: 0.38 },
};

// Cozy octagonal cottage — the four corners are walled off so the bakery reads round.
const BAKERY_ROWS = [
  '####.......####',
  '##...........##',
  '#.............#',
  '#.............#',
  '#.............#',
  '#.............#',
  '#.............#',
  '#.............#',
  '#.............#',
  '#.............#',
  '#.............#',
  '##...........##',
  '####.......####',
];

// Wider trattoria: a broad dining room you enter through a narrow street vestibule
// (the stem at the bottom) — a clearly different silhouette from the bakery cottage.
const PIZZERIA_ROWS = [
  '#################',
  '#...............#',
  '#...............#',
  '#...............#',
  '#...............#',
  '#...............#',
  '#...............#',
  '#...............#',
  '#####.......#####',
  '#####.......#####',
  '#####.......#####',
];

// Per-shop storefront: the footprint (rows), where the sign hangs, the station coords
// for THIS room, the customer queue + player spawn, the pantry prop, non-station
// set-dressing, and the resident pets that make the shop feel lived-in. Bakery reuses
// dough bowl / basket visuals; pizzeria reuses pizza pan / topping crate visuals.
const ZONES = {
  bakery: {
    titleKey: 'business.zone.bakery',
    rows: BAKERY_ROWS,
    // Warm buttery-wheat floor + cream sign — cozy cottage bakery.
    floor: [0xf5e7bf, 0xecdba6],
    signBg: '#fff6e0ee',
    signAt: { x: 9, z: 1, height: 2.05 },
    pantryProp: 'shopTable',
    stations: {
      counter: { x: 7, z: 3 },
      coinTray: { x: 10, z: 3 },
      orderBoard: { x: 12, z: 2 },
      prep: { x: 5, z: 6, lift: .38 },
      oven: { x: 2, z: 7 },
      pantry: { x: 3, z: 3 },
    },
    hearth: { x: 1.72, z: 7, turn: Math.PI / 2, blocks: [6, 7, 8].flatMap(z => [{ x: 1, z }, { x: 2, z }]) },
    counter: { x0: 6, x1: 8, z: 3 },
    tables: [{ x: 11, z: 6 }, { x: 11, z: 10 }, { x: 6, z: 11 }],
    sacks: [{ x: 2, z: 4 }, { x: 4, z: 2 }],
    stove: { x: 1, z: 9 }, larder: { x: 5, z: 1 },
    queue: [{ x: 8, z: 5 }, { x: 7, z: 5 }, { x: 9, z: 5 }, { x: 6, z: 5 }],
    spawn: { x: 7, z: 7 },
    props: ['counter', 'prepBoard', 'doughBowl', 'basket', 'coinTray', 'orderBoard', 'shopTable', 'oven'],
    decor: [
      { key: 'shopTable', x: 5, z: 6, targetH: .42 },
      { key: 'doughBowl', x: 5, z: 6, targetH: .24, lift: .42, dx: -.28, dz: -.2 },
      { key: 'shopTable', x: 10, z: 3, targetH: .42 },
      { key: 'basket', x: 4, z: 3, targetH: .34 },
    ],
    ambientPets: [{ id: 'piglet', x: 7, z: 2 }],
  },
  pizzeria: {
    titleKey: 'business.zone.pizzeria',
    rows: PIZZERIA_ROWS,
    // Terracotta floor + peachy sign — warm Italian trattoria, clearly not the bakery.
    floor: [0xe7c5a6, 0xd8b088],
    signBg: '#ffe9d6ee',
    signAt: { x: 10, z: 1, height: 2.05 },
    pantryProp: 'toppingCrate',
    stations: {
      counter: { x: 9, z: 3 },
      coinTray: { x: 12, z: 3 },
      orderBoard: { x: 14, z: 2 },
      prep: { x: 5, z: 5, lift: .55 },
      oven: { x: 4, z: 2 },
      pantry: { x: 2, z: 4 },
    },
    hearth: { x: 4, z: 1.72, turn: 0, blocks: [3, 4, 5].flatMap(x => [{ x, z: 1 }, { x, z: 2 }]) },
    counter: { x0: 8, x1: 10, z: 3 },
    tables: [{ x: 14, z: 6 }, { x: 3, z: 7 }, { x: 10, z: 9 }],
    sacks: [{ x: 1, z: 3 }, { x: 1, z: 5 }],
    stove: { x: 6, z: 1 }, larder: { x: 1, z: 2 },
    queue: [{ x: 9, z: 5 }, { x: 10, z: 5 }, { x: 8, z: 5 }, { x: 11, z: 5 }],
    spawn: { x: 8, z: 6 },
    props: ['counter', 'prepBoard', 'pizzaPan', 'toppingCrate', 'coinTray', 'orderBoard', 'shopTable', 'oven'],
    decor: [
      { key: 'shopTable', x: 5, z: 5, targetH: .55 },
      { key: 'shopTable', x: 12, z: 3, targetH: .42 },
      { key: 'pizzaPan', x: 6, z: 5, targetH: .3 },
    ],
    ambientPets: [{ id: 'owl', x: 8, z: 2 }],
  },
};

function propHeight(key, fallback) {
  return fallback ?? Math.min(0.75, PROPS[key].layers.length * 0.12);
}

// Build this shop's station map: shared prop/height from STATION_DEFS merged with the
// shop's own coordinates. Copied so per-place edits never mutate the ZONES templates.
function cloneStations(zone) {
  const out = {};
  for (const [name, def] of Object.entries(STATION_DEFS)) {
    out[name] = { ...def, ...zone.stations[name], prop: name === 'pantry' ? zone.pantryProp : def.prop };
  }
  return out;
}

export class BusinessPlace extends Place {
  constructor(world, opts = {}) {
    super(world, 'hub');
    this.shopId = shopById(opts.shopId).id;
    this.indoors = true;
    this.zone = ZONES[this.shopId] || ZONES.bakery;
    this.buildFrom(this.zone.rows, { seed: opts.seed ?? 404 });
    this.stations = cloneStations(this.zone);
    this.activeStations = this.stations;
    this.stationMarkers = {};
    this.stationHits = [];
    this.queueMarkers = this.zone.queue.map((spot) => ({ ...spot }));
    // Where the player lands when entering this shop (its footprint differs per shop,
    // so the generic "bottom-left" fallback in main.js may not be a floor cell here).
    this.spawn = { ...this.zone.spawn };
    this.customers = [];
    this._customerEntities = new Set();
    this._textSprites = [];
    this.seated = [];
    this.hearth = furnish(this);
    this._placeShop();
    this.setActiveRecipe(opts.recipeId || null);
    this.showDay(opts.today, opts.upgrades);
  }

  // Per-shop floor tint so the bakery and pizzeria read as different places at a glance
  // (the shape already differs; this makes the colour differ too). Falls back to the
  // hub theme for any raised/alt cells (business rooms are all flat, so the tint wins).
  _floorColors(cell, x, z, opts) {
    const tint = this.zone?.floor;
    if (tint && cell.h === 0 && !cell.alt) return (x + z) % 2 === 0 ? tint[0] : tint[1];
    return super._floorColors(cell, x, z, opts);
  }

  _disposeTextSprite(sprite) {
    if (!sprite) return;
    sprite.material?.map?.dispose?.();
    sprite.material?.dispose?.();
    if (sprite.geometry?._owned) sprite.geometry.dispose?.();
  }

  _textSprite(key, text, opts, position) {
    const sprite = makeTextSprite(text, opts);
    sprite.position.copy(position);
    this.group.add(sprite);
    this._textSprites.push({ key, sprite, opts, position: position.clone() });
    return sprite;
  }

  refreshLanguage() {
    for (const record of this._textSprites) {
      const text = record.key === 'zone' ? t(this.zone.titleKey) : t(record.key);
      const next = makeTextSprite(text, record.opts);
      next.position.copy(record.position);
      this.group.add(next);
      this.transferPickable(record.sprite, next); // station labels stay tappable
      this.group.remove(record.sprite);
      this._disposeTextSprite(record.sprite);
      record.sprite = next;
    }
    for (const customer of this.customers) {
      const next = makeTextSprite(t(customer.nameKey), { bg: '#fff8ecdd', scale: 0.92, fontSize: 34 });
      next.position.copy(customer.label.position);
      customer.group.add(next);
      customer.group.remove(customer.label);
      this._disposeCustomerLabel(customer.label);
      customer.label = next;
    }
  }

  _placeShop() {
    // shop sign over the counter (its background tinted to the shop's palette)
    const sign = this.zone.signAt;
    const bg = this.zone.signBg || '#fff8ecdd';
    this._textSprite('zone', t(this.zone.titleKey), { bg, scale: 1.15, fontSize: 42, front: true }, this.worldPos(sign.x, sign.z, sign.height ?? 1.2));
    for (const [name, def] of Object.entries(this.stations)) {
      this.stationHits.push({ name, x: def.x, z: def.z });
      this.stationMarkers[name] = { ...def };
      const cell = this.cellAt(def.x, def.z);
      if (cell) cell.walk = false;
      // station prop + its floating name label both resolve taps to the
      // station's cell — a tap on the oven's body must open the oven, not
      // walk to the tile the iso ray reaches behind it
      const prop = name === 'oven' ? this.hearth
        : this._prop(def.prop, def.x, def.z, { targetH: propHeight(def.prop, def.height), lift: def.lift ?? 0, rotation: def.rotation });
      if (name === 'counter') prop.visible = false; // the display case of furnish.js stands here
      this.registerPickable(prop, def, { anchorY: (def.height ?? 0.5) * 0.5, magnet: 30 });
      const label = this._textSprite('business.station.' + name, t('business.station.' + name), { bg, scale: 1.08, fontSize: 36, front: true }, this.worldPos(def.x, def.z, name === 'oven' ? 1.95 : Math.max(1.15, def.height + .21)));
      this.registerPickable(label, def, { magnet: 0 });
    }
    for (const item of this.zone.decor) this._prop(item.key, item.x, item.z, item);
    this._placeAmbientPets();
  }

  // Full-size resident pets standing at the storefront — pure set-dressing that makes
  // the shop feel lived-in (the resident who moved in with the build, plus a friend).
  // Their cells are blocked so the player never stands inside a resident.
  _placeAmbientPets() {
    this._ambientPets = [];
    for (const def of this.zone.ambientPets || []) {
      const cell = this.cellAt(def.x, def.z);
      if (!cell) continue;
      const creature = getCreature(def.id);
      const mesh = makeCharacter(creature.full, 0.84, null, 'creature:' + creature.id + ':f');
      const p = this.worldPos(def.x, def.z);
      mesh.position.copy(p);
      mesh.rotation.y = .58; // face out toward the counter/player
      this.group.add(mesh);
      this.registerPickable(mesh, def, { anchorY: .45 });
      cell.walk = false;
      const baseY = p.y;
      const bob = {
        t: Math.random() * 4,
        update: (dtMs) => {
          if (this.calm) return;
          bob.t += dtMs / 1000;
          mesh.position.y = baseY + Math.abs(Math.sin(bob.t * 1.8)) * 0.05;
        },
      };
      this.addEntity(bob);
      this._ambientPets.push(mesh);
    }
  }

  _prop(key, x, z, opts = {}) {
    const prop = makeProp(PROPS[key], opts.targetH, 'prop:' + key);
    const p = this.worldPos(x, z, opts.lift ?? 0);
    prop.position.set(p.x + (opts.dx ?? 0) * TILE, p.y, p.z + (opts.dz ?? 0) * TILE);
    if (opts.rotation !== undefined) prop.rotation.y = opts.rotation;
    this.group.add(prop);
    return prop;
  }

  stationAt(x, z) {
    // A friend in the queue or behind the display case is waiting to hear the order.
    if ([...this.customers, ...this.zone.ambientPets].some(c => c.x === x && c.z === z)) return 'counter';
    if (this.zone.counter.z === z && x >= this.zone.counter.x0 && x <= this.zone.counter.x1) return 'counter';
    if (this.zone.hearth.blocks.some(c => c.x === x && c.z === z)) return 'oven';
    for (const { name, ...spot } of this.stationHits) {
      if (Math.abs(spot.x - x) + Math.abs(spot.z - z) <= 1) return name;
    }
    return null;
  }

  // A bakery only ever bakes bakery recipes (and the pizzeria only pizza), so this just
  // records the active recipe (for any prop highlight) — kept so the controller's order
  // flow stays shop-agnostic. It never switches rooms the way the old two-wing scene did.
  setActiveRecipe(recipeId) {
    this.activeRecipe = RECIPES[recipeId] ? recipeId : null;
    return this.shopId;
  }

  // The room tells how the day goes: who has eaten here, and what the shop has bought.
  showDay(today = [], upgrades = []) {
    for (const row of today.slice(this.seated.length)) {
      const customer = BUSINESS_CUSTOMERS[row.customerId], i = this.seated.length;
      if (!customer) continue;
      const spot = seat(this, i), creature = getCreature(customer.petId);
      const mesh = makeCharacter(creature.full, .84, null, 'creature:' + creature.id + ':f');
      mesh.position.copy(this.worldPos(spot.x, spot.z, .2));
      mesh.rotation.y = spot.dx ? Math.PI / 2 - .2 : .2;
      this.group.add(mesh);
      plate(this, spot, row.recipeId, i);
      const y = mesh.position.y;
      let clock = i * .8;
      this.addEntity({ update: dt => { if (!this.calm) mesh.position.y = y + Math.abs(Math.sin((clock += dt / 1000) * 1.6)) * .03; } });
      this.seated.push(mesh);
    }
    const gear = upgrades.join();
    if (gear === this._gear) return;
    this._gear = gear;
    equip(this, upgrades);
  }

  spawnCustomer(customerId, queueIndex = 0) {
    const customer = BUSINESS_CUSTOMERS[customerId];
    if (!customer) return null;
    const creature = getCreature(customer.petId);
    const spot = this.queueMarkers[queueIndex] || this.queueMarkers[0];
    if (!spot) return null;

    const group = new THREE.Group();
    const mesh = makeCharacter(creature.full, 0.92, null, 'creature:' + creature.id + ':f');
    group.add(mesh);
    const label = makeTextSprite(t(customer.nameKey), { bg: '#fff8ecdd', scale: 0.92, fontSize: 34 });
    label.position.y = 1.22;
    group.add(label);
    group.position.copy(this.worldPos(spot.x, spot.z));
    group.rotation.y = .58;
    this.group.add(group);

    const record = {
      id: customer.id,
      petId: customer.petId,
      nameKey: customer.nameKey,
      x: spot.x,
      z: spot.z,
      mesh,
      label,
      group,
    };
    this.customers.push(record);
    // Resolve the customer's actual spot, including taps on their name tag.
    this.registerPickable(group, () => ({ x: record.x, z: record.z }), { anchorY: 0.35 });

    const baseY = group.position.y;
    const bob = {
      t: queueIndex * 0.7,
      update: (dtMs) => {
        if (this.calm) return;
        bob.t += dtMs / 1000;
        group.position.y = baseY + Math.abs(Math.sin(bob.t * 2.1)) * 0.045;
        label.position.y = 1.22 + Math.sin(bob.t * 1.7) * 0.035;
      },
    };
    this._customerEntities.add(bob);
    this.addEntity(bob);
    return record;
  }

  _disposeCustomerLabel(label) {
    if (!label) return;
    label.material?.map?.dispose?.();
    label.material?.dispose?.();
    if (label.geometry?._owned) label.geometry.dispose?.();
  }

  clearCustomers() {
    for (const customer of this.customers) {
      this.unregisterPickable(customer.group);
      this._disposeCustomerLabel(customer.label);
      this.group.remove(customer.group);
    }
    this.customers = [];
    this.entities = this.entities.filter((entity) => !this._customerEntities.has(entity));
    this._customerEntities.clear();
  }
}
