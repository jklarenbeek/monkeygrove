import { afterEach, expect, test } from 'vitest';
import * as THREE from 'three';
import { gulls } from '../src/gulls.js';
import { settings } from '../src/state.js';

afterEach(() => { settings().reduceMotion = false; });
const fleet = () => Array.from({ length: 5 }, (_, i) => {
  const mesh = new THREE.Group();
  mesh.position.set(i * 9, 0, 4);
  mesh.rotation.y = i;
  return { mesh, joy: 0 };
});
const run = (flock, rest, seconds) => { for (let t = 0; t < seconds; t += .05) flock.update(.05, null, t, rest); };
const height = ({ at }) => at.y;

test('gulls fly by day, sit on their boat at night and take a round after a tap', () => {
  const boats = fleet(), flock = gulls({ group: new THREE.Group() }, boats), [first] = flock.flock;
  run(flock, false, 4);
  expect(Math.min(...flock.flock.map(height))).toBeGreaterThan(2.1);
  run(flock, true, 4);
  for (const gull of flock.flock) {
    expect(gull.at.distanceTo(gull.seat.clone().applyMatrix4(gull.boat.mesh.matrix))).toBeLessThan(1e-6);
  }
  boats[0].joy = .9;
  run(flock, true, 2);
  expect(height(first)).toBeGreaterThan(2.5);
  boats[0].joy = 0;
  run(flock, true, 9);
  expect(first.up).toBe(0);
});

test('both wings are whole, one on each side', () => {
  const group = new THREE.Group(), flock = gulls({ group }, fleet()), m = new THREE.Matrix4();
  run(flock, false, 4);
  const [bodies, wings] = group.children;
  flock.flock.forEach((gull, i) => {
    bodies.getMatrixAt(i, m);
    const back = m.clone().invert(), tips = [0, 1].map(j => {
      wings.getMatrixAt(i * 2 + j, m);
      expect(m.determinant()).toBeGreaterThan(0);
      return new THREE.Vector3(0, 0, .6).applyMatrix4(m).applyMatrix4(back);
    });
    expect(tips[0].z).toBeLessThan(-.4);
    expect(tips[1].z).toBeGreaterThan(.4);
    expect(tips[0].y).toBeCloseTo(tips[1].y);
  });
});

test('the beak goes first, and calm motion keeps every gull on its seat', () => {
  const group = new THREE.Group(), flock = gulls({ group }, fleet()), m = new THREE.Matrix4();
  run(flock, false, 4);
  flock.flock.forEach((gull, i) => {
    group.children[0].getMatrixAt(i, m);
    const beak = new THREE.Vector3(1, 0, 0).transformDirection(m), from = gull.at.clone();
    flock.update(.02, null, 4, false);
    expect(beak.dot(gull.at.clone().sub(from).setY(0).normalize())).toBeGreaterThan(.9);
  });
  settings().reduceMotion = true;
  const calm = gulls({ group: new THREE.Group() }, fleet());
  run(calm, false, 3);
  expect(calm.flock.every(gull => gull.up === 0)).toBe(true);
});
