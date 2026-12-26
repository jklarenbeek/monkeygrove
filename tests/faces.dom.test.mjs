// @vitest-environment happy-dom
// Friends look out of the page with the head they have on the island.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { friend, head, stand } from '../src/screens/figures.js';
import { showFace } from '../src/faces.js';

const friends = ['🐵', '🐒', '🐰', '🐥', '🐱', '🐷', '🦊', '🐢', '🦉', '🐉', '🦀'];
const settled = async el => { for (let i = 0; i < 50 && !el.querySelector('svg'); i++) await new Promise(r => setTimeout(r, 10)); };

test('every friend has a head of their own, and a thing stays the emoji it is', () => {
  const heads = friends.map(head);
  for (const art of heads) assert.match(art, /^<svg[^>]*aria-hidden="true"/);
  assert.equal(new Set(heads).size, friends.length, 'no two friends share a head');
  assert.equal(head('✨'), '');
  assert.match(friend('🐢'), /^<span class="face" aria-hidden="true"><svg/);
  assert.equal(friend('✨'), '<span class="face" aria-hidden="true">✨</span>');
});

test('a figure stands with its feet on the given line', () => {
  const art = stand('mimi', 10, 100, 40);
  assert.match(art, /^<svg[^>]*x="10" y="60" width="40" height="40"/);
  assert.match(art, /xMidYMax/);
  assert.doesNotMatch(art, /class="figure"/);
});

test('a speaker starts as an emoji and gets a head, and a late drawing never covers the next speaker', async () => {
  const el = document.createElement('div');
  showFace(el, '🐢');
  showFace(el, '🎵');
  assert.equal(el.textContent, '🎵');
  await new Promise(r => setTimeout(r, 200));
  assert.equal(el.textContent, '🎵');
  assert.equal(el.querySelector('svg'), null);
  showFace(el, '🐢');
  await settled(el);
  assert.ok(el.querySelector('svg'));
  showFace(el, '✨');
  assert.equal(el.innerHTML, '✨');
});
