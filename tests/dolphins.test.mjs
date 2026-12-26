import { expect, test, vi } from 'vitest';
import * as THREE from 'three';
import { dolphins } from '../src/dolphins.js';

vi.mock('../src/audio.js', () => ({ audio: { sfx() {} } }));

test('dolphins leap beside a ride, on the side of the open sea, and never without one', () => {
  const place = { group: new THREE.Group() }, rings = [], pod = dolphins(place, { add: (...at) => rings.push(at) }, -.2);
  const ride = new THREE.Vector3(30, 0, -20);
  const go = (seconds, guest) => {
    let high = -9, near = 99;
    for (let t = 0; t < seconds; t += .05) {
      if (guest) guest.z += .09;
      pod.update(.05, guest);
      if (!pod.leaping) continue;
      for (const { position: p, visible } of pod.group.children) if (visible && guest) {
        high = Math.max(high, p.y);
        near = Math.min(near, Math.hypot(p.x, p.z) - Math.hypot(guest.x, guest.z));
      }
    }
    return { high, near };
  };
  go(20, null);
  expect(pod.group.children.length).toBe(0);
  const { high, near } = go(9, ride);
  expect(pod.group.children.length).toBe(3);
  expect(high).toBeGreaterThan(.6);
  expect(near).toBeGreaterThan(1);
  expect(rings.length).toBeGreaterThan(10);
  go(4, ride);
  expect(pod.leaping).toBe(false);
  go(12, ride);
  expect(pod.leaping).toBe(true);
  const at = pod.group.children.map(({ position: p }) => p.clone().setY(0));
  pod.update(.05, null);
  expect(pod.leaping).toBe(true);
  pod.group.children.forEach(({ position: p }, i) => expect(p.clone().setY(0).distanceTo(at[i])).toBeLessThan(.1));
  go(2, null);
  expect(pod.leaping).toBe(false);
});
