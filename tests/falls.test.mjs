import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
const heard = [], murmur = [];
vi.mock('../src/audio.js', () => ({ audio: { sfx(name) { heard.push(name); }, note(n) { heard.push(n); }, stream(level) { murmur.push(level); } } }));
const { archipelago } = await import('../src/atlas/grove.js');
const { strand } = await import('../src/atlas/strand.js');
const { TEMPLATES, parseLayout } = await import('../src/chamber/index.js');
const { grow } = await import('../src/chamber/land.js');
const { applyIslandRows, BUILDS } = await import('../src/island.js');
const { brookSpots, falls } = await import('../src/falls.js');
const { slideSpot } = await import('../src/slide.js');
const { seaway } = await import('../src/seaway.js');
const { STEP_H } = await import('../src/config.js');
const { settings } = await import('../src/state.js');

const island = (built = []) => {
  const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], built)), false)));
  return { size: { w, d }, cells, markers, season: 'summer', landmarks: new Map(), group: new THREE.Group(), cellAt: (x, z) => cells[z]?.[x], canWalk: (a, b) => Math.abs(a.h - b.h) <= 1,
    worldPos: (x, z) => new THREE.Vector3(x - w / 2 + .5, (cells[z]?.[x]?.h || 0) * STEP_H, z - d / 2 + .5) };
};
const stage = (season = 'summer') => {
  const place = Object.assign(island(), { season }), water = falls(place, () => false);
  for (let i = 0; i < 8; i++) water.update(0);
  // Seen from the south-east, forty pixels to a tile.
  const world = { screenPos: ({ x, y, z }) => ({ x: (x - z) * 28, y: (x + z) * 16 - y * 32 }) };
  heard.length = murmur.length = 0;
  const tap = ({ x, z }, right = 0) => { const p = world.screenPos({ x, y: -.2, z }); return water.touch({ world }, p.x + right, p.y); };
  return { place, tap, water, run: (secs, near, see) => { for (let t = 0; t < secs; t += .02) { water.update(.02, near); see?.(); } } };
};
afterEach(() => { settings().reduceMotion = false; });

test('every brook runs down over the grass and ends in open sea, whatever is built', () => {
  const place = island(), spots = brookSpots(place);
  assert.ok(spots.length >= 5, `${spots.length} brooks`);
  assert.ok(spots.some(s => s.id === 'home'), 'one on the first island');
  assert.equal(new Set(spots.map(s => s.id)).size, spots.length, 'one an island');
  assert.deepEqual(brookSpots(island(BUILDS.map(b => b.id))), spots);
  for (const { path, dx, dz } of spots) {
    assert.equal(dx + dz, 1, 'on a side that the camera sees');
    for (const i of [1, 2, 3]) assert.equal(place.cellAt(path[0].x + dx * i, path[0].z + dz * i) ?? null, null);
    path.forEach(({ x, z, h }, i) => {
      const c = place.cellAt(x, z);
      assert.ok(c.walk && c.h === h && !c.wild?.tree && !c.wild?.crop);
      if (i) assert.ok(h >= path[i - 1].h, 'water never runs uphill');
    });
    assert.ok(path[0].h >= 2);
  }
});

test('it keeps away from what is already there', () => {
  const place = island(), { x, z } = slideSpot(place), first = brookSpots(place)[0].path[0];
  const next = brookSpots(place, (a, b) => Math.hypot(a - x, b - z) < 3 || (a === first.x && b === first.z));
  for (const { path } of next) for (const p of path) assert.ok(Math.hypot(p.x - x, p.z - z) >= 3 && !(p.x === first.x && p.z === first.z));
});

test('the water lies on the ground, in one draw for each brook, with every face towards the outside', () => {
  const { place, water } = stage();
  assert.equal(place.group.children.length, water.all.length);
  for (const { mesh, path, dx, dz } of water.all) {
    const { position, normal, uv } = mesh.geometry.attributes, p = new THREE.Vector3(), n = new THREE.Vector3();
    assert.ok(position.count < 1500);
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i);
      n.fromBufferAttribute(normal, i);
      assert.ok([p.x, p.y, p.z].every(Number.isFinite) && n.y > -.01, 'no face looks down');
      if (uv.getX(i) * 16 < 1) continue; // a stone
      const s = dz ? p.z : p.x, k = Math.floor(-s - .03); // the side of a fall starts just below the edge
      if (k >= 0 && k < path.length) assert.ok(p.y > path[k].h * STEP_H, 'above the grass');
    }
    // The fall itself looks to the sea.
    let seaward = 0;
    for (let i = 0; i < normal.count; i++) if (normal.getX(i) * dx + normal.getZ(i) * dz > .9) seaward++;
    assert.ok(seaward > 5);
  }
});

test('no boat sails through the foam', () => {
  const { place, water } = stage(), way = seaway(place);
  for (const { foot } of water.all) for (const p of way) assert.ok(Math.hypot(p.x - foot.x, p.z - foot.z) > 1.5, `${foot.x} ${foot.z}`);
});

test('a tap at the foot makes a fish jump, and it comes down again', () => {
  const { water, tap, run } = stage(), { foot } = water.all[0];
  assert.equal(tap(foot, 60), false);
  assert.equal(water.fish, null);
  assert.equal(tap(foot), true);
  let top = -1;
  run(.9, null, () => { top = Math.max(top, water.fish.position.y); });
  assert.ok(top > .8);
  run(.4);
  assert.equal(water.fish, null);
  assert.deepEqual(heard, ['splash']);
});

test('one jumps by itself, but only with somebody near', () => {
  const { water, run } = stage(), { foot } = water.all[0];
  run(20, { x: foot.x + 30, z: foot.z });
  assert.equal(water.fish, null);
  assert.equal(murmur.length, 0);
  run(1.3, { x: foot.x + 3, z: foot.z });
  assert.ok(water.fish);
  // The water is heard, louder close by.
  run(1.3, { x: foot.x + 1, z: foot.z });
  assert.ok(murmur.length >= 2 && murmur.at(-1) > murmur[0] && murmur.every(v => v > 0 && v <= 1));
});

test('winter: ice that stands still and rings, without a fish', () => {
  const { water, tap, run } = stage('winter'), { foot, mesh, path } = water.all[0];
  run(12, { x: foot.x, z: foot.z });
  assert.equal(mesh.material.map.offset.y, 0);
  assert.equal(murmur.length, 0);
  assert.equal(tap(foot), true);
  assert.equal(water.fish, null);
  water.step(path[0].x, path[0].z);
  assert.ok(heard.length === 4 && heard.every(Number.isFinite));
});

test('calm motion: the water stands still and nothing jumps', () => {
  settings().reduceMotion = true;
  const { water, tap, run } = stage(), { foot, mesh } = water.all[0];
  run(12, { x: foot.x, z: foot.z });
  assert.equal(tap(foot), true);
  assert.equal(water.fish, null);
  assert.equal(mesh.material.map.offset.y, 0);
});
