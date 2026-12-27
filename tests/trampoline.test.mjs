import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
const notes = [];
vi.mock('../src/audio.js', () => ({ audio: { sfx() {}, note(n) { notes.push(n); }, variation() {} } }));
vi.mock('../src/blobshadow.js', () => ({ makeContactShadow: () => new THREE.Group() }));
const { archipelago } = await import('../src/atlas/grove.js');
const { strand } = await import('../src/atlas/strand.js');
const { TEMPLATES, parseLayout } = await import('../src/chamber/index.js');
const { grow } = await import('../src/chamber/land.js');
const { applyIslandRows } = await import('../src/island.js');
const { openSpots } = await import('../src/playthings.js');
const { trampoline, springSpot, bounce, HEIGHTS } = await import('../src/trampoline.js');
const { Player } = await import('../src/player.js');
const { updateTweens, cancelAllTweens } = await import('../src/anim.js');
const { settings } = await import('../src/state.js');

const island = () => {
  const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], [])), false)));
  return { size: { w, d }, cells, markers, landmarks: new Map(), group: new THREE.Group(), cellAt: (x, z) => cells[z]?.[x], canWalk: () => true,
    worldPos: (x, z) => new THREE.Vector3(x - w / 2 + .5, (cells[z]?.[x]?.h || 0) * .4, z - d / 2 + .5) };
};
const stage = () => {
  const place = island(), mat = trampoline(place), player = new Player(new THREE.Group()), game = { mode: 'hub', place, player, pet: { celebrate: vi.fn() } };
  place.playerAt = () => player;
  place.board = (it, how) => how(game, it);
  player.setPlace(place, mat.spot.x, mat.spot.z);
  notes.length = 0;
  const run = (ms, look = () => {}) => { for (let t = 0; t < ms; t += 20) { updateTweens(20); mat.update(.02); look(); } };
  return { place, mat, player, game, run };
};
afterEach(() => { cancelAllTweens(); settings().reduceMotion = false; });

test('it lies on open lawn of the first island, away from the toys of every season', () => {
  const place = island(), spot = springSpot(place), P = place.markers.P[0];
  assert.ok(spot && place.cellAt(spot.x, spot.z).walk);
  assert.ok(Math.hypot(spot.x - P.x, spot.z - P.z) < 15);
  for (const t of openSpots(place, { salt: 1, each: 3, islands: { home: 1 } })) assert.ok(Math.hypot(t.x - spot.x, t.z - spot.z) >= 2.2);
  const other = springSpot(place, (x, z) => x === spot.x && z === spot.z);
  assert.ok(other.x !== spot.x || other.z !== spot.z);
  assert.equal(trampoline(place, () => true), null);
});

test('stopping on it bounces higher and higher, and puts the explorer back exactly where it was', () => {
  const { mat, player, game, run } = stage(), home = player.mesh.position.clone(), low = mat.meshes[1].position.y;
  let top = 0, dip = 0;
  mat.step(mat.spot.x, mat.spot.z);
  assert.equal(player.hopping, true);
  assert.ok(mat.guest);
  run(9000, () => { top = Math.max(top, player.mesh.position.y - home.y); dip = Math.min(dip, mat.meshes[1].position.y - low); });
  assert.ok(top >= Math.max(...HEIGHTS), String(top));
  assert.ok(dip < -.02);
  assert.equal(notes.length, HEIGHTS.length);
  assert.ok(notes[3] > notes[0]);
  assert.ok(player.mesh.position.distanceTo(home) < 1e-9);
  assert.deepEqual([player.mesh.rotation.x, player.mesh.rotation.z, player.mesh.scale.y], [0, 0, 1]);
  assert.equal(player.hopping, false);
  assert.equal(mat.guest, null);
  assert.ok(Math.abs(mat.meshes[1].position.y - low) < 1e-9, 'the mat is still again');
  assert.ok(game.pet.celebrate.mock.calls.length);
});

test('a step ends it at the next landing, and a tap asks for more', () => {
  const { mat, player, run } = stage(), { x, z } = mat.spot;
  mat.step(x, z);
  run(200);
  player.tryStep(1, 0);
  run(1200);
  assert.equal(player.x, x + 1);
  assert.equal(mat.guest, null);
  const world = { screenPos: p => ({ x: (p.x - p.z) * 30, y: (p.x + p.z) * 15 - p.y * 30 }) }, { x: a, y: b } = world.screenPos(player.place.worldPos(x, z));
  const touch = (dx = 0, dy = 0) => mat.touch({ player, world }, a + dx, b + dy);
  assert.equal(touch(), false, 'from beside it a tap is a walk');
  player.setPlace(player.place, x, z);
  notes.length = 0;
  assert.equal(touch(90, 0), false);
  assert.equal(touch(20, 6), true);
  run(300);
  assert.equal(touch(), true);
  run(14000);
  assert.equal(notes.length, HEIGHTS.length + 2);
  assert.equal(player.hopping, false);
});

test('nobody is held on the way through, with calm motion, or when something else begins', () => {
  const { place, mat, player, game, run } = stage(), { x, z } = mat.spot;
  player.queue.push({ dx: 1, dz: 0 });
  mat.step(x, z);
  assert.equal(player.hopping, false);
  player.queue.length = 0;
  mat.step(x, z);
  run(500);
  player.setPlace(place, x + 2, z);
  assert.equal(player.hopping, false);
  assert.equal(player.mesh.rotation.x, 0);
  run(3000);
  assert.deepEqual([player.x, player.mesh.position.y], [x + 2, place.worldPos(x + 2, z).y]);
  player.setPlace(place, x, z);
  settings().reduceMotion = true;
  assert.equal(bounce(game, mat), false);
});
