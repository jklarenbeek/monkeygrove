import { describe, expect, it, vi } from 'vitest';
import { saveDiscovery } from '../src/clock/reward.js';
import { readClock, timesPerDay } from '../src/clock/save.js';
import { nextReading, reading } from '../src/clock/wheels.js';

describe('the clock and the garden', () => {
  it('keeps old stars, cleans bad positions and never pays for a replay', () => {
    const clock = readClock({ v: 1, seen: 9, stars: [7, 7, 64], times: [287, 0, '10', 0, 288, -1, 0.1] });
    expect(clock).toEqual({ v: 1, seen: 9, stars: [7], times: [0, 287] });
    const p = { bananas: 10, clock }, write = vi.fn();
    expect(saveDiscovery(p, 'stars', 7, write).prize).toBeNull();
    expect(saveDiscovery(p, 'times', 0, write).prize).toBeNull();
    for (const [kind, value] of [['seen', 0], ['times', 288], ['stars', 64], ['times', 0.1], ['stars', -1]]) {
      expect(saveDiscovery(p, kind, value, write)).toBeNull();
    }
    expect(write).not.toHaveBeenCalled();
    expect(p).toEqual({ bananas: 10, clock });
  });

  it.each(['stars', 'times'])('retries %s together with the same star seed, once', kind => {
    const clock = { v: 1, seen: 3, stars: [0] }, groveLand = { seedTypes: 255, water: 3, starSeeds: 2 };
    const p = { bananas: 5, clock, groveLand }, writes = [];
    const persist = () => writes.push(structuredClone(p)) === 3;
    for (let i = 0; i < 2; i++) {
      expect(saveDiscovery(p, kind, 12, persist)).toBeNull();
      expect(p.clock).toBe(clock);
      expect(p.groveLand).toBe(groveLand);
      expect(p.bananas).toBe(5);
    }
    expect(saveDiscovery(p, kind, 12, persist).prize).toEqual({ bananas: 2, seed: 8, water: 1 });
    expect(p.clock[kind]).toContain(12);
    expect(p.clock.seen).toBe(3);
    expect(p.clock.stars).toContain(0);
    expect(p.groveLand).toMatchObject({ water: 4, starSeeds: 3, seedTypes: 255 });
    expect(p.bananas).toBe(7);
    expect(saveDiscovery(JSON.parse(JSON.stringify(p)), kind, 12, persist).prize).toBeNull();
    expect(writes).toEqual([p, p, p]);
  });

  it('can reach every position immediately and keep practising after the last', () => {
    const p = { bananas: 8 };
    expect(saveDiscovery(p, 'times', 0, () => false)).toBeNull();
    expect(p).toEqual({ bananas: 8 });
    let time = reading(new Date(2026, 11, 23, 0, 4));
    for (let slot = 0; slot < timesPerDay; slot++) {
      expect(time.slot).toBe(slot);
      expect(time.options).toContain(time.answer);
      expect(saveDiscovery(p, 'times', time.slot, () => true).prize.water).toBe(1);
      time = nextReading(p.clock.times, slot, () => 0);
    }
    expect(time).toEqual(reading(new Date(2026, 11, 24, 0, 0)));
    expect(saveDiscovery(p, 'times', time.slot, () => true).prize).toBeNull();
    expect(p.bananas).toBe(8 + timesPerDay * 2);
    expect(p.groveLand.water).toBe(timesPerDay);
  });
});
