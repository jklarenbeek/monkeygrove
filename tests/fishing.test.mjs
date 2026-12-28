import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
const heard = [];
vi.mock('../src/audio.js', () => ({ audio: { sfx(n) { heard.push(n); }, note() {}, variation() {} } }));
vi.mock('../src/blobshadow.js', () => ({ makeContactShadow: () => new THREE.Group() }));
const { archipelago } = await import('../src/atlas/grove.js');
const { strand } = await import('../src/atlas/strand.js');
const { TEMPLATES, parseLayout } = await import('../src/chamber/index.js');
const { grow } = await import('../src/chamber/land.js');
const { applyIslandRows, BUILDS } = await import('../src/island.js');
const { fishing, shoreSpot, CASTS } = await import('../src/fishing.js');
const { Player } = await import('../src/player.js');
const { updateTweens, cancelAllTweens } = await import('../src/anim.js');
const { settings } = await import('../src/state.js');

const island = (built = []) => {
  const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], built)), false)));
  return { size: { w, d }, cells, markers, landmarks: new Map(), group: new THREE.Group(), cellAt: (x, z) => cells[z]?.[x], canWalk: (a, b) => Math.abs(a.h - b.h) <= 1 && b.walk !== false,
    worldPos: (x, z) => new THREE.Vector3(x - w / 2 + .5, (cells[z]?.[x]?.h || 0) * .4, z - d / 2 + .5) };
};
const stage = (random = () => .5) => {
  const place = island(BUILDS.map(b => b.id)), line = fishing(place, null, [], random), player = new Player(new THREE.Group()), game = { mode: 'hub', place, player, pet: { celebrate: vi.fn() } };
  place.playerAt = () => player;
  place.board = (it, how) => how(game, it);
  player.setPlace(place, line.spot.x, line.spot.z);
  heard.length = 0;
  const still = place.group.children.length;
  const run = (ms, look = () => {}) => { for (let t = 0; t < ms; t += 20) { updateTweens(20); line.update(); look(); } };
  return { place, line, player, game, run, still };
};
afterEach(() => { cancelAllTweens(); settings().reduceMotion = false; });

test('the rod stands by open water in full view, after every building, where one can walk to', () => {
  const spots = [];
  for (let n = 0; n <= BUILDS.length; n++) {
    const built = BUILDS.slice(0, n).map(b => b.id);
    const place = island(built), spot = shoreSpot(place);
    spots.push(spot && [spot.x, spot.z].join());
    if (!spot) continue;
    const { x, z, dx, dz } = spot, P = place.markers.P[0];
    assert.ok(place.cellAt(x, z).walk);
    for (let far = 1; far < 4; far++) assert.ok(!place.cellAt(x + dx * far, z + dz * far));
    const seen = new Set([P.x + ',' + P.z]), queue = [[P.x, P.z]];
    for (const [a, b] of queue) for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = place.cellAt(a + i, b + k), key = (a + i) + ',' + (b + k);
      if (c?.walk && !seen.has(key) && Math.abs(c.h - place.cellAt(a, b).h) <= 1) { seen.add(key); queue.push([a + i, b + k]); }
    }
    assert.ok(seen.has(x + ',' + z));
  }
  assert.ok(spots.every(Boolean), spots.join(' '));
  assert.equal(shoreSpot(island(), () => true), null);
});

test('without a single tap something comes up at every cast, and the sea takes it back', () => {
  const { place, line, player, game, run, still } = stage(), home = player.mesh.position.clone();
  line.step(line.spot.x, line.spot.z);
  assert.ok(line.guest && player.hopping);
  let most = 0;
  run(60000, () => { most = Math.max(most, place.group.children.length - still); });
  assert.equal(game.pet.celebrate.mock.calls.length, CASTS);
  assert.ok(most >= 1);
  assert.equal(place.group.children.length, still, 'nothing is left behind');
  assert.equal(line.guest, null);
  assert.equal(player.hopping, false);
  assert.ok(player.mesh.position.distanceTo(home) < 1e-9);
  assert.ok(line.float.position.distanceTo(line.rest) < 1e-9);
});

test('a tap on the float brings it up sooner', () => {
  const world = { screenPos: v => ({ x: (v.x - v.z) * 100, y: (v.x + v.z) * 50 - v.y * 100 }) }, times = [];
  for (const taps of [false, true]) {
    const { line, player, game, run } = stage();
    game.world = world;
    line.step(line.spot.x, line.spot.z);
    let ms = 0;
    while (!game.pet.celebrate.mock.calls.length && ms < 20000) {
      run(100);
      ms += 100;
      const p = world.screenPos(line.float.position);
      if (taps) assert.equal(line.touch({ world, player }, p.x, p.y), true);
    }
    times.push(ms);
    cancelAllTweens();
  }
  assert.ok(times[1] < times[0] - 1500, times.join());
});

test('a tap at any moment never starts a second game', () => {
  for (let ms = 20; ms < 7000; ms += 20) {
    const { place, line, game, run, still } = stage();
    vi.spyOn(line, 'show');
    line.step(line.spot.x, line.spot.z);
    run(ms);
    if (line.guest) line.pull = true;
    run(32000);
    assert.equal(line.show.mock.calls.length, CASTS, 'tapped after ' + ms);
    assert.equal(game.pet.celebrate.mock.calls.length, CASTS);
    assert.equal(place.group.children.length, still, 'nothing is left behind');
    cancelAllTweens();
  }
});

test('a step ends it at any moment, and what was caught still leaps back', () => {
  for (let ms = 100; ms < 7000; ms += 450) {
    const { place, line, player, run, still } = stage();
    line.step(line.spot.x, line.spot.z);
    run(ms);
    const back = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => place.cellAt(line.spot.x + a, line.spot.z + b)?.walk);
    player.tryStep(...back);
    run(60);
    assert.equal(line.guest, null, String(ms));
    run(3000);
    assert.equal(place.group.children.length, still, String(ms));
  }
});

test('with calm motion it works too, and nothing flies through the air', () => {
  settings().reduceMotion = true;
  const { line, game, run } = stage();
  let high = 0;
  line.step(line.spot.x, line.spot.z);
  run(30000, () => { high = Math.max(high, line.float.position.y); });
  assert.equal(game.pet.celebrate.mock.calls.length, CASTS);
  assert.ok(high <= Math.max(line.rest.y, line.water.y) + 1e-9);
});
