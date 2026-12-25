import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
vi.mock('../src/audio.js', () => ({ audio: { sfx() {} } }));
const { archipelago } = await import('../src/atlas/grove.js');
const { strand } = await import('../src/atlas/strand.js');
const { TEMPLATES, parseLayout } = await import('../src/chamber/index.js');
const { grow, landAt } = await import('../src/chamber/land.js');
const { applyIslandRows } = await import('../src/island.js');
const { openSpots, playthings } = await import('../src/playthings.js');

const island = season => {
  const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], [])), false)));
  return { season, size: { w, d }, cells, markers, group: new THREE.Group(), cellAt: (x, z) => cells[z]?.[x], worldPos: (x, z) => new THREE.Vector3(x, 0, z) };
};
const run = (toys, seconds) => { for (let t = 0; t < seconds; t += .02) toys.update(.02); };

test('spots lie on open lawn, apart from each other, and never move', () => {
  const place = island('autumn'), spots = openSpots(place, { salt: 1, each: 3 });
  assert.ok(spots.length >= 12, String(spots.length));
  assert.deepEqual(openSpots(island('autumn'), { salt: 1, each: 3 }), spots);
  for (const s of spots) {
    assert.equal(landAt(s.x, s.z).id, s.id);
    assert.ok(place.cellAt(s.x, s.z).walk);
    for (const o of spots) if (o !== s && o.id === s.id) assert.ok(Math.hypot(o.x - s.x, o.z - s.z) >= 3);
  }
});

test('a heap of leaves whirls up once, and the wind sweeps it together again', () => {
  const place = island('autumn'), before = JSON.stringify(place.cells), toys = playthings(place);
  toys.update(.02);
  const heap = toys.heaps.things[0];
  place.playerAt = () => heap;
  assert.equal(toys.step(heap.x, heap.z, null), true);
  assert.equal(heap.full, 0);
  run(toys, 12);
  assert.equal(heap.full, 0, 'not while the explorer stands in it');
  place.playerAt = () => ({ x: 0, z: 0 });
  run(toys, 12);
  assert.equal(heap.full, 1);
  assert.equal(JSON.stringify(place.cells), before);
});

test('the ball rolls away over the lawn, never off it and never back', () => {
  const place = island('summer'), toys = playthings(place);
  toys.update(.02);
  assert.ok(toys.balls.length >= 6);
  for (const b of toys.balls) for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 0], [1, 0]]) {
    const was = { x: b.x, z: b.z };
    if (!toys.step(was.x, was.z, { x: was.x - dx, z: was.z - dz })) continue;
    assert.ok(b.x !== was.x || b.z !== was.z);
    assert.ok(b.x !== was.x - dx || b.z !== was.z - dz);
    const c = place.cellAt(b.x, b.z);
    assert.ok(c.walk && c.h === place.cellAt(was.x, was.z).h);
    run(toys, 2);
    assert.deepEqual(b.holder.position.toArray(), [b.x, 0, b.z]);
    assert.ok(Math.abs(b.mesh.position.y - .3) < 1e-6, 'at rest on the ground');
  }
});

test('puddles come with spring and with rain, and never with frost', () => {
  const place = island('spring'), toys = playthings(place);
  toys.update(.02);
  const puddle = toys.pools.things[0];
  assert.equal(toys.step(puddle.x, puddle.z, null), true);
  for (const [season, weather, there] of [['summer', 'clear', false], ['summer', 'rain', true], ['autumn', 'storm', true], ['winter', 'rain', false]]) {
    Object.assign(place, { season, routine: { weather } });
    toys.update(.02);
    assert.equal(toys.pools.mesh.visible, there, season + ' ' + weather);
  }
  assert.equal(toys.step(puddle.x, puddle.z, null), false);
});

test('each season shows only its own toy', () => {
  const place = island('summer'), toys = playthings(place);
  for (const season of ['summer', 'autumn', 'spring', 'winter']) { place.season = season; toys.update(.02); }
  assert.equal(toys.heaps.mesh.visible, false);
  assert.ok(toys.balls.every(b => !b.holder.visible));
  assert.equal(toys.pools.mesh.visible, false);
});
