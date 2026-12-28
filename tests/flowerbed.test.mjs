import { test } from 'vitest';
import assert from 'node:assert/strict';
import { Color } from 'three';
import { ROWS, plant } from '../src/verbs/flowerbed.js';
import { makeProp } from '../src/entities.js';
import { PROPS } from '../src/models.js';

test('every row of a bed has its own colour, and rows side by side differ in brightness as well', () => {
  const light = ROWS.map((hex) => { const c = new Color(hex); return .2126 * c.r + .7152 * c.g + .0722 * c.b; });
  assert.equal(new Set(ROWS).size, ROWS.length);
  light.forEach((a, i) => {
    const b = light[(i + 1) % light.length];
    const contrast = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    assert.ok(contrast > 1.5, `${ROWS[i]} beside ${ROWS[(i + 1) % ROWS.length]}: ${contrast.toFixed(2)}`);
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
