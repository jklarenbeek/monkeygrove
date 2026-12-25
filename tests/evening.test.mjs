import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { palette } from '../src/climate.js';
import { findGlass } from '../src/charm.js';
import { buildVoxelMesh } from '../src/voxel.js';
import { PROPS } from '../src/models/props.js';

const at = (phase, weather = 'clear') => palette({ season: 'winter', phase, weather, blend: .5 });

test('the lamps burn every night, whatever the weather', () => {
  for (const weather of ['clear', 'rain', 'snow', 'wind', 'fog', 'storm']) {
    assert.equal(at('night', weather).lamp, 1, weather);
    assert.ok(at('night', weather).night > .6, weather);
  }
  assert.ok(at('night', 'snow').stars < .5, 'clouds still hide the stars');
});

test('a clear day needs no lamps, a grey day does', () => {
  assert.equal(at('day').lamp, 0);
  assert.equal(at('day').night, 0);
  assert.ok(at('day', 'storm').lamp > 0);
  assert.ok(at('dusk').lamp > at('dawn').lamp);
});

test('only glass lights up, just in front of the wall', () => {
  const root = new THREE.Group();
  const house = buildVoxelMesh(PROPS.bakeryBuilding, { cacheKey: 'prop:bakeryBuilding' });
  root.add(house, buildVoxelMesh(PROPS.basket, { cacheKey: 'prop:basket' }));
  const { position, doorways } = findGlass(root);
  // Four panes in the shop front and four above. The outer panes of the shop front also show at the side.
  assert.equal(position.length, 10 * 2 * 3 * 3);
  assert.equal(doorways.length, 1);
  const front = new THREE.Box3().setFromObject(house).max.z;
  assert.ok(Math.max(...position.filter((_, i) => i % 3 === 2)) - front < .01);
  assert.ok(doorways[0].z > front - 1);
});

test('a low sun and the moon lay a path of light on the sea, a high sun and clouds do not', () => {
  const bright = p => p.glint.r + p.glint.g + p.glint.b;
  for (const phase of ['dawn', 'dusk', 'night']) assert.ok(bright(at(phase)) > .5, phase);
  assert.equal(bright(at('day')), 0);
  assert.ok(bright(at('dusk', 'storm')) < bright(at('dusk')) * .25);
  assert.ok(at('dusk').glint.r > at('dusk').glint.b * 1.5, 'golden in the evening');
  assert.ok(at('night').glint.b > at('night').glint.r, 'silver at night');
});

test('the sun stands low in the morning and the evening, and clouds hide it', () => {
  assert.equal(at('day').low, 0);
  assert.equal(at('night').low, 0);
  for (const phase of ['dawn', 'dusk']) {
    assert.equal(at(phase).low, 1, phase);
    assert.ok(at(phase, 'snow').low < 1, phase);
  }
});
