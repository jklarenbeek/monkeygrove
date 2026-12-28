import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Flight, ROUTE, flightPath, shotAt } from '../src/flight.js';
import { programsReady as ready } from '../src/programs.js';
import { HubController } from '../src/hub.js';
import { settings } from '../src/state.js';

vi.mock('../src/atlas/map.js', () => ({ district() {} }));

const place = { worldPos: () => new THREE.Vector3(-34.5, 0, -35.5) };

test('the parrot flies one smooth closed round above every roof and tree', () => {
  const path = flightPath(place), a = new THREE.Vector3(), b = new THREE.Vector3();
  assert.equal(path.closed, true);
  let bend = 0;
  for (let i = 0; i < 400; i++) {
    path.getTangentAt(i / 400, a);
    path.getTangentAt((i + 1) % 400 / 400, b);
    bend = Math.max(bend, a.angleTo(b));
    assert.ok(path.getPointAt(i / 400).y > 2.7);
  }
  assert.ok(bend < .17, 'no sharp corner: ' + bend);
  for (const [x, z] of ROUTE) assert.ok(x > -5 && x < 75 && z > 0 && z < 85, 'stays near the islands');
});

test('the child sees through the eyes of the bird most of the time, and the bird from above now and then', () => {
  const out = Array.from({ length: 1000 }, (_, i) => shotAt(i / 1000).out);
  const eyes = out.filter(v => v === 0).length, above = out.filter(v => v > .99).length;
  assert.ok(eyes > 350, 'eyes ' + eyes);
  assert.ok(above > 250, 'above ' + above);
  out.forEach((v, i) => assert.ok(Math.abs(v - out[(i + 1) % 1000]) < .07, 'the camera never jumps at ' + i));
});

test('the camera never jerks, and one late picture is no jump', () => {
  const land = { ...place, group: new THREE.Group(), size: { w: 60, d: 60 }, cellAt: () => null };
  const flight = new Flight({ toneMap: true, fly() {} }, land), { camera } = flight;
  camera.aspect = 16 / 9;
  const eye = new THREE.Vector3(), turn = new THREE.Quaternion(), spin = new THREE.Vector3(), before = new THREE.Vector3();
  const step = dt => {
    flight.update(dt);
    const far = camera.position.distanceTo(eye), q = camera.quaternion.clone().multiply(turn.clone().invert());
    spin.set(q.x, q.y, q.z).multiplyScalar(2 * 60 * 180 / Math.PI * Math.sign(q.w));
    const jerk = spin.distanceTo(before) * 60;
    before.copy(spin); eye.copy(camera.position); turn.copy(camera.quaternion);
    return { far, jerk };
  };
  for (let i = 0; i < 120; i++) step(1000 / 60);
  let worst = 0;
  for (let i = 0; i < flight.length / 4.4 * 60; i++) worst = Math.max(worst, step(1000 / 60).jerk);
  assert.ok(worst < 120, 'degrees a second, each second: ' + worst); // it was 777
  const usual = step(1000 / 60).far;
  assert.ok(step(900).far < usual * 2.2, 'a picture that took a second');
});

function title(map = null) {
  const game = { mode: 'title', flowToken: 1, atlas: null, place: null, canvas: { style: {} }, clearPlace: vi.fn(() => { game.place = null; }) };
  const hub = new HubController(game);
  hub.map = map;
  // The drawn island of the page, below the canvas.
  const dawn = game.dawn = { style: {}, remove: vi.fn() };
  vi.stubGlobal('document', { documentElement: { dataset: {} }, getElementById: id => (id === 'dawn' ? dawn : null) });
  hub.steps = [];
  hub.attractSteps = vi.fn(function* () {
    hub.steps.push('sea'); yield;
    game.place = { wide: !!hub.map }; hub.steps.push('land'); yield;
    hub.steps.push('bird');
  });
  return { game, hub };
}
afterEach(() => { settings().reduceMotion = null; vi.unstubAllGlobals(); });

test('the island rises after the buttons, once', async () => {
  vi.stubGlobal('requestAnimationFrame', f => setTimeout(f, 0));
  const { game, hub } = title();
  const files = hub.openTitle();
  assert.equal(hub.attractSteps.mock.calls.length, 0);
  assert.equal(game.canvas.style.opacity, 0);
  await files; await new Promise(r => setTimeout(r, 20));
  assert.ok(hub.map);
  assert.equal(game.atlas, null, 'a duel from a cold title has no map and pays no fruit seed');
  assert.deepEqual(hub.steps, ['sea', 'land', 'bird']);
  assert.equal(game.canvas.style.opacity, 1);
});

test('a child who taps Play at once never meets an empty screen or a second island', async () => {
  vi.stubGlobal('requestAnimationFrame', f => setTimeout(f, 0));
  const { game, hub } = title({});
  const files = hub.openTitle();
  game.mode = 'hub'; game.flowToken++; game.place = { hub: true };
  await files; await new Promise(r => setTimeout(r, 20));
  assert.deepEqual(hub.steps, []);
  assert.deepEqual(game.place, { hub: true });
  assert.equal(game.canvas.style.opacity, 1);
});

test('between two steps a tap on Play counts, and the rest is never built', async () => {
  vi.stubGlobal('requestAnimationFrame', f => setTimeout(f, 0));
  const { game, hub } = title({});
  const files = hub.openTitle();
  await files;
  while (!hub.steps.length) await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(hub.steps, ['sea']);
  assert.equal(game.canvas.style.opacity, 0, 'half an island is never shown');
  game.mode = 'hub'; game.flowToken++; game.place = { hub: true };
  await new Promise(r => setTimeout(r, 20));
  assert.deepEqual(hub.steps, ['sea']);
  assert.deepEqual(game.place, { hub: true });
  assert.equal(game.canvas.style.opacity, 1);
});

test('a map that comes late takes over from the home island', async () => {
  const later = [];
  vi.stubGlobal('requestAnimationFrame', f => later.push(f));
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const { game, hub } = title(), files = hub.openTitle();
  vi.advanceTimersByTime(1500);
  assert.deepEqual(hub.steps, ['sea']);
  await files;
  later.forEach(f => f());
  vi.runAllTimers();
  vi.useRealTimers();
  assert.equal(hub.steps.filter(s => s === 'bird').length, 1, 'the small one is left unbuilt');
  assert.equal(game.place.wide, true);
  assert.equal(game.canvas.style.opacity, 1);
  assert.equal(game.dawn.style.opacity, 0);
  assert.ok(game.dawn.remove.mock.calls.length, 'the drawing makes room for the real sea');
});

test('waiting for the graphics chip survives an island that is taken away', async () => {
  const programs = new Map(['sea', 'land'].map(name => [name, { currentProgram: { isReady: () => false } }]));
  const renderer = { compile: () => new Set(programs.keys()), properties: { get: name => programs.get(name) || {} } };
  let done = false;
  const wait = ready({ renderer }).then(() => { done = true; });
  await new Promise(r => setTimeout(r, 30));
  assert.equal(done, false);
  programs.get('sea').currentProgram.isReady = () => true;
  programs.delete('land'); // Play: its material is gone
  await wait;
  assert.equal(done, true);
});

test('less motion keeps the still picture', () => {
  settings().reduceMotion = true;
  const { game, hub } = title({});
  hub.openTitle();
  assert.deepEqual(hub.steps, ['sea', 'land', 'bird']);
  assert.equal(game.canvas.style.opacity, undefined);
  assert.equal(game.dawn.remove.mock.calls.length, 1);
});
