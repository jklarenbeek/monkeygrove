import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
vi.mock('../src/audio.js', () => ({ audio: { sfx() {}, note() {} } }));
vi.mock('../src/blobshadow.js', () => ({ makeContactShadow: () => new THREE.Group() }));
const { archipelago } = await import('../src/atlas/grove.js');
const { strand } = await import('../src/atlas/strand.js');
const { TEMPLATES, parseLayout } = await import('../src/chamber/index.js');
const { grow } = await import('../src/chamber/land.js');
const { applyIslandRows } = await import('../src/island.js');
const { balloon, mooring, HIGH } = await import('../src/balloon.js');

const island = () => {
  const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], [])), false)));
  const follow = {}, world = { span: 12, followObj: follow, _applyProjection() {} };
  return { size: { w, d }, cells, markers, world, landmarks: new Map(), group: new THREE.Group(), cellAt: (x, z) => cells[z]?.[x],
    worldPos: (x, z) => new THREE.Vector3(x - w / 2 + .5, (cells[z]?.[x]?.h || 0) * .4, z - d / 2 + .5), mayBoard: () => true };
};

test('the balloon stands on a free lawn of the first island, away from what has a button of its own', () => {
  const place = island(), spot = mooring(place), P = place.markers.P[0];
  assert.ok(spot);
  assert.ok(Math.hypot(spot.x - P.x, spot.z - P.z) <= 14);
  place.landmarks.set(`${spot.x + 1},${spot.z}`, {});
  const other = mooring(place);
  assert.ok(Math.hypot(other.x - spot.x - 1, other.z - spot.z) > 3);
  assert.equal(mooring(place, () => true), null);
  assert.equal(balloon(place, () => true), null);
});

test('it rises with a guest, comes down where asked, and floats home alone', () => {
  const place = island(), air = balloon(place), { ship, spot } = air, home = place.worldPos(spot.x, spot.z);
  let boarded = 0, time = 0;
  place.board = (boat) => { boarded++; boat.rider = () => {}; boat.pace = 3.4; return true; };
  const run = (s, near = home) => { for (let t = 0; t < s; t += .04) air.update(.04, near, time += .04, 0); };
  run(.1);
  assert.equal(air.host, true);
  assert.equal(air.tap(spot.x + 1, spot.z), false, 'beside it is only grass');
  assert.equal(air.tap(spot.x, spot.z), true);
  assert.equal(boarded, 1);
  run(9);
  assert.equal(air.state, 'tour');
  assert.ok(ship.mesh.position.y - home.y > HIGH - .5);
  assert.ok(place.world.span > 15, 'a wider view');
  assert.equal(air.tap(spot.x, spot.z), false);
  // All the way round it stays above the islands or close to them.
  let far = 0;
  for (let i = 0; i < 90; i++) { run(1); far = Math.max(far, Math.hypot(ship.mesh.position.x, ship.mesh.position.z)); }
  assert.ok(far > 12 && far < 40, String(far));
  const to = place.worldPos(spot.x + 6, spot.z + 9);
  let down = 0;
  ship.land(to, () => { down++; ship.rider = null; ship.pace = 1; ship.leave(false); });
  run(40);
  assert.equal(down, 1);
  run(30);
  assert.equal(air.state, 'back', 'somebody stands on its lawn');
  assert.ok(ship.mesh.position.y - home.y > 1.5);
  run(6, { x: home.x + 3, z: home.z });
  assert.equal(air.state, 'home');
  assert.ok(ship.mesh.position.distanceTo(home) < .5);
  assert.equal(place.world.span, 12);
});

test('too far away it is asked for, and boards as soon as somebody stands beside it', () => {
  const place = island(), air = balloon(place), { spot } = air, home = place.worldPos(spot.x, spot.z);
  let boarded = 0;
  place.board = () => { boarded++; return true; };
  air.update(.04, { x: home.x + 9, z: home.z }, 0, 0);
  assert.equal(air.tap(spot.x, spot.z), false, 'the explorer walks there');
  air.update(.04, { x: home.x + 9, z: home.z }, .04, 0);
  assert.equal(boarded, 0);
  air.update(.04, { x: home.x + 2, z: home.z }, .08, 0);
  assert.equal(boarded, 1);
});

test('whoever changes their mind is not taken along later', () => {
  const place = island(), air = balloon(place), { spot } = air, home = place.worldPos(spot.x, spot.z);
  let boarded = 0;
  place.board = () => { boarded++; return true; };
  air.tap(spot.x, spot.z);
  for (let t = 0; t < 12; t += .05) air.update(.05, { x: home.x + 9, z: home.z }, t, 0);
  air.update(.05, home, 12, 0);
  assert.equal(boarded, 0);
});

test('behind the title it drifts slowly round, always clear of the parrot and its camera', async () => {
  const { Flight } = await import('../src/flight.js');
  for (const [aspect, toneMap] of [[1.8, true], [.5, true], [1.8, false], [.5, false]]) {
    const place = island(), air = balloon(place), film = new Flight({ fly() {}, toneMap }, place), at = air.ship.mesh.position, was = new THREE.Vector3();
    film.camera.aspect = aspect;
    for (let i = 0, time = 0; i < 1800; i++) {
      film.update(40);
      air.update(.04, null, time += .04, 0);
      if (i > 1) assert.ok(was.distanceTo(at) < .16, `calm at ${i}: ${was.distanceTo(at)}`);
      was.copy(at);
      for (const { x, y, z } of [film.bird.position, film.camera.position]) { // from the basket to the top of the cloth
        assert.ok(Math.hypot(x - at.x, Math.max(0, at.y - y, y - at.y - 5.1), z - at.z) > 3.6, `room at ${i}, ${aspect}`);
      }
    }
    assert.equal(air.state, 'film');
  }
});
