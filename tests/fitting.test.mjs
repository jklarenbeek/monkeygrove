import { test } from 'vitest';
import assert from 'node:assert/strict';
import { seedName } from '../src/atlas/estate.js';
import { fitting } from '../src/atlas/paper.js';
import { prizeText } from '../src/atlas/seedprize.js';

const long = html => +html.match(/--long:(\d+)/)[1];

test('the longest word decides the letters, and a seed may break at a hyphen', () => {
  assert.equal(long(fitting('1.º ano')), 3);
  assert.equal(long(fitting('Pré-escolar')), 11);
  assert.equal(long(seedName('Sonnenblume')), 11);
  assert.equal(long(seedName('Sternblume ×\u00a03')), 10);
  assert.equal(long(seedName('Hortelã-pimenta')), 7);
  assert.equal(long(seedName('Подсол\u00adнечник')), 6);
});

test('the drop of water stays on the line of the seed', () => {
  assert.match(prizeText({ bananas: 2, seed: 1, water: 1 }), /^🍌 \+2 · 🌱\u00a0.+\u00a0·\u00a0💧\u00a0\+1$/u);
  assert.equal(prizeText({ bananas: 2, water: 1 }), '🍌 +2 · 💧\u00a0+1');
  assert.equal(prizeText({ bananas: 2 }), '🍌 +2');
});
