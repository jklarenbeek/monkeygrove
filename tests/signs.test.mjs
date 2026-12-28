// Each card of the map has a sign in blocks.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sign, signs } from '../src/atlas/signs.js';

test('every sign is a square picture of its own', () => {
  const seen = signs.map(sign);
  assert.equal(new Set(seen).size, signs.length);
  for (const art of seen) {
    const [, w, h] = art.match(/viewBox="[-\d.]+ [-\d.]+ (\d+) (\d+)"/);
    assert.equal(w, h);
    assert.doesNotMatch(art, /undefined|NaN/);
  }
});

test('the map asks only for signs that exist, and uses them all', () => {
  const map = readFileSync(new URL('../src/atlas/map.js', import.meta.url), 'utf8');
  const asked = [...map.matchAll(/\bsign\(([^)]*)\)/g)].flatMap(m => [...m[1].matchAll(/'(\w+)'/g)].map(x => x[1]));
  assert.deepEqual([...new Set(asked)].sort(), [...signs].sort());
});
