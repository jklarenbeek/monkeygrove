import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
const notes = [];
vi.mock('../src/audio.js', () => ({ audio: { sfx() {}, note(n) { notes.push(n); }, variation() {} } }));
vi.mock('../src/blobshadow.js', () => ({ makeContactShadow: () => new THREE.Group() }));
const { archipelago } = await import('../src/atlas/grove.js');
const { strand } = await import('../src/atlas/strand.js');
const { TEMPLATES, parseLayout } = await import('../src/chamber/index.js');
const { grow, landAt } = await import('../src/chamber/land.js');
const { applyIslandRows, BUILDS } = await import('../src/island.js');
const { openSpots } = await import('../src/playthings.js');
const { starSwing, swingSpot, SWINGS } = await import('../src/swing.js');
const { Player } = await import('../src/player.js');
const { updateTweens, cancelAllTweens } = await import('../src/anim.js');
const { settings } = await import('../src/state.js');

const island = (built = []) => {
  const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], built)), false)));
  return { size: { w, d }, cells, markers, landmarks: new Map(), group: new THREE.Group(), cellAt: (x, z) => cells[z]?.[x], canWalk: (a, b) => Math.abs(a.h - b.h) <= 1 && b.walk !== false,
    worldPos: (x, z) => new THREE.Vector3(x - w / 2 + .5, (cells[z]?.[x]?.h || 0) * .4, z - d / 2 + .5) };
};
const stage = () => {
  const place = island(), swing = starSwing(place), player = new Player(new THREE.Group()), game = { mode: 'hub', place, player, pet: { celebrate: vi.fn() }, particles: { emit: vi.fn() } };
  place.playerAt = () => player;
  place.board = (it, how) => how(game, it);
  player.setPlace(place, swing.spot.x, swing.spot.z);
  notes.length = 0;
  const run = (ms, look = () => {}) => { for (let t = 0; t < ms; t += 20) { updateTweens(20); swing.update(.02); look(); } };
  return { place, swing, player, game, run };
};
afterEach(() => { cancelAllTweens(); settings().reduceMotion = false; });

test('it stands on the open lawn of Star Sea after every building, clear of the toys of all seasons', () => {
  for (let n = 0; n <= BUILDS.length; n++) {
    const place = island(BUILDS.slice(0, n).map(b => b.id)), spot = swingSpot(place);
    assert.ok(spot, 'after ' + n + ' buildings');
    assert.equal(landAt(spot.x, spot.z).id, 'stars');
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) assert.equal(place.cellAt(spot.x + a, spot.z + b).h, place.cellAt(spot.x, spot.z).h);
    for (const salt of [0, 1, 2, 3]) for (const t of openSpots(place, { salt, each: salt % 2 ? 3 : 1, islands: { stars: 1 } })) assert.ok(Math.hypot(t.x - spot.x, t.z - spot.z) >= 1.9);
    assert.ok(place.cellAt(spot.x, spot.z).walk);
  }
  assert.equal(starSwing({ ...island(), cellAt: () => null }), null);
  const place = island(), spot = swingSpot(place);
  place.landmarks.set(spot.x + ',' + spot.z, {});
  assert.ok(Math.hypot(swingSpot(place).x - spot.x, swingSpot(place).z - spot.z) >= 2.4, 'away from a landmark');
});

test('stopping there swings higher and higher, and puts the explorer back exactly where it was', () => {
  const { swing, player, game, run } = stage(), home = player.mesh.position.clone();
  let far = 0, back = 0, most = 0;
  swing.step(swing.spot.x, swing.spot.z);
  assert.ok(player.hopping && swing.guest);
  run(12500, () => {
    far = Math.max(far, swing.angle); back = Math.min(back, swing.angle);
    if (swing.guest && swing.angle) most = Math.max(most, Math.abs(player.mesh.position.x - home.x - Math.sin(swing.angle) * 1.6));
  });
  assert.ok(far > .9 && back < -.9, far + ' ' + back);
  assert.ok(most < .01, 'the explorer stays on the plank');
  assert.equal(notes.length, SWINGS.length);
  assert.ok(notes[4] > notes[0]);
  assert.ok(game.pet.celebrate.mock.calls.length);
  assert.equal(swing.guest, null);
  assert.equal(player.hopping, false);
  assert.ok(player.mesh.position.distanceTo(home) < 1e-9);
  assert.deepEqual([player.mesh.rotation.x, player.mesh.rotation.z, player.mesh.scale.y], [0, 0, 1]);
  run(6000);
  assert.equal(swing.angle, 0, 'and the seat hangs still');
});

test('a push makes it last, a step jumps off, and whoever leaves at once leaves no crooked rope', () => {
  const { swing, player, run } = stage(), { x, z } = swing.spot;
  const world = { screenPos: p => ({ x: (p.x - p.z) * 30, y: (p.x + p.z) * 15 - p.y * 30 }) }, { x: a, y: b } = world.screenPos(player.place.worldPos(x, z));
  assert.equal(swing.touch({ player, world }, a + 200, b), false);
  assert.equal(swing.touch({ player, world }, a, b - 20), true);
  run(3000); // the whole tune takes 9.3 seconds
  assert.equal(swing.touch({ player, world }, a, b - 20), true);
  run(7200);
  assert.ok(swing.guest, 'still swinging after the push');
  player.tryStep(0, 1);
  run(2500);
  assert.deepEqual([player.x, player.z, swing.guest], [x, z + 1, null]);
  assert.equal(swing.touch({ player, world }, a, b - 20), false, 'from beside it a tap is a walk');
  player.setPlace(player.place, x, z);
  swing.step(x, z);
  run(900, () => { if (Math.abs(swing.angle) > .1) player.trick?.(); });
  assert.equal(swing.guest, null);
  run(6000);
  assert.equal(swing.angle, 0);
});

test('with calm motion nobody swings and the seat hangs still', () => {
  const { swing, player, run } = stage();
  settings().reduceMotion = true;
  swing.step(swing.spot.x, swing.spot.z);
  assert.equal(player.hopping, false);
  let most = 0;
  run(2000, () => { most = Math.max(most, Math.abs(swing.angle)); });
  assert.equal(most, 0);
});
