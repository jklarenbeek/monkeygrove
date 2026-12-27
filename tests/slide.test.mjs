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
const { applyIslandRows, BUILDS } = await import('../src/island.js');
const { hillSlide, slideSpot, whoosh } = await import('../src/slide.js');
const { mooring } = await import('../src/balloon.js');
const { STEP_H } = await import('../src/config.js');
const { Player, PetFollower } = await import('../src/player.js');
const { updateTweens, cancelAllTweens } = await import('../src/anim.js');
const { settings } = await import('../src/state.js');

const island = (built = []) => {
  const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], built)), false)));
  return { size: { w, d }, cells, markers, landmarks: new Map(), group: new THREE.Group(), cellAt: (x, z) => cells[z]?.[x], canWalk: (a, b) => Math.abs(a.h - b.h) <= 1,
    worldPos: (x, z) => new THREE.Vector3(x - w / 2 + .5, (cells[z]?.[x]?.h || 0) * STEP_H, z - d / 2 + .5) };
};
const stage = () => {
  const place = island(), slide = hillSlide(place), player = new Player(new THREE.Group()), pet = new PetFollower(new THREE.Group()), game = { mode: 'hub', place, player, pet };
  const { x, z } = slide.spot;
  place.board = (it, how) => how(game, it);
  player.setPlace(place, x, z);
  pet.setPlace(place, x - 1, z);
  player.onArrive = vi.fn();
  notes.length = 0;
  const run = (ms, look = () => {}) => { for (let t = 0; t < ms; t += 20) { updateTweens(20); player.update(20); pet.update(20); look(); } };
  return { place, slide, player, pet, game, run, x, z };
};
afterEach(() => { cancelAllTweens(); settings().reduceMotion = false; });

test('it lies on the same hill whatever is built, clear of the ground, and its end can be walked to', () => {
  const place = island(), spot = slideSpot(place), { line, end } = hillSlide(place);
  assert.deepEqual(slideSpot(island(BUILDS.map(b => b.id))), spot);
  assert.equal(place.cellAt(spot.x, spot.z).h, 3);
  for (let i = 0; i <= 60; i++) {
    const p = line.getPoint(i / 60), { h } = place.cellAt(spot.x, spot.z + Math.floor(p.z + .5));
    assert.ok(p.y > h * STEP_H, `above the grass at ${p.z}: ${p.y} and ${h * STEP_H}`);
    assert.ok(p.y < h * STEP_H + .75, `close to it at ${p.z}`);
  }
  assert.ok(place.cellAt(end.x, end.z).walk);
  // Whoever lands is not hidden by the balloon: on the screen well to the side of it.
  const air = mooring(place);
  assert.ok(Math.abs((end.x - end.z) - (air.x - air.z)) >= 3);
});

test('the explorer and the pet slide down, one after the other, and stand on the lawn below', () => {
  const { place, slide, player, pet, run, x, z } = stage(), { end } = slide, high = player.mesh.position.y;
  let top = 0, before = Infinity, up = 0;
  slide.step(x, z);
  assert.equal(player.hopping, true);
  run(600);
  run(2600, () => { const { y } = player.mesh.position; if (player.hopping && y > before + .05) up++; before = y; top = Math.max(top, player.mesh.position.z); });
  assert.deepEqual([player.x, player.z, pet.x, pet.z], [end.x, end.z, end.x - 1, end.z]);
  assert.ok(player.mesh.position.distanceTo(place.worldPos(end.x, end.z)) < 1e-9);
  assert.ok(player.mesh.position.y < high);
  assert.ok(up < 12, 'down all the way, with one small jump at the end: ' + up);
  assert.deepEqual([player.hopping, pet.hopping, player.mesh.rotation.x, slide.guest], [false, false, 0, null]);
  assert.deepEqual(notes, [...notes].sort((a, b) => b - a), 'the tune goes down as well');
  assert.ok(notes.length >= 6);
  assert.equal(player.onArrive.mock.calls.length, 1);
});

test('halfway up is fine too, passing by is only passing by, and a step waits for the landing', () => {
  const { slide, player, run, place, x, z } = stage(), { end } = slide;
  player.setPlace(place, x, z + 2);
  slide.step(x, z + 2);
  assert.equal(player.hopping, true);
  run(500);
  player.tryStep(0, 1);
  run(2600);
  assert.deepEqual([player.x, player.z], [end.x, end.z + 1]);
  player.setPlace(place, x, z);
  slide.step(x, z);
  run(500);
  player.pathTo(end.x + 2, end.z + 3);
  run(5000);
  assert.deepEqual([player.x, player.z], [end.x + 2, end.z + 3], 'a tap on the way down leads on from the end');
  player.setPlace(place, x, z + 4);
  slide.step(x, z + 4);
  assert.equal(player.hopping, false, 'the low end is lawn');
  player.setPlace(place, x, z + 1);
  player.queue.push({ dx: 0, dz: -1 });
  slide.step(x, z + 1);
  assert.equal(player.hopping, false);
});

test('something else that begins ends the ride, and calm motion never starts one', () => {
  const { slide, player, pet, place, game, run, x, z } = stage();
  slide.step(x, z);
  run(700);
  player.setPlace(place, x - 2, z + 4);
  run(3000);
  assert.deepEqual([player.x, player.z, player.hopping, pet.hopping], [x - 2, z + 4, false, false]);
  assert.ok(player.mesh.position.distanceTo(place.worldPos(x - 2, z + 4)) < 1e-9);
  player.setPlace(place, x, z);
  settings().reduceMotion = true;
  assert.equal(whoosh(game, slide), false);
});
