import { test } from 'vitest';
import assert from 'node:assert/strict';
import { coast, chartFor, saveCoast, sitesFor, shores } from '../src/town/hex.js';
import { lot, kits, readTown, saveDistrict, starter } from '../src/town/plan.js';
import { design, siteModel, verge } from '../src/town/sites.js';
import { readGrove, crops, transact } from '../src/atlas/grove.js';
import { market, exchange } from '../src/town/freight.js';

const ok = () => true;
const put = (p, cell, ref, move, persist = ok) =>
  saveCoast(p, p.town, p.coasts, move, persist, { cell, ref });
const land = (p, move) => saveCoast(p, p.town, p.coasts, move, ok);

test('personal land fills even the last tight gap with reciprocal sides and room to walk', () => {
  for (let k = 0; k < 18; k++) {
    const p = { bananas: 0 };
    for (let n = 0; n < 16; n++) {
      const state = chartFor(p, 0), choices = [...sitesFor(state, !!(k % 2))].filter(([, s]) => s.move);
      const [i, { move, sides }] = choices[(k + n*7) % choices.length];
      assert(put(p, i, 'garden', move));
      const next = chartFor(p, 0);
      assert.equal(next.board[i], sides);
      assert.deepEqual(next.links, [[i,'garden']]);
      assert(shores(next.board, i).every((side, j) => !side || side === sides[j]));
      const { x, z } = verge(sides);
      assert(5*Math.abs(x) + 9*Math.abs(z + 1) <= 30, 'Safe landing on ' + i);
    }
    const full = chartFor(p, 0);
    assert(full.board.every(Boolean) && full.lit);
    assert.equal(sitesFor(full).size, 15);
    const [cell] = sitesFor(full).keys();
    assert(put(p, cell, 'district'));
    assert.deepEqual(chartFor(p, 0).board, full.board);
    assert(put(p, cell, null));
    assert.deepEqual(chartFor(p, 0), full);
    assert.equal(p.groveLand.water, 1);
    assert.equal(p.bananas, 0);
  }
});

test('legacy lots, shipments and watering cans survive moving a link and undoing a turn', () => {
  const p = { bananas: 4 };
  for (const move of [[10,0,0],[5,1,0],[13,2,5,7],[11,0,0]]) assert(land(p, move));
  assert(exchange(p, market(p), 'pick', 0, null, ok));
  const old = structuredClone(p), offer = market(p);
  assert(put(p, 10, 'district'));
  assert(put(p, 5, 'garden'));
  assert(!exchange(p, offer, 'ship', 0, null, ok));
  assert(put(p, 13, 'garden'));
  assert.deepEqual(market(p).lines, offer.lines);
  assert.deepEqual(p.coasts[0].moves, old.coasts[0].moves);
  assert.deepEqual(p.freight, old.freight);
  assert.deepEqual(p.groveLand, old.groveLand);
  assert(put(p, 11, 0));
  assert(land(p, null));
  assert.deepEqual(chartFor(p, 0).links, [[10,'district'],[13,'garden']]);
  assert(land(p, [11,0,0]));
  assert(put(p, 10, null) && put(p, 13, null));
  assert.deepEqual(p, old);
});

test('reject unowned, empty, reserved, duplicate and forged addresses without granting any plan', () => {
  const p = { town: readTown(), bananas: 0 };
  p.town.districts[0][19] = lot('spa');
  assert(land(p, [10,0,0]));
  const before = structuredClone(p);
  for (const ref of [19, '19', 25, -1, 21, .5, {}, 'home', null, undefined]) assert(!put(p, 10, ref));
  for (const cell of [7, 8, 9, 0, 40, '10']) assert(!put(p, cell, 'garden'));
  assert(!put(p, 11, 'garden', [5,1,0]));
  assert.deepEqual(p, before);
  assert(put(p, 10, 5));
  assert(!put(p, 10, 6));
  assert(land(p, [5,1,0]));
  assert(land(p, [11,0,0]));
  const raw = p.coasts[0];
  assert.deepEqual(coast({ ...raw, links: [[10,5],[5,5],[10,6]] }).links, [[10,5]]);
  assert.deepEqual(coast({ ...raw, links: [[5,5,1],[9,0],null] }).links, []);
  assert.deepEqual(chartFor({ ...p, coasts: [{ ...raw, links: [[10,19]] }] }, 0).links, []);
  assert.deepEqual(p.town.plans, []);
});

test('failed or stale saves restore the exact town, link, garden and wallet together', () => {
  const p = { bananas: 4 };
  assert(!put(p, 10, 'district', [10,0,0], () => false));
  assert.deepEqual(p, { bananas: 4 });
  assert(put(p, 10, 5, [10,0,0]));
  const { town, coasts } = p;
  const tiles = readTown(town).districts[0];
  tiles[5] = null;
  tiles[18] = lot('spa');
  assert(!saveDistrict(p, town, 0, tiles, 4, () => { throw Error('full'); }));
  assert.equal(p.town, town);
  assert.equal(p.coasts, coasts);
  assert.equal(p.bananas, 4);
  assert(!put(p, 10, null, undefined, () => false));
  assert.equal(p.coasts, coasts);
  assert(put(p, 11, 5, [11,0,0]));
  assert(!saveCoast(p, town, coasts, [5,1,0], ok, { cell: 5, ref: 'garden' }));
  assert.deepEqual(chartFor(p, 0).links, [[11,5]]);
});

test('every kit has a visible model and links follow the active district without sharing lots', () => {
  const p = { town: readTown(), bananas: 0 };
  p.town.districts.push(starter(1));
  p.town.plans = kits.filter(k => k.price).map(k => k.id);
  for (const [i, k] of kits.entries()) {
    p.town.districts[0][i] = lot(k.id, i % 6, i % 3);
    const tile = design(i, readTown(p.town).districts[0]);
    assert.match(siteModel(tile), /path/);
    let boxes = 0;
    const b = () => { boxes++; return ''; };
    siteModel(tile, { b, top: b });
    assert(boxes > 0, k.id);
  }
  assert(put(p, 10, 0, [10,0,0]));
  p.town.current = 1;
  assert(put(p, 10, 0, [10,0,0]));
  const previous = p.coasts[0];
  const tiles = readTown(p.town).districts[1];
  tiles[0] = null;
  assert(saveDistrict(p, p.town, 1, tiles, 0, ok));
  assert.equal(p.coasts[0], previous);
  assert.deepEqual(chartFor(p, 1).links, []);
  assert.deepEqual(chartFor(p, 0).links, [[10,0]]);
});

test('the same garden shows the right number of crops and pays once through either entrance', () => {
  for (const [i, crop] of crops.entries()) {
    const p = { bananas: 40 };
    assert(put(p, 10, 'garden', [10,0,0]));
    assert(transact(p, 'home', 'build', i));
    assert(transact(p, 'home', 'plant', i));
    const show = () => siteModel(design('garden', [], readGrove(p.groveLand).plots.home));
    const sprouts = show();
    assert(transact(p, 'home', 'water', 0, crop.count * 2));
    const mature = show();
    assert.notEqual(sprouts, mature);
    assert.equal(mature.split('#' + crop.colour.toString(16)).length - 1, crop.count);
    const profit = crop.count * crop.price - crop.cost;
    assert(transact(p, 'home', 'sell', 0, profit));
    assert(!transact(p, 'home', 'sell', 0, profit));
    assert.notEqual(show(), sprouts);
    assert.equal(p.groveLand.plots.home.harvests, 1);
  }
});
