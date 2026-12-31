import { test } from 'vitest';
import assert from 'node:assert/strict';
import { patterns, turn } from '../src/town/hex.js';
import { estate, verge } from '../src/town/sites.js';
import { crops, readGrove, transact } from '../src/atlas/grove.js';

test('a building beside a road or a river leaves room to walk', () => {
  for (const pattern of patterns) for (let n = 0; n < 6; n++) {
    const sides = turn(pattern, n), { x, z } = verge(sides);
    assert(5*Math.abs(x) + 9*Math.abs(z + 1) <= 30, sides);
    if (!/[rw]/.test(sides)) assert.deepEqual([x, z], [0, 0]);
    else assert(x || z, sides);
  }
});

test('the home garden on an island shows the crops that really grow there', () => {
  for (const [i, crop] of crops.entries()) {
    const p = { bananas: 40 }, ink = '#' + crop.colour.toString(16);
    assert(transact(p, 'home', 'build', i));
    assert(transact(p, 'home', 'plant', i));
    const show = () => {
      const seen = [];
      estate(readGrove(p.groveLand).plots.home, (...box) => { seen.push(box[6]); return ''; });
      return seen.filter(c => c === ink).length;
    };
    const sprouts = show();
    assert(transact(p, 'home', 'water', 0, crop.count * 2));
    assert.equal(show() - sprouts, crop.count);
    const profit = crop.count * crop.price - crop.cost;
    assert(transact(p, 'home', 'sell', 0, profit));
    assert(!transact(p, 'home', 'sell', 0, profit));
    assert.equal(show(), sprouts);
    assert.equal(p.groveLand.plots.home.harvests, 1);
  }
});
