import { expect, test } from 'vitest';
import { natureCalls } from '../src/nature.js';
import { phases, seasons } from '../src/seasons.js';

const roll = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const listen = (now, calm = false) => {
  const dice = roll(42);
  return Array.from({ length: 400 }, () => natureCalls(now, calm, dice));
};
const cricket = ({ freq }) => freq > 2800 && freq < 3600;

test('every call is short, quiet and starts now', () => {
  for (const season of seasons) for (const phase of phases) for (const call of listen({ season, phase })) {
    expect(call.length).toBeLessThanOrEqual(8);
    for (const { at, dur, gain, freq } of call) {
      expect(at).toBeGreaterThanOrEqual(0);
      expect(at + dur).toBeLessThan(3);
      expect(gain).toBeLessThanOrEqual(.05);
      expect(freq).toBeGreaterThan(150);
    }
  }
});

test('crickets sing on warm nights and never in winter', () => {
  const sings = (season, phase) => listen({ season, phase }).filter(call => call.some(s => cricket(s) && s.dur < .1)).length;
  expect(sings('summer', 'night')).toBeGreaterThan(300);
  expect(sings('autumn', 'night')).toBeGreaterThan(300);
  for (const phase of phases) expect(sings('winter', phase)).toBe(0);
  expect(sings('summer', 'day')).toBe(0);
});

test('dawn is the hour of the birds, winter is the quiet season, and calm motion makes all of it rarer', () => {
  const sounds = (season, phase, calm) => listen({ season, phase }, calm).flat().length;
  expect(sounds('spring', 'dawn')).toBeGreaterThan(sounds('spring', 'day') * 2);
  expect(sounds('winter', 'day')).toBeLessThan(sounds('summer', 'day'));
  expect(sounds('summer', 'day', true)).toBeLessThan(sounds('summer', 'day') * .7);
});
