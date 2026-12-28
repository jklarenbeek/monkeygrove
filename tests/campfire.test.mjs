import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
const heard = [];
vi.mock('../src/audio.js', () => ({ audio: { sfx(n) { heard.push(n); }, note(n) { heard.push(n); }, variation() {} } }));
vi.mock('../src/blobshadow.js', () => ({ makeContactShadow: () => new THREE.Group() }));
const { campfire, doneness, crust, ROUNDS } = await import('../src/campfire.js');
const { Player } = await import('../src/player.js');
const { updateTweens, cancelAllTweens } = await import('../src/anim.js');
const { settings } = await import('../src/state.js');

const seats = [{ x: 5, z: 4 }, { x: 4, z: 5 }];
const world = { screenPos: v => ({ x: (v.x - v.z) * 100, y: (v.x + v.z) * 50 - v.y * 100 }) };
const stage = (seat = seats[0]) => {
  const things = [], cell = { walk: true, h: 0, ch: ',' };
  const place = { size: { w: 12, d: 12 }, group: new THREE.Group(), markers: {}, landmarks: new Map(), cellAt: () => cell, canWalk: () => true, worldPos: (x, z) => new THREE.Vector3(x, 0, z), mayBoard: () => true, addEntity: e => things.push(e), lamp: 0 };
  const player = new Player(new THREE.Group()), game = { mode: 'hub', place, player, world, pet: { celebrate: vi.fn() }, particles: { emit: vi.fn() } };
  place.playerAt = () => player;
  place.board = (it, how) => how(game, it);
  const fire = campfire(place, 5, 5, seats, () => .5);
  player.setPlace(place, seat.x, seat.z);
  heard.length = 0;
  const still = place.group.children.length, eaten = vi.spyOn(fire, 'serve');
  const run = (ms, look = () => {}) => { for (let t = 0; t < ms; t += 20) { updateTweens(20); things.forEach(e => e.update(20)); look(); } };
  const tap = () => { const p = world.screenPos(fire.at); return fire.touch(game, p.x, p.y - 20); };
  return { place, player, game, fire, run, still, tap, eaten };
};
afterEach(() => { cancelAllTweens(); settings().reduceMotion = false; });

test('without a tap every marshmallow is eaten when it is golden, and nothing is left behind', () => {
  for (const seat of seats) {
    const { place, player, game, fire, run, still, eaten } = stage(seat), home = player.mesh.position.clone(), size = player.mesh.scale.x;
    run(60000);
    assert.equal(eaten.mock.calls.length, ROUNDS);
    assert.equal(game.pet.celebrate.mock.calls.length, ROUNDS, 'all of them golden');
    assert.ok(!heard.includes('boop'));
    assert.deepEqual([place.group.children.length, fire.guest, player.hopping], [still, null, false]);
    assert.ok(player.mesh.position.distanceTo(home) < 1e-9 && Math.abs(player.mesh.scale.x - size) < 1e-9);
    cancelAllTweens();
  }
});

test('a tap eats it at any moment, and only a player who taps can let it burn', () => {
  const { game, run, tap, eaten } = stage();
  run(1500);
  assert.equal(tap(), true);
  run(400);
  assert.equal(game.pet.celebrate.mock.calls.length, 0, 'still soft');
  assert.ok(heard.includes('pop') && !heard.includes('boop'));
  run(12000);
  assert.ok(heard.includes('boop'), 'the second one was left too long');
  assert.ok(eaten.mock.calls.length >= 2);
});

test('it goes from white by way of golden to black', () => {
  assert.deepEqual([0, .3, .5, .7, .8, .99, 1].map(doneness), ['soft', 'soft', 'gold', 'gold', 'brown', 'brown', 'black']);
  const light = k => { const { r, g, b } = crust(k); return r + g + b; };
  for (let k = .02; k <= 1; k += .02) assert.ok(light(k) <= light(k - .02) + 1e-9, String(k));
});

test('a step ends it at any moment', () => {
  for (let ms = 40; ms < 14000; ms += 330) {
    const { place, player, fire, run, still, tap } = stage();
    run(ms / 2);
    tap();
    run(ms / 2);
    player.tryStep(0, -1);
    run(700);
    assert.equal(fire.guest, null, String(ms));
    assert.equal(place.group.children.length, still, String(ms));
    assert.equal(player.z, 3, String(ms));
    cancelAllTweens();
  }
});

test('it begins once for each visit, a tap begins it again, and the title monkey gets nothing', () => {
  const { place, player, fire, run, tap, eaten } = stage();
  run(60000);
  run(20000);
  assert.equal(eaten.mock.calls.length, ROUNDS);
  assert.equal(tap(), true);
  run(500);
  assert.equal(eaten.mock.calls.length, ROUNDS + 1);
  player.tryStep(0, -1);
  run(900);
  assert.equal(tap(), false, 'from further away it is a tap on the ground');
  place.mayBoard = () => false;
  player.tryStep(0, 1);
  run(2000);
  assert.equal(fire.guest, null);
});

test('with calm motion it works too, and the flames stand still', () => {
  settings().reduceMotion = true;
  const { game, fire, run } = stage();
  run(100);
  const before = fire.group.children.map(c => c.scale.y);
  run(60000);
  assert.deepEqual(fire.group.children.map(c => c.scale.y), before);
  assert.equal(game.pet.celebrate.mock.calls.length, ROUNDS);
});

test('the pool of light burns after dark only', () => {
  const { place, fire, run } = stage(), lit = () => fire.group.children.filter(c => c.visible && c.userData.baseOpacity).length;
  run(100);
  assert.equal(lit(), 0);
  place.lamp = 1;
  run(100);
  assert.equal(lit(), 2);
});
