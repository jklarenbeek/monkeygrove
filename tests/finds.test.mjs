import { beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';

const heard = [];
let calm = false;
vi.mock('../src/audio.js', () => ({ audio: { sfx: n => heard.push(n), note: n => heard.push(n) } }));
vi.mock('../src/a11y.js', () => ({ reducedMotion: () => calm }));
const { archipelago } = await import('../src/atlas/grove.js');
const { strand } = await import('../src/atlas/strand.js');
const { TEMPLATES, parseLayout } = await import('../src/chamber/index.js');
const { grow } = await import('../src/chamber/land.js');
const { applyIslandRows } = await import('../src/island.js');
const { openSpots, playthings } = await import('../src/playthings.js');
const { finds } = await import('../src/finds.js');

const island = season => {
  const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], [])), false)));
  return { season, size: { w, d }, cells, markers, group: new THREE.Group(), cellAt: (x, z) => cells[z]?.[x], worldPos: (x, z) => new THREE.Vector3(x, 0, z) };
};
const run = (it, seconds) => { for (let t = 0; t < seconds; t += .02) it.update(.02); };
beforeEach(() => { heard.length = 0; calm = false; });

test('every season keeps its promise, once somebody comes to look', () => {
  for (const season of ['spring', 'summer', 'winter']) {
    const place = island(season), before = JSON.stringify(place.cells), found = finds(place);
    run(found, .1);
    const it = found.made[season];
    assert(it, season);
    if (it.wide) assert(!place.cellAt(Math.floor(it.x), Math.floor(it.z)), 'the duck swims');
    else assert(place.cellAt(it.x, it.z).walk);
    heard.length = 0;
    assert.equal(found.step(it.x + 5, it.z, []), false);
    assert.equal(found.step(it.x, it.z, []), true, season);
    assert(heard.length >= 3);
    run(found, 3);
    assert(it.two.every(m => Math.abs(m.position.y) < 1e-6), season + ' stands on the ground again');
    assert.equal(JSON.stringify(place.cells), before);
  }
});

test('the duck answers a finger as well', () => {
  const found = finds(island('summer'));
  found.update(.02);
  const { x, z } = found.made.summer.group.position;
  assert.equal(found.touch(x + 3, z), false);
  assert.equal(found.touch(x + .4, z), true);
  assert(heard.length >= 3);
  assert.equal(found.touch(x, z), false, 'one squeak at a time');
});

test('the second mitten was there all along', () => {
  const place = island('winter'), found = finds(place);
  found.update(.02);
  const { two, x, z } = found.made.winter;
  assert.deepEqual(two.map(m => m.visible), [true, false]);
  found.step(x, z);
  run(found, 2);
  assert.deepEqual(two.map(m => m.visible), [true, true]);
});

test('the coin jumps out of one heap of leaves, only while the leaves lie there', () => {
  const place = island('autumn'), found = finds(place), toys = playthings(place);
  toys.update(.02);
  found.update(.02);
  const { things } = toys.heaps, own = things.filter(h => found.step(h.x, h.z, things));
  assert.equal(own.length, 1);
  run(found, .4);
  assert(found.made.autumn.group.visible);
  run(found, 2);
  assert(!found.made.autumn.group.visible);
  own[0].full = 0;
  assert.equal(found.step(own[0].x, own[0].z, things), false);
});

test('nothing lies on top of a toy, and only the season of today shows', () => {
  const place = island('spring'), found = finds(place);
  found.update(.02);
  place.season = 'winter';
  found.update(.02);
  assert(!found.made.spring.group.visible && found.made.winter.group.visible);
  const { x, z } = found.made.winter;
  for (const s of [...openSpots(place), ...openSpots(place, { salt: 3, each: 3 })]) assert(Math.hypot(s.x - x, s.z - z) >= 2);
});

test('calm motion shows the surprise without the jumping', () => {
  calm = true;
  const place = island('winter'), found = finds(place);
  found.update(.02);
  const { two, x, z } = found.made.winter;
  assert.equal(found.step(x, z), true);
  found.update(.3);
  assert(two[1].visible && two.every(m => Math.abs(m.position.y) < 1e-6));
});
