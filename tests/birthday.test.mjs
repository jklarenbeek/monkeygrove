import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';

const heard = [], music = [];
vi.mock('../src/audio.js', () => ({ audio: { note: (n, after) => heard.push([n, after]), overlay: name => music.push(name), sfx() {} } }));
vi.mock('../src/glow.js', () => ({ makeGlowSprite: () => new THREE.Sprite() }));
const { archipelago } = await import('../src/atlas/grove.js');
const { strand } = await import('../src/atlas/strand.js');
const { TEMPLATES, parseLayout } = await import('../src/chamber/index.js');
const { grow } = await import('../src/chamber/land.js');
const { applyIslandRows, BUILDS } = await import('../src/island.js');
const { birthdayAge, birthdayCake, SONG } = await import('../src/birthday.js');

class Island {
  constructor(built = []) {
    const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], built)), false)));
    Object.assign(this, { season: 'summer', size: { w, d }, cells, markers, group: new THREE.Group() });
  }
  cellAt(x, z) { return this.cells[z]?.[x]; }
  worldPos(x, z) { return new THREE.Vector3(x, 0, z); }
}
let now = 0;
beforeEach(() => { now = 1000; heard.length = music.length = 0; vi.spyOn(performance, 'now').mockImplementation(() => now); });
afterEach(() => vi.restoreAllMocks());
const run = (cake, seconds, step = .05) => { for (let t = 0; t < seconds - 1e-6; t += step) { now += step * 1000; cake.update(Math.min(.05, step), t); } };

test('the cake is there on the birthday only, with the new age', () => {
  const on = (born, y, m, d) => birthdayAge(born, new Date(y, m - 1, d, 12));
  assert.deepEqual([on('2018-05-03', 2026, 5, 2), on('2018-05-03', 2026, 5, 3), on('2018-05-03', 2026, 5, 4)], [0, 8, 0]);
  assert.equal(on('2018-01-01', 2027, 1, 1), 9);
  assert.deepEqual([on('2020-02-29', 2027, 2, 28), on('2020-02-29', 2027, 3, 1), on('2020-02-29', 2028, 2, 29), on('2020-02-29', 2028, 3, 1)], [0, 7, 8, 0]);
  assert.deepEqual([on('', 2026, 5, 3), on(undefined, 2026, 5, 3), on('2026-05-03', 2026, 5, 3), on('2030-05-03', 2026, 5, 3)], [0, 0, 0, 0]);
});

test('without a date there is no cake', () => {
  const place = new Island();
  assert.equal(birthdayCake(place, 0), null);
  assert.equal(place.group.children.length, 0);
});

test('it floats on the water, whatever has been built, with a candle for every year', () => {
  for (const built of [[], BUILDS.map(b => b.id)]) for (const age of [1, 4, 9, 13]) {
    const place = new Island(built), cake = birthdayCake(place, age);
    const { x, z } = cake.spot;
    for (const i of [Math.floor(x), Math.ceil(x)]) for (const k of [Math.floor(z), Math.ceil(z)]) assert.ok(!place.cellAt(i, k), 'water below it');
    cake.update(.05, 0);
    assert.equal(cake.burning, age);
    assert.equal(cake.group.children.filter(c => c.isInstancedMesh).every(c => c.count === age), true);
  }
});

test('the song plays once, the candles go out in the last line and burn again later', () => {
  const cake = birthdayCake(new Island(), 8), { x, z } = cake.spot;
  cake.step(x + 9, z);
  assert.deepEqual(music, []);
  cake.step(x + 2, z);
  cake.step(x + 1, z);
  assert.equal(cake.sing(), false);
  run(cake, 5);
  assert.equal(cake.burning, 8);
  run(cake, 2.4);
  assert(cake.burning > 0 && cake.burning < 8, String(cake.burning));
  run(cake, 2);
  assert.equal(cake.burning, 0);
  assert.deepEqual(heard.map(h => h[0]), SONG.map(n => n[1]));
  assert.deepEqual(music, ['quiet', undefined]);
  cake.step(x + 2, z); // still near: no second song
  run(cake, 15);
  assert.equal(cake.burning, 8);
  assert.equal(heard.length, SONG.length);
  cake.step(x + 9, z);
  cake.step(x + 2, z);
  assert.equal(music.length, 3);
});

test('a slow device keeps time, and a child who leaves does not take the song along', () => {
  const cake = birthdayCake(new Island(), 8);
  cake.sing();
  run(cake, 9.2, .15);
  assert.equal(heard.length, SONG.length);
  assert(heard.every(([, after]) => after >= 0 && after <= .3));
  assert.equal(cake.burning, 0);
  const other = birthdayCake(new Island(), 8);
  heard.length = 0;
  other.sing();
  run(other, 2);
  now += 30000;
  assert(heard.length < 9, String(heard.length));
  run(other, .1);
  assert(heard.length < 9, 'missed notes stay missed');
});
