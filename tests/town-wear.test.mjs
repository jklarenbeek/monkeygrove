import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { sculptor } from '../src/grove/sculptor.js';
import { Group } from 'three';
import { closet, mix, soils, turf, wear } from '../src/town/wear.js';
import { lampWindows, model } from '../src/town/models.js';
import { findGlass } from '../src/lamps.js';
import { postcard } from '../src/town/bay.js';
import { landscape } from '../src/town/hex-art.js';
import { lot, starter } from '../src/town/plan.js';

// Without a chosen season the pictures follow the calendar.
beforeEach(() => { vi.useFakeTimers({ now: new Date(2026, 6, 10, 12) }); });
afterEach(() => { vi.useRealTimers(); });
const picture = (month, draw) => { vi.setSystemTime(new Date(2026, month, 10, 12)); return draw(); };

test('lawns turn with the season, and summer stays as it was', () => {
  const lawn = soils.flat();
  for (const c of lawn) expect(turf(c, 'summer')).toBe(c);
  for (const season of ['spring', 'autumn', 'winter']) for (const c of lawn) expect(turf(c, season)).toMatch(/^#[0-9a-f]{6}$/);
  expect(lawn.map(c => turf(c, 'winter'))).not.toEqual(lawn);
  expect(mix('#000000', '#ffffff', .5)).toBe('#808080');
});

test('paint stays paint in every season', () => {
  for (const season of ['spring', 'summer', 'autumn', 'winter']) expect(wear('paint', '#ec517d', season)[0]).toBe('#ec517d');
  const roof = '#fa6744', home = month => picture(month, () => model(lot('home', 0)));
  // A house only gets snow on the bushes beside its door.
  const red = art => art.split('<path').filter(p => p.includes(roof)).length;
  expect(red(home(0))).toBe(red(home(6)));
  expect(home(0)).not.toBe(home(6));
});

test('the plan, its small picture and the trees show the season', () => {
  for (const draw of [() => model(lot('wood')), () => postcard(starter(0))]) {
    const [winter, summer, autumn] = [0, 6, 9].map(month => picture(month, draw));
    expect(new Set([winter, summer, autumn]).size).toBe(3);
  }
});

test('roads, rivers and villages keep the colours that a child matches', () => {
  const edges = season => {
    const seen = [];
    landscape('rrwwvv', (colour, h, points) => seen.push([colour, h, points.length]), season);
    return seen;
  };
  const summer = edges('summer');
  for (const season of ['spring', 'autumn', 'winter']) {
    const other = edges(season);
    expect(other.map(([, h, n]) => [h, n])).toEqual(summer.map(([, h, n]) => [h, n]));
    expect(other.filter(([c], i) => c !== summer[i][0])).toHaveLength(1); // the lawn below them
  }
});

test('a batch changes the colours of its own blocks when the season does, and back again', () => {
  const art = sculptor(), b = art.batch(new Group()), green = closet();
  b.box('#fa6744', 0, 0, 0, 1, 1, 1);
  green.hang(b.box('#69c347', 0, 1, 0, 1, 1, 1), 'crown', '#69c347', 2);
  green.hang(b.box('#285774', 0, 2, 0, 1, 1, 1), undefined, '#285774');
  const mesh = green.close(b.finish()), { color, normal } = mesh.geometry.attributes, first = [...color.array], { version } = color;
  mesh.wear('winter');
  expect(color.version).toBeGreaterThan(version); // settle.js looks at this
  const changed = [...color.array].flatMap((v, i) => v === first[i] ? [] : [Math.floor(i / 72)]);
  expect(new Set(changed)).toEqual(new Set([1]));
  const bright = i => color.getX(i) + color.getY(i) + color.getZ(i);
  for (let i = 24; i < 48; i++) expect(bright(i) > 2.5).toBe(normal.getY(i) > .5); // snow lies on top
  mesh.wear('summer');
  expect([...color.array]).toEqual(first);
  art.dispose();
});

test('light shines through the windows of a house that works, and through nothing else', () => {
  const sides = id => {
    const art = sculptor(), root = new Group(), batch = art.batch(root);
    const b = (x, z, y, w, d, h, c) => { batch.box(c, x + w / 2, y + h / 2, z + d / 2, w, h, d); return ''; };
    model(lot(id), true, { b, top: (x, z, y, w, d, c) => b(x, z, y, w, d, .3, c) });
    batch.finish().glass = lampWindows;
    const { position } = findGlass(root);
    art.dispose();
    return position.length / 18; // two triangles
  };
  // Two windows in front and one beside; each block of glass has four upright sides.
  expect(sides('home')).toBe(12);
  expect(sides('flat')).toBe(44); // two below, three on both floors above, and one beside each
  for (const id of ['wood', 'park', 'garden', 'fountain', 'pool']) expect(sides(id)).toBe(0);
});
