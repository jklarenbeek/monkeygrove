// @vitest-environment happy-dom
import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Rng } from '../src/rng.js';
import { forecast, seasons, weatherTypes, routine } from '../src/seasons.js';
import { NpcRoutine } from '../src/npc.js';
import { AmbientLife } from '../src/ambient.js';

test('civil three-hour forecast windows survive reload, midnight and the island day boundary', () => {
  for (const month of [0, 2, 9, 11]) for (let d = 1; d <= 31; d++) {
    for (let h = 5; h <= 26; h += 3) {
      const first = new Date(2027, month, d, h);
      const last = new Date(2027, month, d, h + 2, 59, 59);
      assert.equal(forecast(first, 'winter'), forecast(last, 'winter', 'auto'));
      assert.equal(forecast(first, 'summer'), forecast(new Date(+first), 'summer', 'unknown'));
      for (const weather of weatherTypes) assert.equal(forecast(first, 'spring', weather), weather);
    }
  }
});

test('winter brings snow, spring rain, summer clear skies and storms, autumn fog and wind', () => {
  const count = {};
  for (const season of seasons) {
    const n = count[season] = Object.fromEntries(weatherTypes.map(k => [k, 0]));
    for (let h = 5; h < 8765; h += 3) n[forecast(new Date(2027, 0, 1, h), season)]++;
    assert.equal(n.snow === 0, season !== 'winter');
    assert(n.clear > 600 && n.storm > 0 && n.wind > 0 && n.rain > 0 && n.fog > 0);
  }
  assert(count.winter.snow > 800 && count.spring.rain > count.summer.rain);
  assert(count.summer.clear > count.spring.clear && count.summer.storm > count.spring.storm);
  assert(count.autumn.fog > count.winter.fog && count.autumn.wind > count.spring.wind);
});

test('rain sends a villager home only if free, storms shelter animals, clear skies invite insects back', () => {
  const cells = new Map();
  const place = {
    size: { w: 6, d: 6 }, group: new T.Group(), markers: {},
    worldPos: (x, z) => new T.Vector3(x, 0, z),
    cellAt(x, z) {
      const k = x * 10 + z;
      if (!cells.has(k)) cells.set(k, { walk: true, h: 0, ch: '.' });
      return cells.get(k);
    },
  };
  const rng = new Rng('wind');
  const actors = new AmbientLife(place, rng, { bees: 1, butterflies: 1, petCount: 1, pets: ['turtle'] });
  const home = { x: 2, z: 2 }, mesh = new T.Group(), entry = { id: 'bakery' };
  const npc = new NpcRoutine(place, mesh, { home, rng, entry });
  npc._commit(3, 2, 1, 0);
  const tick = (weather) => {
    place.routine = routine(new Date(), { season: 'spring', phase: 'day', weather });
    npc.update(350);
    actors.update(350);
  };
  tick('clear');
  place.cellAt(2, 2).walk = false;
  tick('rain');
  assert.equal(entry.x, 3);
  place.cellAt(2, 2).walk = true;
  tick('rain');
  assert.equal(entry.x, 2);
  assert(!place.cellAt(2, 2).walk && place.cellAt(3, 2).walk);
  tick('storm');
  assert(mesh.rotation.x > 0 && actors.wanderers[0].mesh.rotation.x > 0);
  assert(!actors.bees[0].mesh.visible);
  tick('wind');
  assert(mesh.rotation.z > 0);
  tick('clear');
  assert(actors.bees[0].mesh.visible && mesh.rotation.z === 0);
});
