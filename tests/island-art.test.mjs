// The cards of the page "On the island" are small scenes, and every card has its own.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scenery } from '../src/atlas/island-art.js';

test('every card of the island page has its own scene', () => {
  const page = readFileSync(new URL('../src/atlas/map.js', import.meta.url), 'utf8');
  const ids = [...page.matchAll(/view\('([\w-]+)'/g)].map(m => m[1]);
  assert.equal(ids.length, 6);
  const art = ids.map(scenery);
  assert.equal(new Set(art).size, 6);
  for (const svg of art) assert.doesNotMatch(svg, /NaN|undefined/);
  assert.equal(scenery('pets'), art[ids.indexOf('pets')], 'drawn once and kept');
});
