import { expect, it } from 'vitest';
import { picture, portrait, tryOn } from '../src/screens/figures.js';

it('shows an explorer in their own animal, fur and hat', () => {
  expect(portrait({ creature: 'monkey', fur: null, hat: 'pirate' })).toBe(tryOn(null, 'pirate'));
  expect(portrait({ creature: 'owl', hat: 'pirate' })).toBe(picture('owl'));
  expect(portrait({ creature: 'mimi', fur: 'snow', hat: 'pirate' })).toBe(tryOn('snow', null, 'mimi'));
});

it('still shows a monkey when nothing is known about the look', () => {
  const plain = tryOn(undefined, undefined);
  expect(plain).toContain('<svg');
  for (const avatar of [undefined, {}]) expect(portrait(avatar)).toBe(plain);
  expect(portrait({ creature: 'unknown' })).toBe(picture('monkey'));
});
