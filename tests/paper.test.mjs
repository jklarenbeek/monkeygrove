import { test } from 'vitest';
import assert from 'node:assert/strict';
import { answers, choices } from '../src/atlas/paper.js';

test('the right answer of a map game is as often the smallest, the middle and the largest, on every button', () => {
  const places = [0, 0, 0], buttons = [0, 0, 0];
  for (let right = 0; right <= 60; right++) for (let salt = 0; salt < 12; salt++) {
    const list = answers(right, salt), up = [...list].sort((a, b) => a - b);
    assert.equal(new Set(list).size, 3);
    assert(list.every(n => Number.isInteger(n) && n >= 0), `${right}: ${list}`);
    assert.deepEqual([up[1] - up[0], up[2] - up[1]], [1, 2], 'the gaps say nothing');
    assert.deepEqual(answers(right, salt), list, 'the same sum shows the same buttons');
    if (right > 2) { places[up.indexOf(right)]++; buttons[list.indexOf(right)]++; }
  }
  for (const n of [...places, ...buttons]) assert(Math.abs(n - 58 * 4) < 40, `${places} / ${buttons}`);
  assert.equal(choices(5, 1).match(/id="answer-\d+"/g).length, 3);
});
