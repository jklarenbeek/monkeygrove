// The pictures above the kite stories show what the story counts.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { kiteScene } from '../src/atlas/kite-art.js';

const count = (text, part) => text.split(part).length - 1;
const kites = art => count(art, 'stroke="#674329"'), coins = art => count(art, 'scale(2.5)');

test('there are as many kites and sheets as the story says', () => {
  assert.equal(kites(kiteScene('kite', 'give', 0)), 4);
  assert.deepEqual(['buy', 'expect', 'reuse', 'rain'].map(step => kites(kiteScene('stamp', step, 0))), [4, 3, 2, 1]);
  const sheets = kiteScene('kite', 'make', 0);
  assert.equal(kites(sheets), 0);
  assert.equal(count(sheets, 'v52h-42z"/>') / 2, 4); // each with its shadow
});

test('one kite is a gift and three bring a coin', () => {
  for (const step of ['spend', 'sales', 'cash']) assert.equal(coins(kiteScene('stall', step, 1)), 3);
  assert.equal(coins(kiteScene('kite', 'give', 1)), 0);
});

test('the stories have their own pictures, another colour shows, and all stay light', () => {
  const stories = ['stall', 'stamp', 'roof', 'juice', 'press', 'loft'], seen = stories.map(story => kiteScene(story, undefined, 0));
  assert.equal(new Set(seen).size, stories.length);
  stories.forEach((story, i) => { assert.notEqual(kiteScene(story, undefined, 1), seen[i]); assert.ok(seen[i].length < 32_000); });
});

test('the workshop opens its door and lights its windows when the story ends', () => {
  const lit = '#ffdb3d';
  assert.equal(count(kiteScene('loft', 'risk', 0), lit), 0);
  assert.equal(count(kiteScene('loft', undefined, 0), lit), 2);
});
