import { describe, expect, it } from 'vitest';
import { archipelago } from '../src/atlas/grove.js';
import { strand } from '../src/atlas/strand.js';
import { bridges, hatch, hidden, hourAt, lastBridge, placeOf, places, planks } from '../src/atlas/dial.js';
import { pinAt, polar } from '../src/atlas/chart.js';
import { at } from '../src/atlas/origin.js';
import { TEMPLATES, parseLayout } from '../src/chamber/index.js';
import { applyIslandRows, BUILDS } from '../src/island.js';
import { closed, quietPlaces } from '../src/atlas/quiet.js';
import { grow } from '../src/chamber/land.js';
import { villages } from '../src/villages/atlas.js';
import { createLanguageState } from '../src/language/state.js';
import { NL } from '../src/language/curricula.js';
import { clock, quarters, readClock } from '../src/clock/state.js';
import { advice, next, reading, sum, way, where, within } from '../src/clock/wheels.js';

const rows = (struck, built = []) => strand(archipelago(applyIslandRows(TEMPLATES.hub[0], built), struck));
const world = (struck, built) => parseLayout(rows(struck, built));
function reach({ cells, markers }) {
  const queue = [...markers.P], seen = new Set();
  for (const { x, z } of queue) {
    if (seen.has(x + ',' + z)) continue;
    seen.add(x + ',' + z);
    for (const [a, b] of [[x - 1, z], [x + 1, z], [x, z + 1], [x, z - 1]]) {
      const c = cells[b]?.[a];
      if (c?.walk && Math.abs(c.h - cells[z][x].h) <= 1) queue.push({ x: a, z: b });
    }
  }
  return seen;
}

describe('the islands as a clock', () => {
  it('can be walked all round, and shows the thirteenth hour only when the clock has struck', () => {
    for (const built of [[], BUILDS.map(b => b.id)]) for (const struck of [false, true]) {
      const map = world(struck, built), seen = reach(map);
      for (const { id, x, z } of places) expect(seen.has(x + ',' + (z + 1)), id).toBe(true);
      expect(seen.has(hidden.x + ',' + hidden.z)).toBe(struck);
      for (const b of bridges) for (const { x, z } of planks(b)) expect(map.cells[z][x].ch, b.id).toBe('V');
      for (const { x, z } of planks(lastBridge)) expect(!!map.cells[z][x]).toBe(struck);
      expect(map.cells[hatch.z][hatch.x].walk).toBe(true);
    }
  });
  it('furnishes the quiet places without closing a way', () => {
    for (const struck of [false, true]) {
      const map = parseLayout(grow(rows(struck, BUILDS.map(b => b.id)))), before = reach(map), taken = new Set(), boxes = [];
      const place = {
        cellAt: (x, z) => map.cells[z]?.[x], landmarks: new Map(),
        worldPos: (x, z) => ({ x, y: 0, z, clone: () => ({ add: d => ({ x: x + d.x, z: z + d.z }) }) }),
      };
      const batch = { box: (hex, x, y, z, w, h, d) => boxes.push(x, y, z, w, h, d) };
      const { lit } = quietPlaces(place, batch, batch);
      for (const [id, cells] of Object.entries(closed)) {
        const { x, z } = placeOf(id);
        for (const [dx, dz] of cells) {
          expect(map.cells[z + dz][x + dx].walk, `${id} ${dx},${dz}`).toBe(false);
          taken.add(`${x + dx},${z + dz}`);
        }
      }
      const after = reach(map);
      for (const cell of before) if (!taken.has(cell)) expect(after.has(cell), cell).toBe(true);
      expect(lit.length).toBeGreaterThan(12);
      expect(boxes.every(Number.isFinite)).toBe(true);
      expect(boxes.length / 6).toBeLessThan(640); // twelve triangles each, in shapes that were there already
    }
  });
  it('lays every place in the direction of its hour', () => {
    const middle = at(22, 6);
    places.forEach(({ id, hour, x, z }) => {
      const angle = (Math.atan2(x - middle.x, -(z - middle.z)) * 6 / Math.PI + 12) % 12;
      const off = Math.min(Math.abs(angle - hour % 12), 12 - Math.abs(angle - hour % 12));
      expect(off, `${id} at ${angle.toFixed(1)} instead of ${hour}`).toBeLessThan(0.85);
    });
    for (const v of villages) expect(v).toMatchObject({ x: placeOf(v.id).x, z: placeOf(v.id).z });
  });
  it('knows at which hour the explorer stands', () => {
    for (const p of places) expect(hourAt(p), p.id).toBe(p.hour);
    expect(hourAt(hidden)).toBe(13);
    expect(hourAt(at(12, 10))).toBe(0);
    expect(hourAt({ x: placeOf('strand').x + 15, z: placeOf('strand').z })).toBe(6);
  });
  it('keeps the pin on the paper wherever somebody can walk', () => {
    for (const cell of reach(world(true))) {
      const [x, z] = cell.split(',').map(Number), [a, b] = pinAt({ x, z });
      expect(Math.min(a, b), cell).toBeGreaterThan(12);
      expect(Math.max(a, b), cell).toBeLessThan(392);
    }
  });
  it('leaves room for a finger at every hour on a narrow phone', () => {
    const [a, b] = [polar(1, 136), polar(2, 136)];
    expect(Math.hypot(a[0] - b[0], a[1] - b[1]) * 280 / 400).toBeGreaterThan(44);
  });
});

const told = list => {
  const chapters = Array.from({ length: 8 }, (_, i) => list.includes(i) ? { seen: 1, last: 1, step: 0 } : {});
  const books = [8, 9, 10].map(i => list.includes(i) ? 1 : 0), course = createLanguageState(NL);
  course.books = course.books.map((b, i) => books[i] ? { ...b, level: 6, seed: 5, last: 1, seen: 1 } : b);
  return {
    voyage: { v: 1, chapters, recent: [] }, language: { v: 2, gifts: books, courses: { [NL.id]: course } },
    ...(list.includes(11) ? { chorus: { v: 1, plays: Array(7).fill(1), solo: [], bar: [1, 1, 2, 4], tune: [0, 1, 2, 3, 4, 3, 2, 0] } } : {}),
  };
};
describe('the stories light the hours', () => {
  it('stands still for a new explorer', () => {
    expect(clock({})).toMatchObject({ bits: 0, lit: 0, struck: false, turning: 3, stars: [] });
  });
  it('turns one more wheel for each complete quarter and strikes thirteen at the end', () => {
    for (const [i, list] of quarters.entries()) {
      const sea = clock(told(list.filter(n => n < 8)));
      expect(sea.ring[i]).toBe(false);
      expect(sea.turning).toBe(3);
    }
    const sailed = clock(told([0, 1, 2, 3, 4, 5, 6, 7, 11]));
    expect(sailed).toMatchObject({ lit: 9, struck: false, turning: 4 });
    expect(sailed.ring).toEqual([false, false, false, true]);
  });
  it('frees a wheel with any complete quarter, and only all twelve stories raise the hidden island', () => {
    for (const [i, list] of quarters.entries()) {
      const state = clock(told(list));
      expect(state.ring).toEqual([0, 1, 2, 3].map(q => q === i));
      expect(state).toMatchObject({ turning: 4, lit: 3, struck: false });
    }
    const all = Array.from({ length: 12 }, (_, i) => i);
    expect(clock(told(all))).toMatchObject({ lit: 12, struck: true, turning: 6, bits: 8191, sun: true, moon: true });
    for (const missing of all) expect(clock(told(all.filter(i => i !== missing)))).toMatchObject({ lit: 11, struck: false, turning: 6 });
  });
  it('heals a damaged save and drops stars that do not exist', () => {
    for (const raw of [undefined, null, 3, {}, { v: 2, stars: [1] }, { v: 1, seen: -1, stars: 'x' }]) expect(readClock(raw)).toEqual({ v: 1, seen: 0, stars: [], times: [] });
    expect(readClock({ v: 1, seen: 8191, stars: [5, 5, 64, -1, 2.5, 0] })).toEqual({ v: 1, seen: 8191, stars: [0, 5], times: [] });
  });
});

describe('the star wheels', () => {
  it('reach every star in exactly one way', () => {
    for (let n = 3; n <= 6; n++) {
      const all = Array.from({ length: 2 ** n }, (_, i) => where(Array.from({ length: n }, (_, k) => !!(i & (1 << k)))));
      expect(all.sort((a, b) => a - b)).toEqual(within(n));
    }
    for (let star = 0; star < 64; star++) expect(where(way(star))).toBe(star);
  });
  it('offer every star within reach, a dark one first, and never the one that shines already', () => {
    for (let n = 3; n <= 6; n++) {
      const stars = [];
      let here = 0;
      for (let i = 0; i < 2 ** n; i++) {
        here = next(stars, n, here, () => 0.99);
        if (!stars.includes(here)) stars.push(here);
      }
      expect(stars.length).toBeGreaterThanOrEqual(2 ** n - 1);
      expect(next(within(n), n, 0)).not.toBe(0);
    }
  });
  it('have a hint that always leads to the star', () => {
    for (let star = 0; star < 64; star++) for (const from of [0, 63, 21]) {
      const on = way(from);
      let moves = 0;
      while (where(on) !== star) { const k = advice(on, star); on[k] = !on[k]; expect(++moves).toBeLessThan(7); }
      expect(advice(on, star)).toBe(-1);
    }
  });
  it('write the light as a sum of fractions', () => {
    expect(sum([1, 0, 1])).toBe('1/2 + 1/8 = 5/8');
    expect(sum([0, 1])).toBe('1/4');
    expect(sum([])).toBe('0');
    expect(sum([1, 1, 1, 1, 1, 1])).toBe('1/2 + 1/4 + 1/8 + 1/16 + 1/32 + 1/64 = 63/64');
  });
});

it('asks for the time with three different answers at every moment of the day', () => {
  for (let m = 0; m < 1440; m++) {
    const q = reading(new Date(2026, 5, 1, 0, m));
    expect(new Set(q.options).size).toBe(3);
    expect(q.options).toContain(q.answer);
    for (const v of q.options) expect(v).toMatch(/^([01]\d|2[0-3]):[0-5][05]$/);
  }
});
