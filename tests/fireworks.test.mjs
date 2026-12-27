import { beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';

const heard = [];
vi.mock('../src/audio.js', () => ({ audio: { sfx: name => heard.push(name) } }));
const { fireworks, shapes, sparks, yearDots, RISE } = await import('../src/fireworks.js');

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
  const picture = date => JSON.stringify(yearDots(date));
  assert.equal(picture(new Date(2026, 11, 31, 20)), picture(new Date(2027, 0, 1, 20)));
  assert.notEqual(picture(new Date(2027, 0, 1)), picture(new Date(2028, 0, 1)));
  const dots = yearDots(new Date(2027, 0, 1));
  const xs = dots.map(d => d[0]);
  assert.equal(Math.min(...xs), -Math.max(...xs), 'the number hangs in the middle');
  assert.equal(new Set(dots.map(String)).size, dots.length, 'no spark lies on another');
});
