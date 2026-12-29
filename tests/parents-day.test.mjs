import { expect, test } from 'vitest';
import { day } from '../src/screens/parents.js';

test('a parent reads the day of the last check in their own language', () => {
  expect(day('2026-12-25', 'nl')).toBe('25\u00a0dec\u00a02026');
  expect(day('2026-12-25', 'en-GB')).toBe('25\u00a0Dec\u00a02026');
  expect(day('2026-01-01', 'de')).toBe('01.01.2026');
  expect(day('someday', 'nl')).toBe('someday');
});
