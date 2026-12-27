import { beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';

const heard = [];
vi.mock('../src/audio.js', () => ({ audio: { sfx: name => heard.push(name) } }));
const { fireworks, shapes, sparks, newYear, numberDots, RISE } = await import('../src/fireworks.js');

let place, sky;
beforeEach(() => { heard.length = 0; place = { group: new THREE.Group() }; sky = fireworks(place); });
const play = (seconds, on = false) => { let most = 0; for (let i = 0; i < seconds * 20; i++) { sky.update(.05, { x: 0, y: 0, z: 0 }, on); most = Math.max(most, sky.flying); } return most; };

test('every shape is whole and stays small enough for a phone', () => {
  for (const name of shapes) {
    const geo = sparks(name), dir = geo.attributes.dir.array;
    assert(dir.every(Number.isFinite), name);
    assert(geo.instanceCount > 150 && geo.instanceCount < 480, `${name} ${geo.instanceCount}`);
    assert(dir.every(v => Math.abs(v) < 1.6), name);
  }
});

test('every age fits in the sky and is larger than a year', () => {
  const tall = n => Math.max(...sparks('number', n).attributes.dir.array);
  for (let age = 1; age < 19; age++) assert(sparks('number', age).attributes.dir.array.every(v => Math.abs(v) < 1.6), String(age));
  assert(tall(8) > .55);
});

test('the sky is empty until the night comes, and empty again afterwards', () => {
  assert.equal(play(10), 0);
  assert.equal(place.group.children.length, 0);
  assert(play(30, true) > 0);
  assert(place.group.children.length <= 5);
  assert.deepEqual(heard, [], 'the island celebrates quietly');
  play(6);
  assert.equal(sky.flying, 0);
});

test('a rocket of the child itself is heard when it opens, and there is a limit', () => {
  assert.equal(sky.launch(2, 3, { heard: true }), true);
  play(RISE - .2);
  assert.deepEqual(heard, []);
  play(.5);
  assert.deepEqual(heard, ['sparkle']);
  for (let i = 0; i < 4; i++) assert.equal(sky.launch(i, 0), true);
  assert.equal(sky.launch(9, 0), false);
  play(5);
  assert.equal(sky.launch(9, 0), true);
});

test('a slow device never has more than three rockets in the air', () => {
  const small = fireworks(place, 3);
  let most = 0;
  for (let i = 0; i < 40; i++) {
    small.launch(i, 0);
    small.update(.05, null, false);
    most = Math.max(most, small.flying);
  }
  assert.equal(most, 3);
});

test('a rocket writes the number of the new year, also on the last evening of the old one', () => {
  assert.equal(newYear(new Date(2026, 11, 31, 20)), 2027);
  assert.equal(newYear(new Date(2027, 0, 1, 20)), 2027);
  assert.notDeepEqual(numberDots(2027), numberDots(2028));
  const dots = numberDots(2027);
  const xs = dots.map(d => d[0]);
  assert.equal(Math.min(...xs), -Math.max(...xs), 'the number hangs in the middle');
  assert.equal(new Set(dots.map(String)).size, dots.length, 'no spark lies on another');
});

test('only a number has smoke behind it, and it is drawn first', async () => {
  const { sparks } = await import('../src/fireworks.js');
  const kinds = name => { const info = sparks(name, 2027).getAttribute('info'); return Array.from({ length: info.count }, (_, i) => info.getY(i)); };
  assert.equal(kinds('number').indexOf(3), 0);
  assert(!kinds('number').includes(2));
  assert(!kinds('heart').includes(3) && kinds('heart').includes(2));
});
