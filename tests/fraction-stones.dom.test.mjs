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

test('the open place of a sum never stands alone on a line', () => {
  const el = document.createElement('div');
  el.innerHTML = formatEquation('1 : 50 · 9 cm → ? cm');
  assert.match(el.textContent, /→\u00a0\?\u00a0cm/);
  el.innerHTML = formatEquation('(0, 0) →4 ↑3 (?, 3)');
  assert.equal(el.querySelector('.point').textContent, '(?, 3)');
  el.innerHTML = formatEquation('24 ÷ 6 = ?');
  assert.equal(el.textContent, '24 ÷ 6 = ?');
  assert.equal(el.querySelector('.point'), null);
});
