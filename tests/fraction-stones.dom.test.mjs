// @vitest-environment happy-dom
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { formatEquation } from '../src/hud.js';

// The label above a stone uses the same drawing as the question (touchboard.js).
test('a mixed number on a stone reads as a whole number with a fraction beside it', () => {
  const el = document.createElement('span');
  el.innerHTML = formatEquation('5 1/3');
  assert.equal(el.firstChild.textContent.trim(), '5');
  assert.deepEqual([el.querySelector('.n').textContent, el.querySelector('.d').textContent], ['1', '3']);
  assert.equal(el.querySelectorAll('.slot').length, 0);
});
