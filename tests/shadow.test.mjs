import { test } from 'vitest';
import assert from 'node:assert/strict';
import { DirectionalLight, ShaderChunk, Vector3 } from 'three';
import { quickShadows, useQuickShadows } from '../src/shadow.js';
import { sunCourse, sunWay } from '../src/seasons.js';
import { World } from '../src/world.js';

test('the installed three.js takes the quick shadows, with the full blend kept for the edges', () => {
  const before = ShaderChunk.shadowmap_pars_fragment, after = quickShadows(before);
  assert.notEqual(after, before, 'the soft filter was found');
  const count = (text, word) => text.split(word).length - 1;
  assert.equal(count(after, 'texture2DCompare( shadowMap') - count(before, 'texture2DCompare( shadowMap'), 5);
  assert.equal(count(after, '{'), count(after, '}'), 'every bracket closes');
  const soft = after.slice(after.indexOf('uv -= f * texelSize;'), after.indexOf('SHADOWMAP_TYPE_VSM )', after.indexOf('uv -= f')));
  assert.ok(soft.indexOf('else {') < soft.indexOf('mix( mix('), 'the full blend sits behind the question');
  assert.equal(quickShadows('something new'), 'something new');
  useQuickShadows();
  const once = ShaderChunk.shadowmap_pars_fragment;
  useQuickShadows();
  assert.equal(ShaderChunk.shadowmap_pars_fragment, once);
});

// Where a point of the land falls on the shadow map, in points of that map.
function sunny(size, span) {
  const sun = new DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(size, size);
  const world = { sun, sunOffset: 8, baseVSpan: span };
  return { sun, world, at(x, z, thing) {
    World.prototype._aimSun.call(world, x, 0, z);
    sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
    sun.shadow.updateMatrices(sun);
    const p = thing.clone().applyMatrix4(sun.shadow.matrix);
    return [p.x * size, p.y * size, p.z];
  } };
}

test('shadows do not crawl while the view travels: the box moves by whole points', () => {
  for (const [size, span] of [[1024, 13], [2048, 9.7]]) {
    const { at } = sunny(size, span), thing = new Vector3(1.3, .4, -2.1), first = at(0, 0, thing);
    for (let i = 1; i < 60; i++) {
      const now = at(i * .073, i * -.031, thing);
      for (const k of [0, 1]) assert.ok(Math.abs((now[k] - first[k]) - Math.round(now[k] - first[k])) < .01, `${size}: ${now[k] - first[k]}`);
    }
  }
});

test('a shadow starts at the feet: the bias stays small in every box, and all of the land fits in', () => {
  for (const span of [3, 9, 13, 24, 40]) for (const way of [sunWay(0, 'winter'), sunWay(null, 'winter'), sunWay(.5, 'summer'), sunWay(1, 'winter')]) {
    const { sun, world, at } = sunny(1024, span), c = sun.shadow.camera;
    world.sunWay = way;
    for (const [x, z] of [[0, 0], [span * .5, span * .3], [-span * .5, -span * .3]]) {
      const [, , deep] = at(0, 0, new Vector3(x, 0, z));
      assert.ok(deep > 0 && deep < 1, `${span} ${way}: ${deep}`);
    }
    const loose = -sun.shadow.bias * (c.far - c.near);
    assert.ok(loose > .01 && loose < .1, `${span}: ${loose}`);
  }
});

test('the sun goes one way over the sky, low at both ends and higher in summer', () => {
  const tops = {};
  for (const [season, month, date] of [['winter', 11, 28], ['spring', 3, 10], ['summer', 6, 1], ['autumn', 9, 10]]) {
    let last = -Infinity, seen = 0, top = 0;
    for (let min = 0; min < 1440; min++) {
      const course = sunCourse(new Date(2026, month, date, 0, min), { phase: 'auto' });
      if (course === null) continue;
      const [x, y, z] = sunWay(course, season);
      assert.ok(x > last && z > 0, `${season} ${min}: never back, always on the side of the camera`);
      assert.ok(Math.hypot(x, z) / y < 1.45, `${season} ${min}: a shadow stays shorter than one and a half times its thing`);
      last = x; seen++; top = Math.max(top, y);
    }
    assert.ok(seen > 9 * 60, `${season}: ${seen} minutes of sun`);
    tops[season] = top;
  }
  assert.ok(tops.summer > tops.spring && tops.spring > tops.winter);
  assert.equal(sunCourse(new Date(2026, 11, 28, 23), {}), null);
  assert.equal(sunCourse(new Date(2026, 11, 28, 23), { phase: 'day' }), .8);
});
