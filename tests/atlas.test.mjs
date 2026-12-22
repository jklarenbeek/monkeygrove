import { test } from 'vitest';
import assert from 'node:assert/strict';
import { archipelago, routes, readGrove, crops, bill, transact, flag } from '../src/atlas/grove.js';
import { at } from '../src/atlas/origin.js';
import { dressed } from '../src/atlas/terrain.js';
import { expeditionReport } from '../src/screens/expedition-report.js';
import { ready, puzzle } from '../src/atlas/academy.js';
import { TEMPLATES, parseLayout } from '../src/chamber/index.js';
import { applyIslandRows, BUILDS } from '../src/island.js';
import { getCreature } from '../src/models.js';

test('gates move to four distinct walkable shores, keeping optional story bridges independent', () => {
  for (const built of [[], ['westbridge'], ['bridge'], BUILDS.map(b => b.id)]) {
    const rows = applyIslandRows(TEMPLATES.hub[0], built);
    const { markers: m, cells } = parseLayout(archipelago(rows));
    const queue = [...m.P], seen = new Set();
    for (const { x, z } of queue) {
      if (seen.has(x + ',' + z)) continue;
      seen.add(x + ',' + z);
      for (const [a, b] of [[x - 1, z], [x + 1, z], [x, z + 1], [x, z - 1]]) {
        const c = cells[b]?.[a];
        if (c?.walk && Math.abs(c.h - cells[z][x].h) <= 1) queue.push({ x: a, z: b });
      }
    }
    for (const r of routes) {
      assert.deepEqual(m[r.code], [{ x: r.x + 1, z: r.z }]);
      assert(seen.has(r.x + 1 + ',' + r.z));
      for (let z = r.quay.z + r.dir; z !== r.z - 3 * r.dir; z += r.dir) assert.equal(cells[z][r.x].ch, 'V');
    }
    assert.equal(seen.has(Object.values(at(36, 9)).join()), built.includes('bridge'));
    assert.equal(seen.has(Object.values(at(3, 14)).join()), built.includes('westbridge'));
  }
});

test('each cleared island earns its own flag and planting rights without duplicating a second explorer', () => {
  const p = { bananas: 45 };
  for (const { id } of routes) {
    assert(!transact(p, id, 'plant', 0));
    assert.equal(flag(p, id, true), 1);
    assert(transact(p, id, 'plant', 0));
    assert(transact(p, id, 'water', 1));
    assert(!transact(p, id, 'water', 1));
    assert.equal(flag(p, id, true), 2);
    assert.equal(p.groveLand.plots[id].watered, true);
    assert.equal(readGrove().plots[id].flags, 0);
  }
  assert.equal(p.groveLand.water, 4);
  assert.equal(p.bananas, 45);
  assert(ready(p));
  flag(p, 'garden', false);
  assert(!ready(p));
  assert.deepEqual(readGrove(JSON.parse(JSON.stringify(p.groveLand))), p.groveLand);
});

test('every seed, water and market combination balances profit, donations and wallet once only', () => {
  for (const [i, c] of crops.entries()) for (const gift of [0, 1]) {
    const p = { bananas: c.cost };
    assert(transact(p, 'home', 'plant', i));
    assert.equal(p.bananas, 0);
    assert(!transact(p, 'home', 'plant', i));
    assert(!transact(p, 'home', 'sell', gift, 0));
    assert(!transact(p, 'home', 'water', 1));
    assert(!transact(p, 'home', 'water', 0, c.count));
    assert(transact(p, 'home', 'water', 0, c.count * 2));
    const earned = c.count * c.price / (1 + gift);
    const shared = gift * c.count / 2;
    assert.deepEqual(bill(p.groveLand.plots.home, gift), { income: earned, profit: earned - c.cost, gift: shared });
    assert(!transact(p, 'home', 'sell', gift, -1));
    assert(transact(p, 'home', 'sell', gift, earned - c.cost));
    assert(!transact(p, 'home', 'sell', gift, earned - c.cost));
    assert.equal(p.groveLand.sales - p.groveLand.costs, earned - c.cost);
    assert.equal(p.groveLand.shared, shared);
    assert.equal(p.bananas, earned);
  }
});

test('garden goals are optional per plot and never reserve or spend the purse', () => {
  const p = { bananas: 7 }, other = { bananas: 7 };
  for (const goal of [undefined, null, '0', -1, 0.1, 3, 32]) {
    assert.equal(readGrove({ plots: { home: { goal } } }).plots.home.goal, undefined);
    assert(!transact(p, 'home', 'goal', goal));
  }
  assert(!transact(p, 'tide', 'goal', 1));
  flag(p, 'tide', false);
  assert(transact(p, 'tide', 'goal', 1));
  assert(transact(p, 'home', 'goal', 2));
  assert(transact(p, 'home', 'goal', 0));
  assert(!transact(p, 'home', 'build', 0));
  assert.equal(p.bananas, 7);
  const saved = readGrove(JSON.parse(JSON.stringify(p.groveLand)));
  assert.equal(saved.plots.home.goal, 0);
  assert.equal(saved.plots.tide.goal, 1);
  assert.equal(readGrove(other.groveLand).plots.home.goal, undefined);
  assert(transact(p, 'tide', 'goal', 1));
  assert.equal(p.groveLand.plots.tide.goal, undefined);
  assert.equal(p.bananas, 7);
  p.bananas += 5;
  assert(transact(p, 'home', 'build', 0));
  assert.equal(p.groveLand.plots.home.goal, undefined);
  assert(!transact(p, 'home', 'goal', 0));
  assert.equal(p.bananas, 0);
  saved.plots.home.owned = 1;
  assert.equal(readGrove(saved).plots.home.goal, undefined);
});

test('dyes work on both items and do not change the base mesh. Built items can be stored and placed free', () => {
  const p = { bananas: 16 };
  assert(!transact(p, 'home', 'build', 1));
  assert(transact(p, 'home', 'build', 0));
  assert(transact(p, 'home', 'build', 0));
  assert.equal(p.groveLand.plots.home.house, null);
  assert(transact(p, 'home', 'build', 0));
  assert(transact(p, 'home', 'paint', 1));
  assert(transact(p, 'home', 'scarf', 1));
  assert.equal(p.bananas, 0);
  assert(!transact(p, 'home', 'scarf', 2));
  const monkey = getCreature('monkey').full, original = structuredClone(monkey);
  const model = dressed(monkey, p.groveLand);
  assert(model.layers.flat().join('').includes('%'));
  assert(model.layers.flat().join('').includes('!'));
  assert.deepEqual(monkey, original);
  assert.equal(readGrove({ plots: { tide: { flags: -1 } }, paint: 2 }).paint, null);
  assert(!transact(p, 'home', 'build', -1));
});

test('optional stretch work uses a rotating set of six bilingual problems, with separate evidence', () => {
  assert(ready({ expeditions: { rows: { abc: { solo: 2, hard: true } } } }));
  assert(!ready({ expeditions: { rows: { abc: { solo: 4, hard: false } } } }));
  for (let i = 0; i < 108; i++) {
    const nl = puzzle(i, 'nl'), en = puzzle(i, 'en');
    assert.equal(nl.answer, en.answer);
    assert.notEqual(nl.story, en.story);
    assert(Number.isInteger(nl.answer));
    assert.notEqual(nl.line, puzzle(i + 6, 'nl').line);
    const n = Math.floor(i / 6), x = 5 + n, a = 3 + n % 5, b = 7 + n % 7;
    const expected = [x, -(b + x) - a, (a + b) * a, a * x + b, 2 * a * x, x];
    assert.equal(nl.answer, expected[i % 6]);
  }
});

test('parents can see independent secondary progress separately from the 1F and 1S results', () => {
  const card = JSON.stringify(expeditionReport({ groveLand: { stars: 6, solo: 5 } }));
  assert(card.includes('5 / 6'));
  assert(!card.includes('1S'));
  assert(!expeditionReport({ groveLand: { stars: '6', solo: 5 } }));
});
