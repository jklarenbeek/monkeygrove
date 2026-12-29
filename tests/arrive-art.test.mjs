// @vitest-environment happy-dom
// The three questions of a new explorer carry the chase of the title on; the same pages from the map do not.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { arrival } from '../src/atlas/arrive-art.js';
import { arm, body, hand, head, mirror, pole, rotor, sack, tail, tub } from '../src/title-models.js';

test('each question has its own picture, drawn once and kept', () => {
  const art = ['name', 'group', 'age'].map(arrival);
  assert.equal(new Set(art).size, 3);
  for (const svg of art) {
    assert.doesNotMatch(svg, /NaN|undefined/);
    assert.match(svg, /class="ex-isle at-tale"/); // hidden and made smaller with the island on low screens
    assert.match(svg, /aria-hidden="true"/);
  }
  assert.equal(arrival('age'), art[2]);
});

test('every block of the parrot, the tub and the sack has a colour', () => {
  for (const model of [arm, body, hand, head, mirror(arm), pole, rotor, sack, tail, tub])
    for (const row of model.layers.flat()) for (const c of row) assert.ok(c === '.' || model.palette[c], c);
});
