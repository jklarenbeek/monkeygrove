// @vitest-environment happy-dom
import { afterEach, expect, it } from 'vitest';
import { roomy } from '../src/screens/roomy.js';
import { allInView } from '../src/villages/view.js';

const html = document.documentElement;
afterEach(() => { html.style.removeProperty('--text-scale'); document.body.innerHTML = ''; });

// A page as tall as `tall(scale)` on a phone of 568 px.
function page(chosen, tall) {
  html.style.setProperty('--text-scale', chosen);
  document.body.innerHTML = '<div><div class="v-world"></div><button>7</button></div>';
  const root = document.body.firstChild, seen = [];
  const scale = () => Number(root.style.getPropertyValue('--text-scale') || chosen);
  Object.defineProperties(root, { clientHeight: { value: 568 }, scrollHeight: { get: () => Math.max(568, tall(scale())) } });
  root.getBoundingClientRect = () => ({ bottom: 568 });
  root.firstChild.getBoundingClientRect = () => ({ top: 200, bottom: 300, height: 100 });
  const go = () => { roomy(root, allInView, () => seen.push(scale())); return scale(); };
  return { root, seen, go };
}

it('keeps the letters the child chose when the page fits', () => {
  const { root, go, seen } = page(2, () => 500);
  expect(go()).toBe(2);
  expect(root.style.getPropertyValue('--text-scale')).toBe('');
  expect(seen).toEqual([2]);
});

it('takes the largest letters that fit, and places the picture again for each size', () => {
  const { go, seen } = page(2, scale => 330 * scale);
  expect(go()).toBe(1.7);
  expect(seen).toEqual([2, 1.9, 1.8, 1.7]);
});

it('never goes below 130 %, and leaves smaller letters alone', () => {
  expect(page(1.6, () => 900).go()).toBe(1.3);
  expect(page(1.3, () => 900).go()).toBe(1.3);
  expect(page(1, () => 900).go()).toBe(1);
});

it('starts from the chosen size again on the next page', () => {
  let tall = 900;
  const { go } = page(2, () => tall);
  expect(go()).toBe(1.3);
  tall = 500;
  expect(go()).toBe(2);
});
