import { Color } from 'three';
import { Place } from '../chamber/index.js';
import { makeCharacter, makeTextSprite } from '../entities.js';
import { sculptor } from '../grove/sculptor.js';
import { getCreature } from '../models.js';
import { reducedMotion } from '../a11y.js';
import { beacon, corners } from '../town/hex-art.js';
import { surface } from '../town/hex-world.js';
import { lampWindows, model } from '../town/models.js';
import { col, east, kits, row, west, width } from '../town/plan.js';
import { rotor } from '../town/rotor.js';
import { estate } from '../town/sites.js';
import { closet } from '../town/wear.js';
import { villages } from '../villages/atlas.js';
import { longest } from './harbour.js';
import { beside } from './isle.js';
import { aside, post, shown } from './paper.js';

// One island of the growing sea, to walk on. Only this island is built in 3D, whatever else lies in the sea.
// A piece of land is six steps wide, and the rows lie five steps apart, so every middle is a real footstep.
const RIM = 5;
export const middle = i => ({ x: RIM + 3 + 6 * col(i) + (row(i) % 2 ? 3 : 0), z: RIM + 3 + 5 * row(i) });
// Mist can be cleared anywhere, so an island may lie in pieces. Stepping stones lead from each piece to the
// nearest one, and nobody has to swim.
export function stones(land) {
  const left = new Set([...land.keys()].filter(i => land[i])), found = [], out = new Map();
  const reach = first => {
    const piece = new Set([first]);
    for (const i of piece) for (const j of beside[i]) if (land[j]) piece.add(j);
    for (const i of piece) { left.delete(i); found.push(i); }
  };
  if (left.size) reach(Math.max(...left));
  while (left.size) {
    let near = null;
    for (const i of found) for (const j of left) {
      const a = middle(i), b = middle(j), far = (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
      if (!near || far < near.far) near = { far, a, b, j };
    }
    const { a, b, j } = near, at = { ...a };
    while (at.x !== b.x || at.z !== b.z) {
      const dx = b.x - at.x, dz = b.z - at.z;
      if (Math.abs(dx) * Math.abs(b.z - a.z) >= Math.abs(dz) * Math.abs(b.x - a.x) && dx) at.x += Math.sign(dx);
      else at.z += Math.sign(dz);
      out.set(at.x + ',' + at.z, { ...at });
    }
    reach(j);
  }
  return [...out.values()];
}
export function footprint(land, path = stones(land)) {
  const grid = Array.from({ length: 2 * RIM + 27 }, () => Array(2 * RIM + 6 * width + 4).fill('#'));
  land.forEach((cell, i) => {
    if (!cell) return;
    const c = middle(i);
    for (let z = -3; z <= 3; z++) for (let x = -3; x <= 3; x++) if (5 * Math.abs(x) + 9 * Math.abs(z) <= 30) grid[c.z + z][c.x + x] = 'X';
  });
  // What is left in the water afterwards is where a stone has to lie.
  const wet = path.filter(({ x, z }) => grid[z][x] === '#');
  for (const { x, z } of wet) grid[z][x] = 'X';
  path.splice(0, path.length, ...wet);
  return grid.map(line => line.join(''));
}

const neighbours = ['duckling', 'bunny', 'kitten', 'turtle'];
export class IslePlace extends Place {
  // `guests` are the neighbours with an order, as [who, what they ask for or nothing].
  constructor(world, land, { guests = [], number, plot } = {}) {
    super(world, 'hub');
    this.land = land;
    this.plot = plot;
    const path = stones(land);
    this.buildFrom(footprint(land, path), { seed: 64 });
    // Hexagons bring a floor of their own. The painted tiles have none to lay, and still want a colour.
    this.floor.setColorAt(0, new Color());
    this.floor.visible = false;
    surface(this, land.map(cell => cell && shown(cell)), middle);
    const art = sculptor(), last = land.findLastIndex(Boolean), quay = middle(last);
    this.homes = 0;
    const b = art.batch(this.group), flowers = closet();
    land.forEach((cell, i) => { if (cell) this._piece(art, b, flowers, cell, i); });
    path.forEach((at, i) => {
      const p = this.worldPos(at.x, at.z), wide = i % 2 ? .74 : .84;
      b.box(['#b7ad9c', '#c8bfae', '#a89f91'][i % 3], p.x, -.12, p.z, wide, .24, 1.58 - wide);
      b.box('#dcd5c6', p.x, .01, p.z, wide - .16, .03, 1.42 - wide);
    });
    flowers.close(b.finish());
    // The way in is the front of the last piece of land. The boat waits beside it.
    this.spawn = { x: quay.x, z: quay.z + 2 };
    this.boat = { x: quay.x + 3, z: quay.z + 4 };
    this._boat(art);
    this._flags(art, land, number);
    this._guests(guests, path);
    this._ducks(longest(land, 'w').filter(i => shown(land[i]).includes('w')));
  }

  _piece(art, b, flowers, cell, i) {
    const c = middle(i), p = this.worldPos(c.x, c.z);
    [...cell.sides].forEach((edge, k) => {
      if (edge !== 'g') return;
      const [x, z] = corners[k], px = p.x + x * .73, pz = p.z + z * .73;
      const grow = (kind, colour, ...at) => flowers.hang(b.box(colour, ...at), kind, colour, at[0] + at[2]);
      grow('hedge', '#429544', px, .1, pz, .12, .23, .12);
      grow('bloom', ['#fe6977', '#ffdb37', '#fffceb'][(i + k) % 3], px, .24, pz, .25, .16, .24);
      grow('hedge', '#69be39', px + .19, .035, pz + .12, .18, .15, .16);
    });
    const kit = kits.some(k => k.id === cell.id) && cell.id !== 'road';
    if (kit || ['beacon', 'patch', 'sign'].includes(cell.id)) this._building(art, cell, i, c);
  }

  _building(art, cell, i, c) {
    const { x, z, through } = aside(cell.sides), spot = { x: c.x + x, z: c.z + z }, scale = through ? .95 : 1.35;
    const g = art.group(this.group), body = art.batch(g), leaves = closet();
    g.position.copy(this.worldPos(spot.x, spot.z));
    g.scale.setScalar(scale);
    const box = (u, v, y, w, d, h, colour, kind) => {
      leaves.hang(body.box(colour, (u + w / 2 - 30) / 32, (y + h / 2) / 32, (v + d / 2 - 30) / 32, w / 32, h / 32, d / 32), kind, colour, u + v + y);
      return '';
    };
    const tile = cell.id === 'patch' ? { id: 'garden', paint: 0, style: 1 } : cell;
    if (cell.id === 'beacon') beacon(true, box);
    else if (cell.id === 'patch' && this.plot) estate(this.plot, box);
    else if (cell.id === 'sign') post(box);
    else model(tile, true, { b: box, top: (u, v, y, w, d, colour) => box(u, v, y, w, d, .3, colour) });
    if (tile.id === 'wheel' || tile.id === 'wind' && tile.style !== 1) {
      const base = art.group(g, -30 / 32, 0, -30 / 32);
      base.scale.setScalar(1 / 32);
      rotor(this, art, base, tile, true);
    }
    leaves.close(body.finish()).glass = lampWindows;
    this.cellAt(spot.x, spot.z).walk = false;
    this.addGroundShadow(spot.x, spot.z, { radius: .96 * scale, opacity: .21 });
    if (['home', 'tree', 'flat'].includes(cell.id) && this.homes < neighbours.length) this._neighbour(neighbours[this.homes++], spot);
  }

  // Whoever lives here stands beside the door and hops when a finger touches them.
  _neighbour(id, spot) {
    const cell = [[1, 1], [-1, 1], [0, 2]].map(([x, z]) => ({ x: spot.x + x, z: spot.z + z })).find(at => this.cellAt(at.x, at.z)?.walk);
    if (!cell) return;
    const who = makeCharacter(getCreature(id).small, .62, null, `creature:${id}:s`);
    who.position.copy(this.worldPos(cell.x, cell.z));
    this.group.add(who);
    this.cellAt(cell.x, cell.z).walk = false;
    this.registerPickable(who, cell, { anchorY: .35 });
    let time = this.homes * 900;
    if (!reducedMotion()) this.addEntity({ update: dt => { time += dt; who.rotation.y = .5 * Math.sin(time * .0007); } });
  }

  // The road between the two flags is where the bus comes through.
  _flags(art, land, number) {
    if (!Number.isInteger(number)) return;
    [[west(number), -1, '#018694'], [east(number), 1, '#ff4a31']].forEach(([i, side, colour]) => {
      if (!land[i]) return;
      const c = middle(i), p = this.worldPos(c.x, c.z), b = art.batch(this.group), x = p.x + 2.55 * side, z = p.z - 1.05;
      b.box('#734932', x, .75, z, .1, 1.5, .1);
      b.box('#ffd84a', x, 1.52, z, .18, .14, .18);
      b.box(colour, x - .36 * side, 1.2, z, .62, .42, .06);
      b.box('#fff9e2', x - .36 * side, 1.2, z + .035, .2, .18, .03);
      b.finish();
    });
  }

  // Tuk, Pip and Olli wait near the boat, a few steps apart and never in the way.
  _guests(guests, path) {
    this.guests = [];
    const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), taken = [this.spawn, { x: this.spawn.x, z: this.spawn.z - 1 }];
    const free = this.cells.flatMap((line, z) => line.flatMap((c, x) => (c?.walk && c.ch === 'X' ? [{ x, z }] : [])))
      .filter(at => path.every(stone => far(at, stone) > 1.5)).sort((a, b) => far(a, this.spawn) - far(b, this.spawn));
    for (const [who, want] of guests) {
      const at = free.find(cell => this.cellAt(cell.x, cell.z).walk && taken.every(other => far(cell, other) >= 1.9));
      if (!at) return;
      taken.push(at);
      const { friend } = villages[who], body = makeCharacter(getCreature(friend).small, .7, null, `creature:${friend}:s`);
      const sign = want ? makeTextSprite(want, { fontSize: 44, bg: '#fff9e2', scale: 1.5 }) : null;
      body.position.copy(this.worldPos(at.x, at.z));
      if (sign) {
        sign.position.set(0, 1.62, 0);
        body.add(sign);
      }
      this.group.add(body);
      this.cellAt(at.x, at.z).walk = false;
      this.registerPickable(body, at, { anchorY: .4 });
      this.guests.push({ who, ...at, sign });
    }
  }
  // The ducklings of the old shore come to every river of three pieces or more, and swim it up and down.
  _ducks(river) {
    this.ducks = [];
    if (river.length < 3) return;
    const way = river.map(i => { const c = middle(i); return this.worldPos(c.x, c.z); }), end = way.length - 1;
    let time = 0;
    const swim = dt => {
      time += dt * .00022;
      this.ducks.forEach((duck, k) => {
        const turn = (time - k * .17 + 2 * end) % (2 * end), at = turn < end ? turn : 2 * end - turn;
        const n = Math.min(end - 1, Math.floor(at)), a = way[n], b = way[n + 1], to = turn < end ? 1 : -1;
        duck.position.lerpVectors(a, b, at - n).y = .04 + .025 * Math.sin(time * 36 + k);
        duck.rotation.y = Math.atan2(to * (b.x - a.x), to * (b.z - a.z));
      });
    };
    for (const size of [.62, .45, .45]) {
      const duck = makeCharacter(getCreature('duckling').small, size, null, 'creature:duckling:s');
      this.group.add(duck);
      this.ducks.push(duck);
    }
    swim(0);
    if (!reducedMotion()) this.addEntity({ update: swim });
  }
  thank(who) {
    const guest = this.guests.find(one => one.who === who);
    guest?.sign?.removeFromParent();
  }

  _boat(art) {
    const g = art.group(this.group), b = art.batch(g), p = this.worldPos(this.boat.x, this.boat.z);
    g.position.set(p.x, -.12, p.z);
    g.rotation.y = .8;
    b.box(0xec573c, 0, .1, 0, 1.7, .3, .8);
    b.box(0xfff6db, 0, .29, 0, 1.8, .1, .9);
    b.box(0x8c5230, .1, 1, 0, .08, 1.5, .08);
    for (let i = 0; i < 4; i++) b.box(i & 1 ? 0xfff6db : 0x25abbb, -.32 + i * .06, .62 + i * .26, 0, .76 - i * .16, .26, .05);
    b.finish();
    this.registerPickable(g, this.boat, { anchorY: .7, magnet: 26 });
    let time = 0;
    if (!reducedMotion()) this.addEntity({ update: dt => { time += dt; g.position.y = -.12 + .03 * Math.sin(time * .0016); g.rotation.z = .03 * Math.sin(time * .0011); } });
  }
}
