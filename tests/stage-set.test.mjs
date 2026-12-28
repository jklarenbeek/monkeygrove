import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';

vi.mock('../src/audio.js', () => ({ audio: { sfx() {} } }));
const { buildSet } = await import('../src/stage/set.js');
const { buildBars } = await import('../src/stage/bars.js');
const { updateTweens } = await import('../src/anim.js');
const { ECHO_PADS } = await import('../src/stage/data.js');

function lawn() {
  const cells = Array.from({ length: 10 }, (_, z) => Array.from({ length: 13 }, (_, x) =>
    (x && z && x < 12 && z < 9 ? { walk: true, h: x > 2 && x < 10 && z > 1 && z < 5 ? 1 : 0 } : null)));
  const cellAt = (x, z) => cells[z]?.[x] || null;
  return { group: new THREE.Group(), cells, cellAt, worldPos: (x, z) => new THREE.Vector3(x - 6, (cellAt(x, z)?.h || 0) * .5, z - 4.5) };
}

test('the theatre takes two draws and leaves the way to Kiki and the gong open', () => {
  const place = lawn(), set = buildSet(place);
  assert.equal(place.group.children.filter(o => o.isMesh).length, 2);
  assert.equal(set.friends.length, 4);
  // The gong, Kiki and the lanterns stand here as well (scene.js).
  for (const [x, z] of [[6, 3], [4, 3], [3, 2], [9, 2], [3, 4], [9, 4]]) place.cellAt(x, z).walk = false;
  const queue = [[6, 8]], seen = new Set(['6,8']);
  for (const [x, z] of queue) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const k = (x + a) + ',' + (z + b), c = place.cellAt(x + a, z + b);
    if (c?.walk && !seen.has(k)) { seen.add(k); queue.push([x + a, z + b]); }
  }
  assert.ok(seen.has('6,4') && seen.has('5,3') && seen.has('5,4'), 'in front of the gong and beside Kiki');
});

test('the friends on the logs hop with a note, one after the other, and sit down again', () => {
  const set = buildSet(lawn()), seats = set.friends.map(f => f.position.y);
  set.hop(1);
  const up = set.friends.map((f, i) => f.position.y - seats[i]);
  assert.ok(up.every(v => v > 0) && up[0] > up[3]);
  set.hop(0);
  assert.deepEqual(set.friends.map(f => f.position.y), seats);
});

test('a friend on a log that is touched jumps alone, and sits down again', () => {
  const place = lawn(), set = buildSet(place), seats = set.friends.map(f => f.position.y);
  assert.equal(place.animals[1].cheer(), true);
  let high = 0;
  for (let i = 0; i < 40; i++) {
    updateTweens(20);
    set.hop(0);
    high = Math.max(high, set.friends[1].position.y - seats[1]);
    assert.equal(set.friends[0].position.y, seats[0]);
  }
  assert.ok(high > .3);
  assert.ok(Math.abs(set.friends[1].position.y - seats[1]) < 1e-9);
});

test('Kiki has a bar for every key, and only the bar that sounds lights up', () => {
  const place = lawn(), bars = buildBars(place, place.worldPos(4, 3));
  const all = [];
  place.group.traverse(o => { if (o.isMesh) all.push(o); });
  const glows = () => all.filter(o => o.material.emissive.getHex()).length;
  for (const { id } of ECHO_PADS) {
    bars.strike(id);
    bars.update(.05);
    assert.equal(glows(), 1, 'bar ' + id);
    bars.update(1);
    assert.equal(glows(), 0, 'dark again');
  }
  assert.ok(all.every(o => o.material._owned), 'cleaned up with the place');
});
