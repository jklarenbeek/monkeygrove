// Every plant a child can win has a drawing of its own, and keeps it a secret until then.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { flowers } from '../src/atlas/garden.js';
import { bed, plantArt, plantShadow } from '../src/atlas/flower-art.js';
import { pixels } from '../src/screens/pixels.js';

test('all plants of the garden are drawn, each in its own way', () => {
  const art = flowers.map(plant => plantArt(plant.id));
  assert.equal(new Set(art).size, flowers.length);
  for (const svg of art) assert.doesNotMatch(svg, /undefined/, 'every letter has a colour');
});

test('a plant still to be won shows its shape in one colour', () => {
  for (const { id } of flowers) {
    const shadow = plantShadow(id);
    assert.equal(new Set(shadow.match(/fill="[^"]+"/g)).size, 1);
    assert.equal(shadow.match(/M\d+ \d+h\d+/g).length, plantArt(id).match(/M\d+ \d+h\d+/g).length);
  }
});

test('neighbours in a row become one block', () => {
  assert.equal(pixels(['AA.A', '.B'], { A: 'red', B: 'blue' }), '<path fill="red" d="M0 0h2v1.04h-2ZM3 0h1v1.04h-1Z"/><path fill="blue" d="M1 1h1v1.04h-1Z"/>');
});

test('a bed holds as many plants as the sum, in equal rows', () => {
  for (const [n, row] of [[2, 2], [3, 3], [4, 4], [6, 3], [8, 4]]) {
    const art = bed('carrot', n);
    assert.equal(art.split('<svg').length - 1, n);
    assert.match(art, new RegExp(`--row:${row}"`));
  }
});
