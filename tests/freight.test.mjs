import { test } from 'vitest';
import assert from 'node:assert/strict';
import { cells, put } from '../src/sea/isle.js';
import { cost, readSea, saveIsle } from '../src/sea/save.js';
import { market, exchange, capacity } from '../src/town/freight.js';
import { transact } from '../src/atlas/grove.js';
import { budget, project, fundQuay, switchLift } from '../src/town/budget.js';

const day = '2026-12-12';
const ok = () => true;
// A road from the blue flag and a river along the south beach, as long as the test needs them.
const land = (road, river, ...more) => [[10, 11, 12, 13, 14].slice(0, road).map(i => [i, 'road']),
  [20, 21, 22, 23, 24].slice(0, river).map(i => [i, 'stream']), more].flat()
  .reduce((l, [i, id]) => put(l, i, { id }), Array(cells).fill(null));
const rebuild = (p, next, save = ok) => saveIsle(p, p.sea, 0, next, cost(p, next).total, save);
function player(next = land(3, 3)) {
  const p = { bananas: 0 };
  assert(rebuild(p, next));
  return p;
}
const quote = p => market(p, day);
const act = (p, cmd, i, answer, save = ok) => exchange(p, quote(p), cmd, i, answer, save, day);
function trip(p, i) {
  assert(act(p, 'pick', i));
  assert(act(p, 'ship', i));
}
const picks = p => quote(p).lines.map(l => l.pick);

test('households and village reconcile for both rules and both crate choices', () => {
  for (const fees of [false, true]) for (const credit of [false, true]) {
    const b = budget(fees, credit);
    const tuk = (fees ? 2 : 4) - (credit ? 2 : 0), pip = fees ? 6 : 4;
    assert.deepEqual(b.homes.map(h => h.paid), [tuk, pip]);
    assert.deepEqual(b.homes.map(h => h.left), [12 - tuk, 18 - pip]);
    assert.equal(b.fund, b.reserve + tuk + pip);
    assert.equal(b.left, credit ? 0 : 2);
    assert.equal(b.homes[0].left + b.homes[1].left + b.wages + b.parts + b.left, 32);
  }
});

test('a budget retry is atomic and only the first completed plan can earn a prize', () => {
  const p = player(), original = structuredClone(p);
  const game = { phase: 'fund', fees: true, credit: true, helped: true };
  const fail = () => { throw new Error('disk full'); };
  const pay = (owner, amount) => { owner.bananas += amount; return { bananas: amount }; };
  assert(!fundQuay(p, game, 1, pay, ok));
  assert(!fundQuay(p, game, 0, () => { pay(p, 2); return fail(); }, ok));
  assert.deepEqual(p, original);
  assert(fundQuay(p, game, 0, pay, ok));
  assert(!fundQuay(p, game, 0, pay, ok));
  const saved = project(p);
  assert(!switchLift(p, game, fail));
  assert.equal(project(p), saved);
  const next = { phase: 'fund', source: saved, fees: false, credit: false };
  assert(!fundQuay(p, next, 2, pay, () => false));
  assert.equal(project(p), saved);
  assert(fundQuay(p, next, 2, pay, ok));
  assert(!switchLift(p, game, ok));
  assert.equal(p.bananas, 2);
  assert.equal(next.before.left, 0);
  assert.equal(project(p).helped, true);
});

test('a shared crane respects cargo, edited links, stale offers, route caps and storage', () => {
  const p = player(), game = { phase: 'fund', fees: false, credit: false };
  assert(act(p, 'pick', 0));
  const old = quote(p);
  assert(fundQuay(p, game, 2, ok, ok));
  assert(!exchange(p, old, 'ship', 0, 0, ok, day));
  assert(act(p, 'ship', 0));
  assert.deepEqual(p.freight.stock, [3,0]);
  assert.deepEqual(quote(p).lines.map(l => l.pick), [4,4]);
  for (const i of [1,0,1,0]) trip(p, i);
  assert.deepEqual(p.freight.stock, [8,8]);
  assert(!act(p, 'pick', 1));
  assert(act(p, 'sell', 1, quote(p).offers[1].net));
  assert(rebuild(p, land(3, 2)));
  assert.equal(quote(p).lines[1].pick, 3);
  assert(switchLift(p, game, ok));
  assert.equal(quote(p).lines[1].pick, 2);
  assert(switchLift(p, game, ok));
  assert(rebuild(p, land(3, 1)));
  assert(!act(p, 'pick', 1));
  assert.equal(project(p).paused, false);
});

test('mist, a single piece and loose pieces of road carry nothing', () => {
  const p = { bananas: 0 };
  assert.deepEqual(picks(p), [0, 0]);
  assert(!act(p, 'pick', 0));
  assert.deepEqual(p, { bananas: 0 });
  const loose = player([[10, 'road'], [12, 'road'], [20, 'stream'], [24, 'stream']].reduce((l, [i, id]) => put(l, i, { id }), land(0, 0)));
  assert.deepEqual(picks(loose), [0, 0]);
  assert(!act(loose, 'pick', 0));
  assert(rebuild(loose, put(readSea(loose).isles[0].land, 11, { id: 'road' })));
  assert.deepEqual(picks(loose), [3, 0]);
  trip(loose, 0);
});

test('production, transport and sales are separate saved actions, bounded by real route and store', () => {
  let p = player();
  assert(!act(p, 'ship', 1));
  assert(act(p, 'pick', 1));
  assert(!act(p, 'pick', 1));
  p = JSON.parse(JSON.stringify(p));
  assert.deepEqual(p.freight.stock, [0,0]);
  assert.deepEqual(p.freight.yards[0].crates, [0,3]);
  const shown = quote(p);
  assert(rebuild(p, land(3, 2)));
  assert(!exchange(p, shown, 'ship', 1, 0, ok, day));
  assert(act(p, 'ship', 1));
  assert.deepEqual(p.freight.stock, [0,2]);
  assert(rebuild(p, land(3, 1)));
  assert(!act(p, 'ship', 1));
  assert(rebuild(p, land(3, 3)));
  assert(act(p, 'ship', 1));
  assert.deepEqual(p.freight.stock, [0,3]);
  assert(!act(p, 'ship', 1));
  for (let i = 0; i < 3; i++) trip(p, 0);
  assert.deepEqual(p.freight.stock, [capacity,3]);
  assert(!act(p, 'pick', 0));
  assert.equal(p.bananas, 0);
});

test('honest shares, correct stock and a real purchase from a zero balance', () => {
  const p = player();
  trip(p, 0);
  const a = quote(p);
  assert(!act(p, 'sell', 2, a.offers[2].net));
  assert(!act(p, 'sell', 0, 4));
  assert(act(p, 'sell', 0, 3));
  assert(!exchange(p, a, 'sell', 0, 3, ok, day));
  assert.equal(p.bananas, 3);
  assert.equal(p.freight.shared, 1);
  assert.deepEqual(p.freight.stock, [1,0]);
  assert(!transact(p, 'home', 'plant', 2));
  assert(transact(p, 'home', 'plant', 1));
  trip(p, 1);
  assert(act(p, 'sell', 1, 5));
  assert.equal(p.groveLand.water, 2);
  assert.equal(p.groveLand.seedTypes, 7);
  assert(transact(p, 'home', 'water', 1));
  assert.equal(p.groveLand.water, 1);
  assert.equal(p.freight.income, 8);
  assert.equal(p.bananas, 5);
  assert(!p.townOrders && !p.curriculum);
});

test('a working powered ice shop changes the recipe price, a stalled one cannot', () => {
  const p = player();
  trip(p, 0);
  trip(p, 1);
  assert.equal(quote(p).offers[2].net, 5);
  const street = [[5, 'home'], [6, 'shop'], [16, 'factory']], shop = land(3, 3, ...street, [7, 'wind']);
  assert(!rebuild(p, shop));
  assert(!quote(p).offers[2].frozen);
  p.bananas = 6;
  assert(rebuild(p, shop));
  assert(quote(p).offers[2].frozen);
  assert(rebuild(p, land(3, 3, ...street)));
  assert(!act(p, 'sell', 2, 7));
  assert(rebuild(p, shop));
  assert(act(p, 'sell', 2, 7));
  assert.deepEqual(p.freight.stock, [1,1]);
  assert.equal(p.bananas, 7);
});

test('a new day brings new orders, and turning the clock back brings none', () => {
  const p = player(), next = '2026-12-13';
  trip(p, 0);
  assert(act(p, 'sell', 0, 3));
  trip(p, 0);
  assert(act(p, 'sell', 0, 5));
  trip(p, 0);
  assert(!act(p, 'sell', 0, 3));
  assert(!exchange(p, quote(p), 'sell', 0, 5, ok, next));
  assert(exchange(p, market(p, next), 'sell', 0, 5, ok, next));
  assert.equal(quote(p).offers[0].sold, 1);
  assert.equal(p.bananas, 13);
});

test('failed storage, stale profile and tampered quote cannot mint or lose cargo or payment', () => {
  const p = player(), other = player();
  assert(!act(p, 'pick', 0, null, () => false));
  assert(!Object.hasOwn(p, 'freight'));
  assert(!exchange(other, quote(p), 'pick', 0, 0, ok, day));
  const fake = quote(p);
  fake.lines[0].ship = 8;
  assert(!exchange(p, fake, 'ship', 0, 0, ok, day));
  assert(act(p, 'pick', 1));
  const source = p.freight;
  assert(!act(p, 'ship', 1, null, () => { throw Error('full'); }));
  assert.equal(p.freight, source);
  assert(act(p, 'ship', 1));
  const loaded = p.freight;
  assert(!act(p, 'sell', 1, 5, () => false));
  assert.equal(p.freight, loaded);
  assert(!Object.hasOwn(p, 'groveLand'));
  assert.equal(p.bananas, 0);
  p.bananas = Number.MAX_SAFE_INTEGER;
  assert(!act(p, 'sell', 1, 5));
  for (const patch of [{v:2},{stock:[-1,2]}, {day:'2026-02-31'}, {deals:[0,0,9]}, {yards:[null]}]) {
    const bad = { ...p, freight: { ...loaded, ...patch } };
    assert.equal(quote(bad), null);
  }
});

test('only gardens and fountains beside the road can increase a harvest', () => {
  const p = player(land(2, 2, [24, 'fountain'], [4, 'garden']));
  assert.deepEqual(picks(p), [2, 2]);
  // The cart starts at the last door of the road, so a house makes the way one longer. A garden adds its own berries.
  assert(rebuild(p, land(2, 2, [12, 'home'])));
  assert.deepEqual(picks(p), [3, 2]);
  assert(rebuild(p, land(2, 2, [12, 'garden'])));
  assert.deepEqual(picks(p), [4, 2]);
  assert(rebuild(p, land(2, 2, [12, 'home'], [5, 'fountain'])));
  assert.deepEqual(picks(p), [3, 3]);
  trip(p, 0);
  trip(p, 1);
  assert.deepEqual(p.freight.stock, [3,3]);
});

test('each real sale pays one seed and can inside the stock and cash transaction', () => {
  for (const who of [0, 1, 2]) {
    const p = player();
    const garden = p.groveLand = { seedTypes: 255, water: 3, starSeeds: 1 };
    trip(p, 0);
    trip(p, 1);
    assert.equal(p.groveLand, garden);
    const m = quote(p), { net } = m.offers[who];
    const sell = persist => exchange(p, m, 'sell', who, net, persist, day);
    const before = structuredClone(p);
    for (const fail of [() => false, () => { throw Error('full'); }]) {
      assert(!sell(fail));
      assert.deepEqual(p, before);
      assert.equal(p.groveLand, garden);
      assert.equal(p.freight, m.source);
    }
    let receipt;
    assert(sell(prize => { receipt = prize; return true; }));
    assert.deepEqual(receipt, { water: 1, seed: 8 });
    assert(!sell(ok));
    assert.equal(p.bananas, net);
    assert.equal(p.freight.income, net);
    assert.equal(p.freight.shared, 1);
    assert.equal(p.groveLand.water, 4);
    assert.equal(p.groveLand.starSeeds, 2);
    trip(p, 0);
    trip(p, 1);
    assert(act(p, 'sell', who, quote(p).offers[who].net));
    assert(!act(p, 'sell', who, quote(p).offers[who].net));
    assert.equal(p.groveLand.starSeeds, 3);
    assert.equal(p.groveLand.water, 5);
  }
});
