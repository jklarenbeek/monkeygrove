import { afterEach, expect, test, vi } from 'vitest';
import * as THREE from 'three';
import { fallingStar, starAt } from '../src/fallingstar.js';
import { settings } from '../src/state.js';

afterEach(() => { settings().reduceMotion = false; vi.restoreAllMocks(); });

test('one star falls in every turn, each in its own place, and the sky is empty in between', () => {
  const seen = new Map();
  let falling = 0;
  for (let t = 0; t < 230; t += .05) {
    const { k, x, y } = starAt(t, 23);
    if (k < 0) continue;
    falling += .05;
    expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThanOrEqual(1);
    seen.set(Math.floor(t / 23), `${x.toFixed(4)} ${y.toFixed(4)}`);
  }
  expect(seen.size).toBe(10);
  expect(new Set(seen.values()).size).toBe(10);
  expect(falling).toBeGreaterThan(12);
  expect(falling).toBeLessThan(14);
});

test('the star keeps its own time and stays away with calm motion', () => {
  const star = fallingStar(new THREE.Group(), { wide: 8, high: 4, path: 5, long: 2 }), { k } = star.material.uniforms;
  vi.spyOn(performance, 'now').mockReturnValue(12000);
  star.onBeforeRender();
  expect(k.value).toBeGreaterThan(0);
  settings().reduceMotion = true;
  star.onBeforeRender();
  expect(k.value).toBe(-1);
});
