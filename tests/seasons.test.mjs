// @vitest-environment happy-dom
import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as T from 'three';
import { IslandClock, palette } from '../src/climate.js';
import { seasons, phases, islandTime, weatherTypes } from '../src/seasons.js';
import { settings } from '../src/state.js';
import { refreshGfx } from '../src/gfx.js';
import { nightBay } from '../src/villages/nori.js';
import { sculptor } from '../src/grove/sculptor.js';

const local = (month, h, m = 0) => new Date(2026, month - 1, 1, h, m);

test('the northern landscape rolls over at five local time even across midnight and leap day', () => {
  for (const [month, day, was, becomes] of [
    [2, 25, 'winter', 'spring'], [6, 1, 'spring', 'summer'],
    [9, 1, 'summer', 'autumn'], [11, 26, 'autumn', 'winter'],
  ]) {
    for (const year of [2026, 2028]) {
      const check = (h, m) => islandTime(new Date(year, month - 1, day, h, m)).season;
      assert.equal(check(0, 0), was);
      assert.equal(check(4, 59), was);
      assert.equal(check(5, 0), becomes);
    }
  }
  assert.equal(islandTime(new Date(2028, 1, 29)).season, 'spring');
  assert.equal(islandTime(local(1, 0)).season, 'winter');
});

test('sky and sea stay free of purple through both twilights and every forecast', () => {
  // Dawn and dusk also cover the day and night endpoints. Check the blends
  // in display space, where mixing a warm and a cool light can turn violet.
  const duration = 130 * 60;
  const hsl = {};
  for (const phase of ['dawn', 'dusk']) for (const weather of weatherTypes) {
    for (let second = 0; second <= duration; second++) {
      const p = palette({ season: 'summer', phase, weather, blend: second / duration });
      for (const key of ['sky', 'rim', 'sea', 'deep', 'sun', 'fill', 'water']) {
        const { h, s, l } = p[key].getHSL(hsl, T.SRGBColorSpace);
        // Ignore near-neutral greys, where the hue alone is misleading.
        const chroma = (1 - Math.abs(2 * l - 1)) * s;
        if (chroma >= .03 && h * 360 >= 225 && h * 360 <= 315) {
          assert.fail(`${phase} +${second}s ${weather} ${key} #${p[key].getHexString()}`);
        }
      }
    }
  }
});

test('both two-hour-ten-minute twilights are continuous, including the midpoint and the stars', () => {
  for (const [month, rise, set] of [[1, 360, 950], [7, 240, 1070]]) {
    for (const [phase, start, from, to] of [['dawn', rise, 'night', 'day'], ['dusk', set, 'day', 'night']]) {
      const at = (seconds) => islandTime(new Date(2026, month - 1, 1, 0, start, seconds));
      assert.equal(at(-1).phase, from);
      assert.equal(at(0).phase, phase);
      assert.equal(at(7799).phase, phase);
      assert.equal(at(7800).phase, to);
      const middle = at(3900);
      assert.equal(middle.blend, .5);
      assert.deepEqual(palette(middle), palette(islandTime(local(month, 12), { phase })));
      for (const k of [0, 3900, 7800]) {
        const a = palette(at(k - 1)), b = palette(at(k));
        for (const key of ['sky', 'rim', 'sea', 'sun', 'fill']) assert.equal(a[key].getHex(), b[key].getHex());
        assert(Math.abs(a.stars - b.stars) < .00001);
      }
      const stars = palette(at(phase === 'dawn' ? 1950 : 5850)).stars;
      assert.equal(stars, .5);
    }
  }
});

test('light shifts by at most two minutes per day over the whole year, including DST and a leap year', () => {
  for (const year of [2026, 2028]) {
    let last = 360;
    for (let day = 1; day <= 366; day++) {
      const t = islandTime(new Date(year, 0, day, 6, 0));
      assert.equal(t.phase, 'dawn');
      const dawn = 360 - t.blend * 130;
      assert(Math.abs(last - dawn) <= 2.001);
      last = dawn;
    }
  }
});

test('season and phase can be pinned independently and invalid values follow the clock', () => {
  const date = local(1, 7, 12);
  for (const season of seasons) for (const phase of phases) {
    assert.deepEqual(islandTime(date, { season, phase }), { season, phase, blend: .5 });
    assert.equal(islandTime(date, { season }).phase, 'dawn');
    assert.equal(islandTime(date, { phase }).season, 'winter');
  }
  assert.deepEqual(islandTime(date, { season: 'rain', phase: -7 }), islandTime(date));
});

test('an open scene changes across clock boundaries and shares one weather mesh with the next scene', () => {
  vi.useFakeTimers();
  const s = settings(), saved = { ...s };
  try {
    Object.assign(s, { season: 'auto', phase: 'auto', reduceMotion: false, highContrast: false });
    const clock = new IslandClock(), seen = [];
    const scene = new T.Scene();
    const art = { climate: (p) => seen.push(p.phase) };
    const game = { scene: { landscape: { scene, art } }, world: {}, canvas: document.createElement('canvas') };
    vi.setSystemTime(local(1, 8, 9));
    clock.tick(game, 16);
    const dust = scene.children[0];
    assert(dust.isInstancedMesh && dust.visible);
    clock.tick(game, 16);
    vi.setSystemTime(local(1, 8, 10));
    clock.tick(game, 16);
    assert.deepEqual(seen, ['dawn', 'day']);
    s.season = 'autumn';
    s.phase = 'dusk';
    s.reduceMotion = true;
    clock.tick(game, 16);
    assert.equal(game.canvas.dataset.season, 'autumn');
    assert.equal(game.canvas.dataset.phase, 'dusk');
    assert(!dust.visible);
    const bay = new T.Scene();
    game.scene.landscape = { scene: bay, art, fixedLight: 'night' };
    s.reduceMotion = false;
    s.highContrast = true;
    clock.tick(game, 16);
    assert.equal(game.canvas.dataset.phase, 'night');
    assert.equal(scene.children.length, 0);
    assert.equal(bay.children[0], dust);
    assert(!dust.visible);
  } finally {
    Object.assign(s, saved);
    vi.useRealTimers();
  }
});

test('seasonal foliage restores the original summertime geometry and leaves shared models intact', () => {
  const s = settings(), saved = { ...s };
  const scene = new T.Scene(), art = sculptor();
  try {
    const bush = art.prop(scene, 'bush', 0, 0, 0, 1);
    const original = bush.geometry;
    const source = original.attributes.color.array.slice();
    const clock = new IslandClock();
    const game = { scene: { landscape: { scene, art } }, world: {}, canvas: document.createElement('canvas') };
    const seen = new Set();
    for (let n = 0; n < 8; n++) for (s.season of seasons) {
      clock.tick(game, 16);
      seen.add(bush.geometry);
      assert.equal(bush.geometry === original, s.season === 'summer');
    }
    assert.equal(seen.size, 4);
    assert.deepEqual(original.attributes.color.array, source);
  } finally {
    Object.assign(s, saved);
    art.dispose();
  }
});

test('a blossom tree is pink in spring and summer, red in autumn and under snow in winter', () => {
  const s = settings(), saved = { ...s }, scene = new T.Scene(), art = sculptor(), c = new T.Color();
  try {
    const tree = art.prop(scene, 'bush', 0, 0, 0, 1), geo = tree.geometry.clone(), { count } = geo.attributes.color;
    for (let i = 0; i < count; i++) { c.set(i % 2 ? '#ff9fc0' : i % 4 ? '#ffc3d8' : '#7d5143'); geo.attributes.color.setXYZ(i, c.r, c.g, c.b); }
    tree.geometry = tree.foliage = geo;
    const clock = new IslandClock(), game = { scene: { landscape: { scene, art } }, world: {}, canvas: document.createElement('canvas') };
    const worn = (season) => { s.season = season; clock.tick(game, 16); return tree.geometry.attributes; };
    const bark = c.set('#7d5143').r, { color: spring } = worn('spring'), { color: summer } = worn('summer');
    assert.deepEqual([...spring.array], [...summer.array]);
    const { color: autumn } = worn('autumn'), { color: winter, normal } = worn('winter');
    for (let i = 0; i < count; i++) for (const now of [autumn, winter]) {
      const [r, g, b] = [now.getX(i), now.getY(i), now.getZ(i)];
      if (!(i % 4)) assert.ok(Math.abs(r - bark) < 1e-4, 'the trunk stays');
      else if (now === autumn) assert.ok(r > g * 2.5 && r > b * 2.5, 'red');
      else if (normal.getY(i) > .7) assert.ok(Math.min(r, g, b) > Math.max(r, g, b) * .85, 'snow');
      else assert.ok(r > g && b > g, 'pink below it');
    }
    geo.dispose();
  } finally {
    Object.assign(s, saved);
    art.dispose();
  }
});

test('ripe reeds stay golden the whole year, with snow on most of their ears in winter', () => {
  const s = settings(), saved = { ...s }, scene = new T.Scene(), art = sculptor(), gold = new T.Color('#f4c95d');
  try {
    const reeds = art.prop(scene, 'bush', 0, 0, 0, 1), geo = reeds.geometry.clone(), { count } = geo.attributes.color;
    for (let i = 0; i < count; i++) geo.attributes.color.setXYZ(i, gold.r, gold.g, gold.b);
    Object.assign(reeds, { geometry: geo, foliage: geo, evergreen: true, straw: true });
    const clock = new IslandClock(), game = { scene: { landscape: { scene, art } }, world: {}, canvas: document.createElement('canvas') };
    for (s.season of ['spring', 'summer', 'autumn']) { clock.tick(game, 16); assert.equal(reeds.geometry, geo); }
    s.season = 'winter';
    clock.tick(game, 16);
    const { color, normal } = reeds.geometry.attributes;
    let tops = 0, white = 0;
    for (let i = 0; i < count; i++) {
      const snow = color.getZ(i) > gold.b * 1.5;
      if (normal.getY(i) > .7) { tops++; white += snow; } else assert.ok(!snow, 'the stalks stay golden');
    }
    assert.ok(white > tops * .4 && white < tops, `${white} of ${tops}`);
    geo.dispose();
  } finally {
    Object.assign(s, saved);
    art.dispose();
  }
});

test('northern lights stand in the drawn sky of a clear winter night only, and never on Low', () => {
  const s = settings(), saved = { ...s }, scene = new T.Scene(), art = sculptor();
  const seen = (season, phase, graphics = 'medium', fixed = null) => {
    s.graphics = graphics;
    refreshGfx();
    art.climate(palette({ season, phase, blend: .5 }), fixed);
    let shown = false;
    scene.traverse((o) => { if (o.material?.uniforms?.level) shown = o.visible && o.parent.visible; });
    return shown;
  };
  try {
    art.starlight(scene, 0, -20);
    assert(seen('winter', 'night'));
    assert(!seen('winter', 'day'));
    assert(!seen('summer', 'night'));
    assert(!seen('winter', 'night', 'low'));
    assert(!seen('winter', 'night', 'medium', 'night'), 'the hour of a story keeps its own sky');
  } finally {
    Object.assign(s, saved);
    refreshGfx();
    art.dispose();
  }
});

test('each seasonal splash reuses the same two shapes, even in reduced motion', () => {
  const shapes = new Set();
  for (const season of seasons) {
    const scene = new T.Scene(), art = sculptor();
    const bay = nightBay(art, scene, 1, { mode: 'discovery', reunited: true, profile: {} });
    const meshes = () => {
      const result = [];
      scene.traverse((node) => { if (node.isMesh) result.push(node); });
      return result;
    };
    const start = meshes();
    bay.splash(season);
    bay.animate(.01, 0, true);
    const special = meshes().find((m) => !start.includes(m));
    assert(special.visible);
    shapes.add(special.geometry.attributes.color.array.slice(0, 3).join());
    for (let i = 0; i < 21; i++) bay.splash(season);
    assert(!special.visible);
    assert.equal(meshes().length, start.length + 1);
    art.dispose();
  }
  assert.equal(shapes.size, 4);
});

test('in winter snow lies on top of a tree and the green stays below, in autumn the leaves differ', () => {
  const s = settings(), saved = { ...s }, scene = new T.Scene(), art = sculptor();
  try {
    const bush = art.prop(scene, 'bush', 0, 0, 0, 1), green = bush.geometry.attributes.color;
    const clock = new IslandClock(), game = { scene: { landscape: { scene, art } }, world: {}, canvas: document.createElement('canvas') };
    const leaf = i => green.getY(i) > green.getX(i) * 1.15 && green.getY(i) > green.getZ(i) * 1.2;
    const look = (season) => {
      s.season = season;
      clock.tick(game, 16);
      const { color, normal } = bush.geometry.attributes, top = [], side = [];
      for (let i = 0; i < color.count; i++) if (leaf(i)) (normal.getY(i) > .7 ? top : side).push(new T.Color().fromBufferAttribute(color, i));
      return { top, side };
    };
    const { top, side } = look('winter');
    assert(top.length && side.length);
    for (const c of top) assert(Math.min(c.r, c.g, c.b) > .7, 'white');
    for (const c of side) assert(c.g > c.r * 1.2, 'green');
    const hues = new Set(look('autumn').side.map(c => (c.g / c.r).toFixed(2)));
    assert(hues.size > 1, 'more than one colour of leaf');
  } finally {
    Object.assign(s, saved);
    art.dispose();
  }
});

test('on Low the snow falls on the roofs after the arrival, one at a time, and goes with the winter', () => {
  const s = settings(), saved = { ...s }, scene = new T.Scene(), art = sculptor();
  try {
    s.graphics = 'low';
    s.season = 'winter';
    refreshGfx();
    const roofs = [0, 2].map((x) => {
      const b = art.batch(scene);
      b.box(0xe95d48, x, 1, 0, 1, .2, 1);
      return Object.assign(b.finish(), { snow: true });
    });
    const bare = roofs.map(r => r.geometry), white = () => roofs.filter((r, i) => r.geometry !== bare[i]).length;
    const clock = new IslandClock(), game = { scene: { landscape: { scene, art } }, world: {}, canvas: document.createElement('canvas') };
    clock.tick(game, 16);
    assert.equal(white(), 0, 'the arrival is as quick as before');
    clock.tick(game, 300);
    assert.equal(white(), 1);
    clock.tick(game, 300);
    assert.equal(white(), 2);
    s.season = 'summer';
    clock.tick(game, 16);
    assert.equal(white(), 0);
  } finally {
    Object.assign(s, saved);
    refreshGfx();
    art.dispose();
  }
});

test('a palm tree stays green and only wears snow in winter', () => {
  const s = settings(), saved = { ...s }, scene = new T.Scene(), art = sculptor();
  try {
    const palm = art.prop(scene, 'palm', 0, 0, 0, 1), green = palm.geometry, clock = new IslandClock();
    const game = { scene: { landscape: { scene, art } }, world: {}, canvas: document.createElement('canvas') };
    for (s.season of seasons) {
      clock.tick(game, 16);
      assert.equal(palm.geometry === green, s.season !== 'winter', s.season);
    }
  } finally {
    Object.assign(s, saved);
    art.dispose();
  }
});

test('a low sun lays gold on two in three lines of the waves, and by day each has its own colour again', () => {
  const art = sculptor(), scene = new T.Scene(), b = art.batch(scene, true);
  for (let i = 0; i < 6; i++) b.box(0x72d9d3, i, 0, 0, 1, 1, 1);
  b.box(0x8c4b35, 0, 1, 0, 1, 1, 1); // a plank in the same mesh keeps its colour
  const mesh = art.ripples(b.finish(), 6), field = mesh.geometry.attributes.color, before = [...field.array];
  const changed = () => Array.from({ length: 7 }, (_, i) => field.array[i * 72] !== before[i * 72]);
  art.climate(palette({ season: 'summer', phase: 'dusk', blend: .5 }));
  assert.deepEqual(changed(), [false, true, true, false, true, true, false]);
  art.climate(palette({ season: 'summer', phase: 'day', blend: .5 }));
  assert.deepEqual([...field.array], before);
  art.dispose();
});

test('behind the title the animals live a dry day, whatever the weather does, and the next morning another one', () => {
  const s = settings(), saved = { ...s };
  vi.useFakeTimers();
  try {
    Object.assign(s, { season: 'summer', phase: 'day', weather: 'rain' });
    const clock = new IslandClock(), place = { theme: 'hub', group: new T.Scene() }, light = () => ({ color: new T.Color(), groundColor: new T.Color(), intensity: 1 });
    const game = { place, mode: 'title', world: { sun: light(), hemi: light(), folk: new T.Color(), scene: new T.Scene() }, canvas: document.createElement('canvas') };
    vi.setSystemTime(local(7, 12));
    clock.tick(game, 16);
    assert.equal(place.routine.weather, 'clear');
    const { day } = place.routine;
    vi.setSystemTime(new Date(2026, 6, 2, 12));
    clock.tick(game, 16);
    assert.notEqual(place.routine.day, day);
    game.mode = 'hub';
    clock.tick(game, 16);
    assert.equal(place.routine.weather, 'rain');
  } finally {
    vi.useRealTimers();
    Object.assign(s, saved);
  }
});
