import { test } from 'vitest';
import assert from 'node:assert/strict';
import { BANYAN, GEMS, gemOf, gems, grown } from '../src/gemtree.js';
import { gemTree } from '../src/screens/gem-art.js';

const all = Array.from({ length: 100 }, (_, i) => `${i % 10 + 1}x${Math.floor(i / 10) + 1}`);

test('the ten gems hold the hundred facts, and twins share one', () => {
  assert.equal(GEMS.length, 10);
  assert.deepEqual(grown([]), Array(10).fill(0));
  assert.deepEqual(grown(all), Array(10).fill(1));
  for (let n = 1; n <= 10; n++) {
    const own = all.filter(key => gemOf(...key.split('x').map(Number)) === n);
    assert.equal(own.length, 2 * n - 1);
    assert.equal(grown(own)[n - 1], 1);
    assert.ok(own.length === 1 || grown(own.slice(1))[n - 1] < 1, 'one missing fact and the gem is not whole');
    assert.equal(grown(own).filter(Boolean).length, 1);
  }
  assert.equal(gemOf(6, 7), gemOf(7, 6));
});

test('a gem hangs in the tree for every table that has begun, and none before', () => {
  const FACETS = 8 * 3;
  const count = (sizes, around) => gems(sizes, around).attributes.position.count / FACETS;
  assert.equal(count(grown([])), 0);
  assert.equal(count(grown(['3x7', '7x3', '1x1'])), 2);
  assert.equal(count(grown(all)), 10);
  assert.equal(count(grown(all), true), 20);
  const art = lit => (gemTree(lit).match(/<text/g) || []).length;
  assert.equal(art([]), 0);
  assert.equal(art(new Set(['3x7', '7x3', '1x1'])), 2);
  assert.equal(art(all), 10);
});

test('nobody who walks around the tree has its crown in the face, and its foot stays on its own tile', () => {
  const tall = BANYAN.layers.length, block = 2.6 / tall;
  BANYAN.layers.forEach((rows, y) => rows.forEach((row, z) => [...row].forEach((c, x) => {
    if (c === '.') return;
    const away = (Math.max(Math.abs(x - 6.5), Math.abs(z - 6.5)) + .5) * block;
    assert.ok(away <= .53 || y * block > 1.35, `${x},${y},${z}`);
  })));
});
