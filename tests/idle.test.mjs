import { afterEach, expect, test, vi } from 'vitest';
import { Idle } from '../src/idle.js';

afterEach(() => vi.restoreAllMocks());

function screen() {
  const heard = {}, idle = new Idle({ addEventListener: (type, act) => { heard[type] = act; } });
  let now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const send = (type, more) => heard[type]({ pointerId: 1, ...more });
  // Pictures drawn in so many milliseconds, on a screen with 60 a second.
  const draws = (ms, still = true) => {
    let n = 0;
    for (const end = now + ms; now < end;) { now += 1000 / 60; if (!idle.skips(now, still)) n++; }
    return n;
  };
  send('keydown');
  return { send, draws };
}

test('half as many pictures while nobody touches anything, and all of them at the first touch', () => {
  const { send, draws } = screen();
  expect(draws(7900)).toBeGreaterThan(470);
  draws(200);
  expect(draws(1000)).toBeLessThan(32);
  send('pointerdown');
  send('pointerup');
  expect(draws(1000)).toBeGreaterThan(58);
});

test('a finger that rests on the joystick and a moving camera keep every picture', () => {
  const { send, draws } = screen();
  send('pointerdown');
  expect(draws(12000)).toBeGreaterThan(715);
  send('pointerup');
  expect(draws(12000, false)).toBeGreaterThan(715);
  draws(8100);
  expect(draws(1000)).toBeLessThan(32);
});
