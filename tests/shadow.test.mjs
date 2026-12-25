import { test } from 'vitest';
import assert from 'node:assert/strict';
import { ShaderChunk } from 'three';
import { quickShadows, useQuickShadows } from '../src/shadow.js';

test('the installed three.js takes the quick shadows, with the full blend kept for the edges', () => {
  const before = ShaderChunk.shadowmap_pars_fragment, after = quickShadows(before);
  assert.notEqual(after, before, 'the soft filter was found');
  const count = (text, word) => text.split(word).length - 1;
  assert.equal(count(after, 'texture2DCompare( shadowMap') - count(before, 'texture2DCompare( shadowMap'), 5);
  assert.equal(count(after, '{'), count(after, '}'), 'every bracket closes');
  const soft = after.slice(after.indexOf('uv -= f * texelSize;'), after.indexOf('SHADOWMAP_TYPE_VSM )', after.indexOf('uv -= f')));
  assert.ok(soft.indexOf('else {') < soft.indexOf('mix( mix('), 'the full blend sits behind the question');
  assert.equal(quickShadows('something new'), 'something new');
  useQuickShadows();
  const once = ShaderChunk.shadowmap_pars_fragment;
  useQuickShadows();
  assert.equal(ShaderChunk.shadowmap_pars_fragment, once);
});
