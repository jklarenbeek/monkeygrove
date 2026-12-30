import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
vi.mock('../src/audio.js', () => ({ audio: { sfx() {}, note() {}, variation() {} } }));
vi.mock('../src/blobshadow.js', () => ({ makeContactShadow: () => new THREE.Group() }));
const { archipelago } = await import('../src/atlas/grove.js');
const { strand } = await import('../src/atlas/strand.js');
const { TEMPLATES, parseLayout } = await import('../src/chamber/index.js');
const { grow, landAt } = await import('../src/chamber/land.js');
const { applyIslandRows } = await import('../src/island.js');
const { hollowTrunks, trunkSpots } = await import('../src/trunks.js');
const { crabs } = await import('../src/crabs.js');
const { Player, PetFollower } = await import('../src/player.js');
const { updateTweens, cancelAllTweens } = await import('../src/anim.js');
const { settings } = await import('../src/state.js');

const island = () => {
  const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], [])), false)));
  return { size: { w, d }, cells, markers, landmarks: new Map(), group: new THREE.Group(), cellAt: (x, z) => cells[z]?.[x],
    canWalk: (a, b) => !!a && !!b && Math.abs((a.h || 0) - (b.h || 0)) <= 1,
    worldPos: (x, z) => new THREE.Vector3(x - w / 2 + .5, (cells[z]?.[x]?.h || 0) * .4, z - d / 2 + .5) };
};
const stage = () => {
  const place = island(), trunks = hollowTrunks(place), player = new Player(new THREE.Group()), pet = new PetFollower(new THREE.Group());
  const game = { mode: 'hub', place, player, pet }, [a, b] = trunks.both, arrived = [];
  let free = true;
  place.heroes = () => [player, pet];
  place.mayBoard = () => free;
  place.board = (toy, ride) => ride(game, toy);
  player.setPlace(place, a.x, a.z);
  pet.setPlace(place, a.x + 1, a.z);
  player.onArrive = (x, z) => arrived.push(x + ',' + z);
  const run = (ms, look = () => {}) => { for (let t = 0; t < ms; t += 20) { updateTweens(20); trunks.update(.02, place.ride || place.worldPos(player.x, player.z)); look(); } };
  const whole = (x, z) => {
    assert.deepEqual([player.x, player.z], [x, z]);
    assert(player.mesh.position.distanceTo(place.worldPos(x, z)) < 1e-9);
    for (const who of [player, pet]) {
      assert.deepEqual([who.mesh.visible, who.shadow.visible, who.hopping], [true, true, false]);
      assert.equal(who.mesh.scale.x, who.baseScale);
      assert.deepEqual([who.mesh.rotation.x, who.mesh.rotation.z], [0, 0]);
    }
    assert.deepEqual([place.ride, player.mesh.userData.rest, player.trick, player.landing, trunks.guest].map(v => v ?? null), [null, null, null, null, null]);
  };
  return { place, trunks, player, pet, game, a, b, arrived, run, whole, lock: (v) => { free = !v; } };
};
afterEach(() => { cancelAllTweens(); settings().reduceMotion = false; });

test('both trunks stand on level lawn of the first island that the explorer can walk to, far apart', () => {
  const place = island(), before = JSON.stringify(place.cells), two = trunkSpots(place), P = place.markers.P[0], walker = new Player(new THREE.Group());
  assert(Math.hypot(two[0].x - P.x, two[0].z - P.z) <= 15);
  assert(Math.hypot(two[0].x - two[1].x, two[0].z - two[1].z) >= 9);
  walker.setPlace(place, P.x, P.z);
  for (const { x, z } of two) {
    assert.equal(landAt(x, z).id, 'home');
    for (const [a, b] of [[0, 0], [1, 0], [0, 1]]) {
      assert(walker.previewPathTo(x + a, z + b), 'on foot as well');
      assert.equal(place.cellAt(x + a, z + b).h, place.cellAt(x, z).h);
    }
  }
  hollowTrunks(place);
  assert.equal(JSON.stringify(place.cells), before, 'they fill no cell');
  assert.deepEqual(trunkSpots(place), two);
  assert.equal(trunkSpots(place, () => true), null);
  assert.equal(hollowTrunks(place, () => true), null);
});

test('whoever stops on one comes out of the other with the pet, and back again', () => {
  const s = stage();
  let under = 0;
  s.trunks.step(s.a.x, s.a.z);
  assert.equal(s.trunks.guest, s.player);
  s.run(6000, () => { if (!s.player.mesh.visible) under++; });
  assert(under > 20, 'out of sight on the way');
  s.whole(s.b.x, s.b.z + 1);
  assert.deepEqual([s.pet.x, s.pet.z], [s.b.x + 1, s.b.z]);
  assert.deepEqual(s.arrived, [s.b.x + ',' + (s.b.z + 1)]);
  s.trunks.step(s.b.x, s.b.z + 1);
  assert.equal(s.trunks.guest, null, 'only on the trunk itself');
  s.player.setPlace(s.place, s.b.x, s.b.z);
  s.trunks.step(s.b.x, s.b.z);
  s.run(6000);
  s.whole(s.a.x, s.a.z + 1);
});

test('a tap on the way is walked afterwards, from the other trunk', () => {
  const s = stage();
  s.trunks.step(s.a.x, s.a.z);
  s.run(900);
  assert(s.player.pathTo(s.b.x + 1, s.b.z + 1));
  s.run(7000);
  assert.deepEqual([s.player.x, s.player.z], [s.b.x + 1, s.b.z + 1]);
});

test('another place or a story in the middle leaves the explorer and the pet whole', () => {
  for (const ms of [100, 700, 1500, 2600]) {
    const s = stage();
    s.trunks.step(s.a.x, s.a.z);
    s.run(ms);
    s.player.trick();
    s.whole(s.b.x, s.b.z + 1);
    s.run(4000);
    s.whole(s.b.x, s.b.z + 1);
    assert.deepEqual(s.arrived, []);
    cancelAllTweens();
  }
});

test('not before the first task, not for the monkey of the title, and not with calm motion', () => {
  const s = stage();
  s.lock(true);
  s.trunks.step(s.a.x, s.a.z);
  assert.equal(s.trunks.guest, null);
  s.lock(false);
  settings().reduceMotion = true;
  s.trunks.step(s.a.x, s.a.z);
  assert.equal(s.trunks.guest, null);
  s.whole(s.a.x, s.a.z);
  settings().reduceMotion = false;
  delete s.place.mayBoard;
  s.trunks.step(s.a.x, s.a.z);
  assert.equal(s.trunks.guest, null);
});

test('the eyes look out of the nearest trunk and hide from whoever comes close', () => {
  const s = stage(), far = s.b.at.clone().add(new THREE.Vector3(4, 0, 0));
  s.trunks.update(.02, s.b.at);
  assert.equal(s.trunks.eyes.visible, false);
  s.trunks.update(.02, far);
  assert.equal(s.trunks.eyes.visible, true);
  assert(Math.hypot(s.trunks.eyes.position.x - s.b.at.x, s.trunks.eyes.position.z - s.b.at.z) < .01);
  s.trunks.update(.02, null);
  assert.equal(s.trunks.eyes.visible, false);
});

test('a crab is not caught by somebody under its feet', () => {
  const s = stage(), herd = crabs(s.place);
  for (let t = 0; t < 5000; t += 20) herd.update(.02, herd.walks[0].line[2]);
  assert.equal(herd.state, 'run');
  s.place.ride = new THREE.Vector3();
  s.player.mesh.position.copy(herd.crab.position);
  herd.update(.02, herd.walks[0].line[2]);
  assert.equal(herd.state, 'run');
  s.place.ride = null;
  s.player.mesh.position.copy(herd.crab.position);
  herd.update(.02, herd.walks[0].line[2]);
  assert.equal(herd.state, 'caught');
});
