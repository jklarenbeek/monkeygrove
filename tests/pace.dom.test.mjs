// @vitest-environment happy-dom
import { beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { Pace, STEPS, forgetTier, knownTier, rememberTier } from '../src/pace.js';

beforeEach(() => localStorage.clear());

// A pretend device: how long a frame takes at each step.
function play(cost, frames = 3000) {
  const seen = [];
  let notes = 0;
  const pace = new Pace({ apply: s => seen.push(STEPS.indexOf(s)), remember: () => notes++ });
  for (let i = 0; i < frames; i++) pace.frame(typeof cost === 'function' ? cost(pace.step, i) : cost);
  return { pace, seen, notes };
}

test('a smooth device keeps the whole picture', () => {
  assert.deepEqual(play(16.7).seen, []);
});

test('a slow graphics chip steps down only until play is smooth', () => {
  const { seen, notes } = play(step => [38, 30, 17, 12][step]);
  assert.deepEqual(seen, [1, 2]);
  assert.equal(notes, 0, 'no need for a simpler island next time');
});

test('a device that stays slow starts one tier lower next time', () => {
  const { seen, notes } = play(step => [90, 70, 55, 45][step]);
  assert.deepEqual(seen, [1, 2, 3]);
  assert.equal(notes, 1);
});

test('a browser held at 30 frames gets its pixels back and no note', () => {
  const { seen, notes, pace } = play(33.3);
  assert.deepEqual(seen, [1, 2, 0]);
  assert.equal(notes, 0);
  assert.equal(pace.step, 0);
});

test('a busy processor gets its pixels back and a simpler island next time', () => {
  const { seen, notes } = play(60);
  assert.deepEqual(seen, [1, 2, 0]);
  assert.equal(notes, 1);
});

test('a crawling device goes straight to the lightest picture and starts on Low', () => {
  for (const ms of [150, 700]) {
    const { seen, notes } = play(ms, 60);
    assert.deepEqual(seen, [3], `${ms} ms a frame`);
    assert.equal(notes, 1);
  }
  rememberTier('high', 3);
  assert.equal(knownTier('high'), 'low');
  forgetTier();
});

test('loading a scene, a hidden tab and a single hiccup are not slowness', () => {
  assert.deepEqual(play((_, i) => i % 40 === 0 ? 900 : 60).seen, [], 'interrupted readings start again');
  assert.deepEqual(play((_, i) => i > 400 && i < 440 ? 45 : 16).seen, []);
});

test('the note lowers the guess, never raises it, and fades', () => {
  assert.equal(knownTier('high'), 'high');
  rememberTier('high');
  assert.equal(knownTier('high'), 'medium');
  assert.equal(knownTier('low'), 'low');
  rememberTier('low');
  assert.equal(knownTier('high'), 'low');
  localStorage.setItem('monkeygrove.pace', JSON.stringify({ tier: 'low', day: Math.floor(Date.now() / 864e5) - 30 }));
  assert.equal(knownTier('high'), 'high');
  localStorage.setItem('monkeygrove.pace', 'nonsense');
  assert.equal(knownTier('medium'), 'medium');
  rememberTier('medium');
  forgetTier();
  assert.equal(knownTier('medium'), 'medium');
});
