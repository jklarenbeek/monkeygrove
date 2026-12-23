import { test } from 'vitest';
import assert from 'node:assert/strict';
import { archipelago, readGrove, transact } from '../src/atlas/grove.js';
import { TEMPLATES, parseLayout } from '../src/chamber/index.js';
import { applyIslandRows } from '../src/island.js';
import { limit, area, lot, starter, readTown, saveDistrict } from '../src/town/plan.js';
import { board, pier, quay, address, district, join, destination, journey, earned, settle, contract, working, chooseDistrict } from '../src/town/life.js';

const yes = () => true;
const base = () => ({ bananas: 10, town: readTown(), groveLand: readGrove() });
function planned() {
  const tiles = starter(0);
  tiles[13] = tiles[14] = lot('road');
  tiles[18] = lot('garden');
  tiles[8] = lot('factory');
  const p = base();
  assert(saveDistrict(p, p.town, 0, tiles, 6, yes));
  return p;
}

test('the east bridge reaches all front doors on every full island without opening either old bridge', () => {
  assert.equal(district({}), null);
  const old = archipelago(TEMPLATES.hub[0]);
  assert.equal(join(old, null), old);
  for (let index = 0; index < limit; index++) {
    const rows = archipelago(applyIslandRows(TEMPLATES.hub[0], index % 2 ? ['bridge'] : ['westbridge']));
    const { cells, markers } = parseLayout(join(rows, { index }));
    const sites = Array.from({ length: area }, (_, i) => address(index, i));
    for (const { x, z } of [...sites, board]) cells[z][x].walk = false;
    const queue = [...markers.P], seen = new Set();
    for (const { x, z } of queue) {
      if (seen.has(x + ',' + z)) continue;
      seen.add(x + ',' + z);
      for (const [a, b] of [[x - 1, z], [x + 1, z], [x, z + 1], [x, z - 1]]) {
        const c = cells[b]?.[a];
        if (c?.walk && Math.abs(c.h - cells[z][x].h) <= 1) queue.push({ x: a, z: b });
      }
    }
    assert(seen.has(pier.x + ',' + pier.z));
    for (const { x, z } of sites) assert(seen.has((x + 1) + ',' + z));
    for (const [z, row] of rows.entries()) assert(join(rows, { index })[z].startsWith(row.slice(0, pier.x - 1)));
    for (const code of ['t', 'g', 'u', 'y']) {
      const [{ x, z }] = markers[code];
      assert(seen.has(x + ',' + z));
    }
  }
});

test('villagers use the saved network, seek shelter and the ice order needs a working shop', () => {
  const p = planned();
  let d = district(p);
  assert.deepEqual([0, 1, 2].map(who => destination(d, who).id), ['home', 'garden', 'shop']);
  assert.equal(destination(d, 1, { weather: 'rain' }).id, 'home');
  assert.equal(destination(d, 2, { shelter: true }).id, 'home');
  const path = journey(d, 2, destination(d, 2));
  assert.deepEqual(path.at(-1), { x: pier.x + 5, z: pier.z - 1 });
  assert(path.some(pt => pt.x === quay.x && pt.z === quay.z));
  assert(path.every((pt, i) => !i || Math.abs(pt.x - path[i - 1].x) + Math.abs(pt.z - path[i - 1].z) <= 2));
  assert(working(d.tiles, d.info, 7));
  const tiles = p.town.districts[0];
  tiles[15] = tiles[17] = tiles[19] = lot('spa');
  p.town.plans.push('spa');
  d = district(p);
  assert(!contract(d, 2).ready);
  assert(!working(d.tiles, d.info, 7));
  assert(!settle(p, p.town, 2, 4, yes));
  tiles[10] = null;
  d = district(p);
  assert.equal(d.stops.length, 0);
  for (const who of [0, 1, 2]) {
    assert(!contract(d, who).ready);
    assert.deepEqual(journey(d, who, destination(d, who)).at(-1), pier);
  }
});

test('a visit is free, orders pay only the margin, and the flower delivery waters a real crop', () => {
  const p = planned();
  const old = JSON.stringify(p);
  assert(!settle(p, p.town, 0, 4, yes));
  assert(!settle(p, p.town, 3, 5, yes));
  assert(!settle(p, {}, 0, 3, yes));
  assert(!settle(p, p.town, 1, 4, () => false));
  assert(!settle(p, p.town, 1, 4, () => { throw Error('full'); }));
  assert.equal(JSON.stringify(p), old);
  for (const [who, profit] of [3, 4, 4].entries()) assert(settle(p, p.town, who, profit, yes));
  assert.equal(p.bananas, 15);
  assert.equal(earned(p, 0), 7);
  assert.equal(earned(p, 1), 0);
  assert.equal(p.groveLand.water, 4);
  assert.equal(p.groveLand.seedTypes, 31);
  assert(transact(p, 'home', 'plant', 0));
  assert(transact(p, 'home', 'water', 1));
  assert.equal(p.groveLand.water, 3);
  const saved = JSON.parse(JSON.stringify(p));
  assert(saveDistrict(saved, saved.town, 0, saved.town.districts[0], 0, yes));
  for (const [who, profit] of [3, 4, 4].entries()) assert(!settle(saved, saved.town, who, profit, yes));
  assert.equal(saved.bananas, 15);
  assert.equal(saved.groveLand.water, 3);
  assert.equal(saved.groveLand.seedTypes, 31);
  assert.equal(earned(planned(), 0), 0);
  assert.equal(earned({ townOrders: [8] }, 0), 0);
});

test('two free orders bootstrap ownership from zero, even when building a new district later', () => {
  const p = base();
  p.bananas = 0;
  const tiles = starter(0);
  tiles[13] = tiles[14] = lot('road');
  tiles[18] = lot('park');
  assert(saveDistrict(p, p.town, 0, tiles, 0, yes));
  assert(settle(p, p.town, 0, 3, yes));
  assert(settle(p, p.town, 1, 4, yes));
  tiles[8] = lot('factory');
  assert(saveDistrict(p, p.town, 0, tiles, 6, yes));
  assert(settle(p, p.town, 2, 4, yes));
  assert.equal(p.bananas, 5);
  assert(saveDistrict(p, p.town, 1, tiles, 0, yes));
  assert.equal(earned(p, 1), 0);
  assert.equal(earned(p, 0), 7);
});


test('a bus journey cannot mint land, charge bananas or leave the active district changed on failure', () => {
  const p = planned();
  const old = p.town;
  assert(!chooseDistrict(p, {}, 1, yes));
  assert(!chooseDistrict(p, old, -1, yes));
  assert(!chooseDistrict(p, old, 2, yes));
  assert(!chooseDistrict(p, old, 1, () => false));
  assert.equal(p.town, old);
  assert(chooseDistrict(p, old, 1, yes));
  assert(!chooseDistrict(p, old, 0, yes));
  assert.equal(p.town.current, 1);
  assert.equal(p.town.districts, old.districts);
  assert.equal(p.bananas, 4);
  assert(chooseDistrict(p, p.town, 0, yes));
  assert.deepEqual(p.town, old);
});

test('a saved wish award and a paid plan commit once, even with full seeds and a linked coast', () => {
  const tiles = starter(0);
  tiles[13] = tiles[14] = lot('road');
  tiles[18] = lot('garden');
  tiles[8] = lot('factory');
  const p = { bananas: 6, coasts: [{ links: [[7, 5]] }], groveLand: { seedTypes: 255, starSeeds: 2, water: 4 } };
  const sibling = structuredClone(p);
  for (const fail of [() => false, () => { throw Error('full'); }]) {
    assert(!saveDistrict(p, undefined, 0, tiles, 6, fail));
    assert.deepEqual(p, sibling);
  }
  assert(!saveDistrict(p, undefined, 0, tiles, 0, yes));
  assert(saveDistrict(p, undefined, 0, tiles, 6, prize => {
    assert.deepEqual(prize, { bananas: 0, water: 1, seed: 8 });
    return true;
  }));
  assert.equal(p.bananas, 0);
  assert.deepEqual(p.coasts, sibling.coasts);
  const old = p.town;
  const reset = starter(0);
  assert(saveDistrict(p, old, 0, reset, 0, yes));
  assert(!saveDistrict(p, old, 0, tiles, 0, yes));
  assert(saveDistrict(p, p.town, 0, tiles, 0, yes));
  assert.equal(p.groveLand.starSeeds, 3);
  assert.equal(p.groveLand.water, 5);
  assert.deepEqual(p.town.plans, ['factory']);
  assert(settle(p, p.town, 1, 4, yes));
  assert.equal(p.groveLand.starSeeds, 4);
  assert.equal(p.groveLand.water, 6);
  assert.equal(p.bananas, 4);
  assert(!settle(p, p.town, 1, 4, yes));
  assert.equal(sibling.groveLand.starSeeds, 2);
});

test('legacy completed streets, repainting and previously settled orders are not new work', () => {
  const p = planned();
  delete p.town.badges;
  p.townOrders = [3];
  delete p.groveLand;
  const design = structuredClone(p.town.districts[0]);
  design[5].paint = 2;
  assert(saveDistrict(p, p.town, 0, design, 0, yes));
  assert(!settle(p, p.town, 0, 3, yes));
  assert(!settle(p, p.town, 1, 4, yes));
  assert(!settle(p, p.town, 2, 4, () => false));
  assert(!Object.hasOwn(p, 'groveLand'));
  assert(settle(p, p.town, 2, 4, yes));
  assert.equal(p.groveLand.water, 1);
  assert.equal(p.groveLand.seedTypes, 3);
});
