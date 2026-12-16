import { describe, expect, it } from 'vitest';
import { Rng } from '../src/rng.js';
import { deal, fraction, pictures, twin } from '../src/houses/games.js';
import { played, readBeach } from '../src/houses/ledger.js';

const many = (id, level, check) => {
  for (let i = 0; i < 150; i++) check(deal[id](new Rng(id + level + i), level));
};
const levels = [0, 1, 2, 3];

describe('the games of Music Beach can always be solved', () => {
  it.each(levels)('mango: the marked fruit weighs as much as the crate, level %i', level => many('mango', level, ({ goal, fruit, grams }) => {
    expect(fruit.filter(f => f.part).reduce((n, f) => n + f.weight, 0)).toBe(goal);
    expect(new Set(fruit.map(f => f.weight)).size).toBe(level ? 6 : 4);
    expect(fruit.every(f => f.weight > 0)).toBe(true);
    expect(grams).toBe(level === 3);
    if (grams) expect(goal).toBe(1000);
    if (!level) expect(goal).toBeLessThan(8);
  }));

  it.each(levels)('goat: exactly one choice continues the row, level %i', level => many('goat', level, p => {
    expect(p.options.filter(o => o === p.answer)).toHaveLength(1);
    expect(new Set(p.options).size).toBe(p.options.length);
    expect(p.options.length).toBeGreaterThan(2);
    expect(p.row.length).toBeGreaterThan(3);
    if (p.faces) expect(p.row.at(-p.unit)).toBe(p.answer);
    else {
      const values = [...p.row, p.answer];
      expect(values.every(n => Number.isInteger(n) && n >= 0)).toBe(true);
      values.slice(1).forEach((n, i) => {
        const [sign, by] = p.steps[i].split(' ');
        expect(sign === '×' ? values[i] * by : sign === '+' ? values[i] + Number(by) : values[i] - by).toBe(n);
      });
    }
  }));

  it.each(levels)('hammock: every card has one partner that fits, level %i', level => many('hammock', level, ({ cards }) => {
    const value = c => (c.dots ? c.dots : c.text.includes('/') ? c.text.split('/').reduce((a, b) => a / b) * 100 : c.text.includes('×') ? c.text.split(' × ').reduce((a, b) => a * b) : parseFloat(c.text));
    const pairs = Object.values(Object.groupBy(cards, c => c.pair));
    expect(pairs.length).toBeGreaterThan(3);
    for (const [a, b] of pairs) level === 1 ? expect(value(a) + value(b)).toBe(10) : expect(value(a)).toBeCloseTo(value(b));
    if (level !== 1) expect(new Set(cards.map(value)).size).toBe(pairs.length);
  }));

  it.each(levels)('pier: the stars of the picture count on in equal steps, level %i', level => many('pier', level, ({ stars, length, step, first }) => {
    stars.slice(0, length).forEach((s, i) => expect(s.n).toBe(first + i * step));
    expect(new Set(stars.map(s => s.n)).size).toBe(stars.length);
    // A finger has to be able to choose between two neighbours.
    for (const [i, a] of stars.entries()) for (const b of stars.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(13.5);
  }));

  it.each(levels)('boats: the second half mirrors the first, level %i', level => many('boats', level, ({ wide, high, colours, turn, cells, goal }) => {
    expect(goal.some(Boolean)).toBe(true);
    expect(Math.max(...goal)).toBe(colours);
    goal.forEach((c, i) => {
      expect(twin(twin(i, wide, high, turn), wide, high, turn)).toBe(i);
      expect(c).toBe(cells[twin(i, wide, high, turn)]);
    });
  }));

  it.each(levels)('coconut: the scoops can reach the order, level %i', level => many('coconut', level, ({ whole, scoops, goal }) => {
    const reach = new Set([0]);
    for (const n of reach) for (const s of scoops) if (n + s <= whole) reach.add(n + s);
    expect(reach.has(goal)).toBe(true);
    expect(scoops).not.toContain(goal);
  }));

  it('crab: the song is one of the choices', () => many('crab', 3, p => {
    expect(p.options).toContain(p.answer);
    expect(new Set(p.options).size).toBe(4);
  }));

  it('names fractions in their simplest form', () => {
    expect([fraction(2, 8), fraction(6, 12), fraction(7, 12), fraction(8, 8)]).toEqual(['1/4', '1/2', '7/12', '1']);
  });

  it('draws every picture from stars that exist', () => {
    for (const p of pictures) for (const [a, b] of p.join || []) expect(p.at[a] && p.at[b]).toBeTruthy();
  });
});

describe('the book of Music Beach', () => {
  it('only keeps whole numbers for seven houses', () => {
    expect(readBeach(null)).toEqual({ plays: [0, 0, 0, 0, 0, 0, 0] });
    expect(readBeach({ plays: [3, -1, 'x', 1.5, 1e9], other: 1 })).toEqual({ plays: [3, 0, 0, 0, 9999, 0, 0] });
  });
  it('counts a game for one house only', () => {
    const p = {};
    expect(played(p, 2)).toBe(1);
    expect(played(p, 2)).toBe(2);
    expect(p.beach.plays).toEqual([0, 0, 2, 0, 0, 0, 0]);
  });
});
