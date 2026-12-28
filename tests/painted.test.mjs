import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';

vi.mock('../src/audio.js', () => ({ audio: { sfx() {} } }));
vi.mock('../src/a11y.js', () => ({ reducedMotion: () => calm }));
let calm = false;

const { groundAttributes, kindsOf, noiseTexture, plainGround } = await import('../src/ground.js');
const { attachCharm } = await import('../src/charm.js');
const { festiveNight, forecast } = await import('../src/seasons.js');
const { createWaterSurface } = await import('../src/water.js');

function island(w, d, extra = {}) {
  const cells = Array.from({ length: d }, () => Array.from({ length: w }, () => ({ h: 0, walk: true, ch: '.' })));
  const place = {
    size: { w, d }, group: new THREE.Group(), water: {}, season: 'summer', theme: 'hub', night: 0, cells,
    cellAt: (x, z) => cells[z]?.[x] || null,
    worldPos: (x, z) => new THREE.Vector3(x - w / 2 + .5, 0, z - d / 2 + .5),
    playerAt: () => ({ x: 1, z: 1 }),
    ...extra,
  };
  return place;
}

test('every tile knows its kind and which side meets the sea', () => {
  const place = island(3, 3);
  place.cells[1][1].h = 1;
  place.cells[0][0].alt = true;
  place.cells[2][2].ch = 'o';
  const list = place.cells.flatMap((row, z) => row.map((c, x) => ({ x, z, c })));
  const geo = new THREE.BoxGeometry();
  groundAttributes(list, place, geo);
  const kind = i => geo.attributes.aKind.getX(i);
  assert.deepEqual([kind(0), kind(1), kind(4), kind(8)], [1, 0, 2, 3], 'sand, turf, stone, soil');
  const edge = geo.attributes.aEdge;
  assert.equal(edge.getY(0), -1, 'the west side of the first tile is shore');
  assert.ok(edge.getX(3) > 0, 'the raised tile shades its neighbour');
});

test('hills on a slow device are earth at the sides, and their tops stay as they are', () => {
  const place = island(2, 1, { lawns: true }), geo = new THREE.BoxGeometry();
  place.cells[0][1].h = 2;
  kindsOf(place.cells[0].map((c, x) => ({ x, z: 0, c })), place, geo);
  assert.deepEqual([...geo.attributes.aKind.array], [0, 0]);
  assert.equal(geo.attributes.aEdge, undefined, 'nothing that a slow device does not use');
  const shader = { vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
  plainGround().onBeforeCompile(shader);
  assert.match(shader.vertexShader, /normal\.y < \.5 && aKind < 2\.5/);
  assert.equal(shader.fragmentShader, THREE.ShaderLib.lambert.fragmentShader, 'no work for each point');
});

test('the noise is the same on every device, so the island never changes between visits', () => {
  const a = noiseTexture();
  assert.equal(a, noiseTexture());
  assert.equal(a.wrapS, THREE.RepeatWrapping);
  const { data } = a.image;
  assert.ok(Math.max(...data) > Math.min(...data) + 40);
});

test('the still sea is painted but does not move', () => {
  const water = createWaterSurface(island(6, 6), { size: { w: 6, d: 6 }, quality: 'still', palette: { water: 0x3388aa, waterDeep: 0x225577 } });
  const u = water.surface.material.uniforms, read = () => JSON.stringify(Object.entries(u).filter(([k, v]) => k !== 'uTime' && typeof v.value === 'number').map(([k, v]) => [k, v.value]));
  const before = read();
  for (let i = 0; i < 60; i++) water.update(50);
  assert.equal(read(), before);
  assert.equal(u.uMotion.value, 0, 'the clock counts for nothing');
  assert.equal(u.uWave.value, 0);
  water.setNight(1);
  assert.notEqual(read(), before, 'night still falls');
  water.setGlint({ r: .8, g: .5, b: .2 }, .16);
  assert.equal(u.uLean.value, .16);
  assert.equal(u.uGlint.value.x, .8);
});

test('charm never touches the game', () => {
  const place = island(6, 6, { landmarks: [] });
  const before = JSON.stringify(place.cells);
  const charm = attachCharm(place);
  assert.equal(charm.touch(0, 0), false, 'land is for the game');
  assert.equal(charm.touch(9, 9), true, 'open water answers');
  for (let i = 0; i < 6; i++) charm.react('player-hop', { x: i, z: 0 });
  for (let i = 0; i < 400; i++) charm.update(50);
  assert.equal(JSON.stringify(place.cells), before);
});

test('the whale waits outside lessons and stays away with reduced motion', () => {
  assert.equal(attachCharm(island(6, 6)).whale, null);
  assert.equal(attachCharm(island(6, 6, { indoors: true, landmarks: [] })).whale, null);
  const near = { x: 0, z: 0 };
  calm = true;
  const quiet = attachCharm(island(6, 6, { landmarks: [] })).whale;
  quiet.come();
  for (let i = 0; i < 50; i++) quiet.update(.05, near);
  assert.equal(quiet.state, 'away');
  calm = false;
  for (let i = 0; i < 50 && quiet.state === 'away'; i++) { quiet.come(); quiet.update(.05, near); }
  assert.equal(quiet.state, 'up');
  for (let i = 0; i < 40; i++) quiet.update(.05, near);
  assert.equal(quiet.greet(quiet.at.x + 9, quiet.at.z), false);
  assert.equal(quiet.greet(quiet.at.x, quiet.at.z), true);
});

test('a touch of the sea sends up a rocket, on the nights of the fireworks only', () => {
  const place = island(6, 6, { landmarks: [], night: 1, festive: false }), charm = attachCharm(place);
  const touch = () => { charm.update(50); charm.touch(9, 9); charm.update(50); return charm.sky.flying; };
  assert.equal(touch(), 0);
  place.festive = true;
  assert.equal(touch(), 1);
  calm = true;
  const still = island(6, 6, { landmarks: [], night: 1, festive: true }), quiet = attachCharm(still);
  quiet.update(50);
  assert.equal(quiet.touch(9, 9), true, 'the water still answers');
  quiet.update(50);
  calm = false;
  assert.equal(quiet.sky.flying, 0);
});

test('fireworks belong to the nights around New Year', () => {
  const at = (y, m, d, h) => festiveNight(new Date(y, m, d, h));
  assert.equal(at(2026, 11, 31, 21), true);
  assert.equal(at(2027, 0, 1, 0), true);
  assert.equal(at(2027, 0, 1, 20), true);
  assert.equal(at(2026, 11, 30, 21), false);
  assert.equal(at(2027, 0, 3, 20), false);
  // No fog or cloud in front of them, whatever the year brings.
  for (let y = 2026; y < 2040; y++) for (const h of [17, 20, 23]) {
    assert.equal(forecast(new Date(y, 11, 31, h), 'winter'), 'clear');
    assert.equal(forecast(new Date(y, 0, 1, h), 'winter'), 'clear');
  }
  assert.notEqual(new Set(Array.from({ length: 14 }, (_, d) => forecast(new Date(2026, 11, 8 + d, 20), 'winter'))).size, 1);
});
