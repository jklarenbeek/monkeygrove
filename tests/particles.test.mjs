// Confetti must be big enough to see, on every screen and with both cameras.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Particles, dotSize } from '../src/entities.js';

test('a dot keeps its size in tiles under the flat camera of a lesson', () => {
  const p = new Particles(new THREE.Group()), renderer = { getSize: v => v.set(390, 844) };
  const flat = new THREE.OrthographicCamera(-3, 3, 6, -6);
  p.points.onBeforeRender(renderer, null, flat);
  assert.ok(Math.abs(p.points.material.size - .14 * 844 / 12) < 1e-9, 'about ten pixels, not a seventh of one');
  flat.zoom = 2;
  assert.equal(dotSize(844, flat), .14 * 844 / 6);
  assert.equal(dotSize(400, new THREE.OrthographicCamera(-20, 20, 20, -20)), 6, 'a whole board on a small phone');
  p.points.onBeforeRender(renderer, null, new THREE.PerspectiveCamera());
  assert.equal(p.points.material.size, .14);
});

test('nothing is drawn when nothing flies', () => {
  const p = new Particles(new THREE.Group());
  assert.equal(p.points.visible, false);
  p.emit(new THREE.Vector3(), 5, { life: 100 });
  assert.equal(p.points.visible, true);
  for (let i = 0; i < 4; i++) p.update(100);
  assert.equal(p.points.visible, false);
});
