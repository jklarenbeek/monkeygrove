import { test } from 'vitest';
import assert from 'node:assert/strict';
import { archipelago } from '../src/atlas/grove.js';
import { strand } from '../src/atlas/strand.js';
import { TEMPLATES, parseLayout } from '../src/chamber/index.js';
import { landAt } from '../src/chamber/land.js';
import { planMeadow } from '../src/chamber/meadow.js';
import { applyIslandRows } from '../src/island.js';
import { groundAttributes } from '../src/ground.js';
import * as THREE from 'three';

const island = () => {
  const { w, d, cells, markers } = parseLayout(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], [])), false));
  return { size: { w, d }, cells, markers };
};

test('the meadow is the same on every visit and changes no cell', () => {
  const place = island(), before = JSON.stringify(place.cells);
  const field = planMeadow(place, 1);
  assert.ok(field.length > 150, `${field.length} flowers, ferns and stones`);
  assert.deepEqual(planMeadow(place, 1), field);
  assert.equal(JSON.stringify(place.cells), before);
  assert.ok(planMeadow(place, 2).length > field.length, 'High shows more');
  assert.ok(planMeadow(place, 2).length < 2400, 'and stays light enough to draw');
});

test('doors, friends, signs and the landing place stay clear', () => {
  const place = island(), [spawn] = place.markers.P;
  for (const { x, z } of planMeadow(place, 2)) {
    assert.equal(landAt(x, z).id, 'home');
    assert.ok(Math.abs(x - spawn.x) >= 5 || Math.abs(z - spawn.z) >= 4, `${x},${z} is on the welcome square`);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const c = place.cells[z + dz]?.[x + dx];
      assert.ok(!c || c.wild || '.,12d'.includes(c.ch), `${x},${z} is beside ${c?.ch}`);
    }
  }
});

test('only the terraces of the island turn green, a raised lesson stone stays stone', () => {
  const cell = { h: 1, ch: '1', walk: true }, list = [{ x: 0, z: 0, c: cell }];
  const kind = lawns => {
    const geo = new THREE.BoxGeometry();
    groundAttributes(list, { theme: 'hub', lawns, cellAt: () => null }, geo);
    return geo.attributes.aKind.getX(0);
  };
  assert.deepEqual([kind(true), kind(false)], [0, 2]);
});
