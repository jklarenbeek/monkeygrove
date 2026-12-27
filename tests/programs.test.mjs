import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { keepPrograms } from '../src/programs.js';
import { Place } from '../src/chamber/index.js';

// A stand-in for the part of the renderer that counts who wears which program.
const stage = things => {
  const known = new Map(), programs = [];
  for (const { material, wears } of things) {
    known.set(material, { programs: new Map(wears.map((p, i) => [i, p])) });
    for (const p of wears) if (!programs.includes(p)) programs.push(p);
  }
  return [{ info: { programs }, properties: { get: m => known.get(m) || {} } }, { traverse: look => things.forEach(look) }];
};

test('the first of each kind keeps its drawing program, and only once', () => {
  const paint = { usedTimes: 2 }, sea = { usedTimes: 1 };
  let gone = 0;
  const water = { isShaderMaterial: true, dispose: () => gone++ }, second = { isShaderMaterial: true, dispose: () => gone++ };
  const [renderer, scene] = stage([
    { material: {}, wears: [paint] }, { material: {}, wears: [paint] },
    { material: water, wears: [sea] }, { material: second, wears: [sea] },
  ]);
  keepPrograms(renderer, scene);
  keepPrograms(renderer, scene);
  assert.equal(paint.usedTimes, 3, 'one more than there are things that wear it');
  assert.equal(sea.usedTimes, 1);
  water.dispose();
  assert.equal(gone, 0, 'the first sea is never let go');
  second.dispose();
  assert.equal(gone, 1, 'the next one is, as before');
});

test('a scene with nothing drawn yet, and a chip that has plenty, are left alone', () => {
  const p = { usedTimes: 1 };
  const [renderer] = stage([]);
  keepPrograms(renderer, { traverse: look => [{}, { material: {} }, { material: [{}, null] }].forEach(look) });
  const [full, scene] = stage([{ material: {}, wears: [p] }]);
  full.info.programs = Array(91).fill(p);
  keepPrograms(full, scene);
  assert.equal(p.usedTimes, 1);
});

test('decorations wait outside until the chip can draw them, and are freed with a place that goes', async () => {
  for (const leaves of [false, true]) {
    let made = false;
    const mat = new THREE.MeshBasicMaterial(), boat = new THREE.Mesh(new THREE.BoxGeometry(), mat), old = new THREE.Group();
    mat._owned = true;
    let freed = 0;
    mat.addEventListener('dispose', () => freed++);
    const place = Object.create(Place.prototype), group = new THREE.Group().add(old), scene = new THREE.Scene().add(group);
    const renderer = { compile: things => { assert.deepEqual(things.children, [boat]); return new Set([mat]); },
      properties: { get: () => ({ currentProgram: { isReady: () => made } }) } };
    Object.assign(place, { group, world: { renderer, scene, pickables: [] }, entities: [], _reactors: [], gone: new Set() });
    place._welcome(p => { p.group.add(boat); return { boat }; });
    assert.deepEqual(group.children, [old]);
    assert.equal(place.charm, undefined);
    if (leaves) place.dispose();
    made = true;
    await new Promise(r => setTimeout(r, 40));
    assert.equal(freed, leaves ? 1 : 0);
    assert.deepEqual(group.children, [old, boat]);
    assert.equal(place.charm?.boat, leaves ? undefined : boat);
  }
});
