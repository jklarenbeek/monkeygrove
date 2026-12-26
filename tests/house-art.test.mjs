// The portraits of the houses come from the boxes of the houses themselves.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { houses } from '../src/atlas/strand.js';
import { portrait } from '../src/atlas/house-art.js';

test('every house of Music Beach has its own sound portrait', () => {
  const art = houses.map(h => portrait(h.id));
  assert.equal(new Set(art).size, 7);
  for (const svg of art) {
    assert.doesNotMatch(svg, /NaN|undefined/);
    assert.ok(svg.match(/<path/g).length > 60);
  }
  assert.equal(portrait('mango'), art[1], 'drawn once and kept');
});
