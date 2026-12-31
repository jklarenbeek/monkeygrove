// A tap on a tree shakes it, and afterwards the wood stands as it stood.
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { audio } from '../src/audio.js';
import { glimmer, pluck, poke, rustle, send } from '../src/rustle.js';
import { InputController } from '../src/input.js';
import { settings } from '../src/state.js';
import { cancelAllTweens, updateTweens } from '../src/anim.js';

// Two trees of three layers: one at 0, one at 4. The camera looks to the north.
function wood(at = [0, 4]) {
  const geometry = new THREE.BoxGeometry(1, 3, 1).translate(0, 1.5, 0), n = geometry.attributes.position.count;
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(.5), 3));
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), at.length), group = new THREE.Group();
  at.forEach((x, i) => mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, 0)));
  group.add(mesh);
  const world = { screenPos: p => ({ x: 200 + p.x * 30, y: 300 - p.y * 30 }), camera: new THREE.PerspectiveCamera() };
  return { world, mesh, place: { group, woods: { trees: [{ mesh, layers: 3 }] } } };
}
const run = ms => { for (let t = 0; t < ms; t += 50) updateTweens(50); };
beforeEach(() => { settings().reduceMotion = false; });
afterEach(cancelAllTweens);

test('only the tree under the finger shakes, and it ends where it began', () => {
  const game = wood(), before = [...game.mesh.instanceMatrix.array];
  assert.equal(rustle(game, 200, 245), true);
  run(100);
  const during = [...game.mesh.instanceMatrix.array];
  assert.notDeepEqual(during.slice(0, 16), before.slice(0, 16));
  assert.deepEqual(during.slice(16), before.slice(16));
  assert.equal(rustle(game, 200, 245), false, 'one shake at a time');
  run(3000);
  assert.deepEqual([...game.mesh.instanceMatrix.array], before);
  assert.equal(game.place.group.children.length, 1, 'leaves and bird are gone');
  assert.equal(rustle(game, 200, 245), true, 'and again');
});

test('beside a tree, or on a place without a wood, nothing happens', () => {
  const game = wood();
  assert.equal(rustle(game, 260, 245), false);
  assert.equal(rustle({ ...game, place: { group: game.place.group } }, 200, 245), false);
  assert.equal(game.place.group.children.length, 1);
});

test('calm motion: a few leaves, no shaking and no bird', () => {
  settings().reduceMotion = true;
  const game = wood(), before = [...game.mesh.instanceMatrix.array];
  assert.equal(rustle(game, 200, 245), true);
  run(200);
  assert.deepEqual([...game.mesh.instanceMatrix.array], before);
  assert.deepEqual(game.place.group.children.slice(1).map(x => x.count), [5]);
});

test('on Low a finger on the sea draws one ring, and none on land', () => {
  const group = new THREE.Group(), at = { x: 9, z: 9 };
  const place = { group, size: { w: 6, d: 6 }, charm: { update() {} }, cellAt: (x, z) => x < 6 && z < 6 ? {} : null };
  const touch = () => InputController.prototype._touchSea.call({ game: { place, world: { groundPoint: () => at } } }, 10, 10);
  touch();
  assert.equal(group.children.length, 1);
  run(1100);
  assert.equal(group.children.length, 0);
  at.x = at.z = 0;
  touch();
  assert.equal(group.children.length, 0);
});

test('flowers give petals under the finger, a butterfly by day, and one handful at a time', () => {
  const game = wood(), { group } = game.place, spots = [{ x: 0, z: 0, dx: .2, dz: 0, turn: 3 }, { x: 4, z: 0, dx: 0, dz: 0, turn: .01 }];
  let open = true;
  Object.assign(game.place, { worldPos: (x, z) => new THREE.Vector3(x, 0, z), meadow: { blooms: () => (open ? [{ mesh: game.mesh, spots }] : []) } });
  const before = group.children.length;
  assert.equal(pluck(game, 60, 60), false, 'no flower there');
  assert.equal(pluck(game, 206, 296), true);
  assert.equal(group.children.length, before + 2, 'petals and a butterfly');
  assert.equal(pluck(game, 320, 296), false, 'one handful at a time');
  run(3000);
  assert.equal(group.children.length, before);
  game.place.season = 'winter';
  assert.equal(pluck(game, 206, 296), true);
  assert.equal(group.children.length, before + 1, 'butterflies sleep in winter');
  run(3000);
  open = false;
  assert.equal(pluck(game, 206, 296), false, 'nothing blooms');
});

test('fireflies rise from a lamp that burns, never from one that is out', () => {
  const game = wood(), { group } = game.place, before = group.children.length;
  Object.assign(game.place, { lampSpots: [new THREE.Vector3(2, 1, 0)], lamp: 0 });
  assert.equal(glimmer(game, 262, 268), false, 'by day');
  game.place.lamp = 1;
  assert.equal(glimmer(game, 330, 268), false, 'too far');
  assert.equal(glimmer(game, 262, 268), true);
  assert.equal(group.children.length, before + 1);
  assert.equal(glimmer(game, 262, 268), false, 'one swarm at a time');
  run(3000);
  assert.equal(group.children.length, before);
});

test('the star stones from low to high send up a rocket, another order does not', () => {
  const { world, place } = wood(), sent = [], play = (...steps) => { for (const i of steps) { poke({ world, place }, 200 + i * 30, 300); run(400); } };
  place.charm = { sky: { launch: (...at) => sent.push(at) } };
  place.toys = [0, 1, 2].map(i => ({ spot: new THREE.Vector3(i, 0, 0), wide: .3, sound: 72 + i, colours: [0xffffff], step: i + 1, last: i === 2 }));
  play(0, 2, 1, 2, 0, 1);
  assert.equal(sent.length, 0);
  play(2);
  assert.equal(sent.length, 1);
  play(0, 0, 1, 2);
  assert.equal(sent.length, 2, 'starting again is fine');
});

test('a star stone plays its note under the finger, and another one can follow at once', () => {
  const { world, place } = wood(), heard = [], { note } = audio;
  audio.note = midi => heard.push(midi);
  try {
    place.toys = [0, 3].map((x, i) => ({ spot: new THREE.Vector3(x, 0, 0), wide: .5, sound: 72 + i, colours: [0xffffff] }));
    const game = { world, place }, before = place.group.children.length;
    assert.equal(poke(game, 245, 300), false, 'between them');
    assert.equal(poke(game, 200, 300), true);
    assert.equal(poke(game, 290, 300), true);
    assert.deepEqual(heard, [72, 73]);
    run(3000);
    assert.equal(place.group.children.length, before);
    assert.equal(poke(game, 200, 300), true);
    assert.deepEqual(heard, [72, 73, 72]);
  } finally { audio.note = note; }
});

test('a tree that bears something lets it fall on its own tile, where it jumps and is gone', () => {
  const heard = [], note = audio.note;
  audio.note = n => { heard.push(n); };
  try {
    for (const [kind, season, falls] of [['fruit', 'summer', true], ['fruit', 'winter', false], ['oak', 'autumn', true], ['oak', 'spring', false], ['pine', 'winter', true], ['blossom', 'spring', false]]) {
      const game = wood();
      game.place.season = season;
      game.place.woods.trees[0].kind = kind;
      heard.length = 0;
      assert.equal(rustle(game, 200, 245), true);
      const thing = game.place.group.children.find(o => o.type === 'Group' && o.children[0].geometry.parameters.width !== .13);
      assert.equal(!!thing, falls, kind + ' in ' + season);
      let high = 0, low = 9, out = 0;
      for (let t = 0; falls && t < 2500; t += 20) {
        updateTweens(20);
        const { x, y, z } = thing.position; // the camera looks to -z, and it is drawn three tiles nearer
        high = Math.max(high, y); low = Math.min(low, y); out = Math.max(out, x, z - 3);
      }
      if (falls) { assert.ok(high > 1 && Math.abs(low) < 1e-6 && out < .5, [high, low, out].join()); assert.equal(heard.length, 2); }
      run(3000);
      assert.equal(game.place.group.children.length, 1, 'nothing stays behind');
    }
    settings().reduceMotion = true;
    const game = wood();
    game.place.woods.trees[0].kind = 'pine';
    rustle(game, 200, 245);
    assert.ok(!game.place.group.children.some(o => o.type === 'Group'), 'calm motion');
  } finally { audio.note = note; }
});

test('the crate at the harbour market sends up lanterns, a few at a time, and none with calm motion', async () => {
  const { MOST, sendUp } = await import('../src/skylantern.js');
  const { world, place } = wood(), heard = [], { note } = audio;
  audio.note = midi => heard.push(midi);
  try {
    place.toys = [{ spot: new THREE.Vector3(0, 0, 0), wide: .5, sound: 'pop', colours: [0xff8f5c, 0x7fd8e8], sends: sendUp }];
    const before = place.group.children.length, tap = () => { assert.equal(poke({ world, place }, 200, 300), true); run(750); };
    tap();
    const [lantern] = place.skyLanterns, low = lantern.position.y;
    run(4000);
    assert.ok(lantern.position.y > low + 1 && Math.abs(lantern.position.x) < 1.1);
    for (let i = 0; i < MOST + 3; i++) tap();
    assert.ok(place.skyLanterns.size <= MOST);
    assert.ok(heard.length >= MOST && new Set(heard).size > 3);
    run(10000);
    assert.equal(place.skyLanterns.size, 0);
    assert.equal(place.group.children.length, before, 'nothing stays behind');
    place.toys.push({ spot: new THREE.Vector3(.8, 0, 0), wide: .5, sound: 'hop', colours: [0xffffff] });
    assert.equal(send({ world, place }, 220, 300), false, 'the bench beside it is nearer');
    assert.equal(send({ world, place }, 203, 300), true);
    assert.equal(place.skyLanterns.size, 1);
    run(10000);
    settings().reduceMotion = true;
    tap();
    assert.equal(place.skyLanterns.size, 0);
  } finally { audio.note = note; }
});
