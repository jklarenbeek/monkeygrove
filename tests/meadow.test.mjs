import { test } from 'vitest';
import assert from 'node:assert/strict';
import { archipelago } from '../src/atlas/grove.js';
import { strand } from '../src/atlas/strand.js';
import { TEMPLATES, parseLayout } from '../src/chamber/index.js';
import { placeOf } from '../src/atlas/dial.js';
import { RIM, grow, landAt, surround } from '../src/chamber/land.js';
import { planMeadow } from '../src/chamber/meadow.js';
import { applyIslandRows } from '../src/island.js';
import { groundAttributes } from '../src/ground.js';
import * as THREE from 'three';

const island = () => {
  const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], [])), false)));
  return { size: { w, d }, cells, markers };
};

test('the meadow is the same on every visit and changes no cell', () => {
  const place = island(), before = JSON.stringify(place.cells);
  const field = planMeadow(place, 1);
  assert.ok(field.length > 400, `${field.length} flowers, ferns and stones`);
  assert.deepEqual(planMeadow(place, 1), field);
  assert.equal(JSON.stringify(place.cells), before);
  assert.ok(planMeadow(place, 2).length > field.length, 'High shows more');
  // Snowdrops bloom while the other flowers sleep, so nobody ever sees both.
  const asleep = ['flowerPink', 'flowerBlue', 'flowerYellow', 'mushroom'];
  for (const hidden of [['snowdrop'], asleep]) {
    assert.ok(planMeadow(place, 2).filter(o => !hidden.includes(o.key)).length < 5000, 'and stays light enough to draw');
  }
});

test('doors, friends, signs and the landing place stay clear', () => {
  const place = island(), [spawn] = place.markers.P;
  for (const { x, z } of planMeadow(place, 2)) {
    const { id } = landAt(x, z);
    if (id !== 'home') assert.ok(Math.hypot(x - placeOf(id).x, z - placeOf(id).z) >= 3, `${x},${z} is at the middle of ${id}`);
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

test('every island has something of its own', () => {
  const place = island(), grows = {};
  for (const { key, x, z } of planMeadow(place, 1)) (grows[landAt(x, z).id] ??= new Set()).add(key);
  for (const id of ['home', 'tide', 'garden', 'stump', 'vines', 'coast', 'moon', 'mill', 'bloom', 'cape', 'stars']) assert.ok(grows[id]?.size, id);
  assert.ok(grows.stars.has('crystal') && grows.coast.has('shell') && !grows.home.has('crystal'));
});

test('around a lesson nothing grows on the floor with the numbers', () => {
  for (const theme of ['tide', 'garden', 'stump', 'vines']) for (const kind of ['fetch', 'array', 'numberline', 'share']) for (const board of TEMPLATES[kind]) {
    let some = 0;
    for (let seed = 1; seed < 6; seed++) {
      const { w, d, cells, markers } = parseLayout(surround(board, theme, seed));
      for (const { x, z } of planMeadow({ size: { w, d }, cells, markers, theme }, 2)) {
        some++;
        assert.ok(cells[z][x].wild, `${theme} ${kind} ${x},${z}`);
        assert.equal(board[z - RIM]?.[x - RIM] ?? '#', '#');
      }
    }
    assert.ok(some, `${theme} ${kind} has flowers`);
  }
});
