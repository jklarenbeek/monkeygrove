import { test } from 'vitest';
import assert from 'node:assert/strict';
import { Color } from 'three';
import { DRY, DUG } from '../src/verbs/ArrayVerb.js';
import { ROWS, plant } from '../src/verbs/flowerbed.js';
import { makeProp } from '../src/entities.js';
import { PROPS } from '../src/models.js';

const shine = (hex) => { const c = new Color(hex); return .2126 * c.r + .7152 * c.g + .0722 * c.b; };
const apart = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);

test('the bed stands out from the dry soil and the grass, and its squares can be counted', () => {
  for (const dug of DUG.flat()) {
    for (const dry of DRY.flat()) assert.ok(apart(shine(dug), shine(dry)) > 1.8, `${dug.toString(16)} on ${dry.toString(16)}`);
    for (const grass of ['#6ab56a', '#86c986']) assert.ok(apart(shine(dug), shine(grass)) > 1.8);
  }
  for (const [even, odd] of [...DUG, ...DRY]) assert.ok(apart(shine(even), shine(odd)) > 1.2);
});

test('every row of a bed has its own colour, and rows side by side differ in brightness as well', () => {
  const light = ROWS.map(shine);
  assert.equal(new Set(ROWS).size, ROWS.length);
  light.forEach((a, i) => {
    const b = light[(i + 1) % light.length];
    assert.ok(apart(a, b) > 1.5, `${ROWS[i]} beside ${ROWS[(i + 1) % ROWS.length]}: ${apart(a, b).toFixed(2)}`);
  });
});

test('a full bed costs a slow device about as much as the sprouts before it', () => {
  const faces = (mesh) => mesh.geometry.index.count / 3;
  const before = faces(makeProp(PROPS.sprout, .3, 'prop:sprout')), now = faces(plant(0));
  assert.ok(now <= before * 1.5, `${before} triangles became ${now}`);
  assert.strictEqual(plant(0).geometry, plant(ROWS.length).geometry, 'one shape for a colour');
  assert.notStrictEqual(plant(0).geometry, plant(1).geometry);
  assert.equal(plant(0).castShadow, false);
});
