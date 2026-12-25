import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
vi.mock('../src/audio.js', () => ({ audio: { sfx() {} } }));
const { archipelago } = await import('../src/atlas/grove.js');
const { strand } = await import('../src/atlas/strand.js');
const { TEMPLATES, parseLayout } = await import('../src/chamber/index.js');
const { grow, landAt } = await import('../src/chamber/land.js');
const { applyIslandRows } = await import('../src/island.js');
const { snowSpots, snowmen } = await import('../src/snowmen.js');

const island = (season = 'winter') => {
  const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], [])), false)));
  return { season, size: { w, d }, cells, markers, group: new THREE.Group(), cellAt: (x, z) => cells[z]?.[x], worldPos: (x, z) => new THREE.Vector3(x, 0, z) };
};

test('one snowman an island, on open lawn, in the same spot every winter', () => {
  const place = island(), spots = snowSpots(place);
  assert.ok(spots.length >= 6, `${spots.length} snowmen`);
  assert.deepEqual(snowSpots(island()), spots);
  assert.equal(new Set(spots.map(s => s.id)).size, spots.length);
  for (const { id, x, z } of spots) {
    assert.equal(landAt(x, z).id, id);
    for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) assert.ok(place.cellAt(x + i, z + k).walk);
  }
});

test('he hops aside, off the tile of the child, and blocks nothing', () => {
  const place = island(), before = JSON.stringify(place.cells), snow = snowmen(place);
  snow.update(.016);
  for (const man of snow.men) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const at = { x: man.x, z: man.z };
    assert.ok(snow.step(at.x, at.z, { x: at.x - dx, z: at.z - dz }));
    assert.ok(man.x !== at.x || man.z !== at.z);
    assert.ok(man.x !== at.x - dx || man.z !== at.z - dz, 'not back to where the child came from');
    assert.ok(place.cellAt(man.x, man.z).walk);
    for (let i = 0; i < 40; i++) snow.update(.016);
    assert.deepEqual(man.group.position.toArray(), [man.x, 0, man.z]);
    assert.ok(Math.abs(man.body.position.y) < 1e-9, 'back on the ground');
  }
  assert.equal(JSON.stringify(place.cells), before);
  assert.equal(snow.step(0, 0, null), false);
});

test('there is no snowman without snow, and he melts in spring', () => {
  const place = island('summer'), snow = snowmen(place);
  snow.update(.016);
  assert.equal(snow.men, null);
  place.season = 'winter';
  snow.update(.016);
  assert.ok(snow.men.every(m => m.group.visible));
  place.season = 'spring';
  snow.update(.016);
  assert.ok(snow.men.every(m => !m.group.visible));
  assert.equal(snow.step(snow.men[0].x, snow.men[0].z, null), false);
});
