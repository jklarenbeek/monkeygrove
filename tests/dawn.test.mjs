// @vitest-environment happy-dom
import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { islandTime, phases } from '../src/seasons.js';

const script = readFileSync('index.html', 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const run = () => { delete document.documentElement.dataset.hour; new Function(script)(); return document.documentElement.dataset.hour; };
afterEach(() => { vi.useRealTimers(); localStorage.clear(); });

test('the first picture of the page has the same hour as the island, all year', () => {
  vi.useFakeTimers();
  for (let month = 0; month < 12; month++) for (const day of [1, 14, 28]) for (let minute = 0; minute < 1440; minute += 7) {
    const now = new Date(2026, month, day, 0, minute);
    vi.setSystemTime(now);
    assert.equal(run(), islandTime(now).phase, String(now));
  }
});

test('a chosen hour holds from the first picture, and a broken save does no harm', () => {
  for (const phase of phases) { localStorage.setItem('monkeygrove.save', JSON.stringify({ settings: { phase } })); assert.equal(run(), phase); }
  localStorage.setItem('monkeygrove.save', '{'); assert.ok(phases.includes(run()));
  localStorage.setItem('monkeygrove.save', JSON.stringify({ settings: { phase: 'auto' } })); assert.ok(phases.includes(run()));
});
