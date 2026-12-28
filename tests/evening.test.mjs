import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { palette, warmEvening } from '../src/climate.js';
import { afterRain, forecast } from '../src/seasons.js';
import { createWaterSurface } from '../src/water.js';
import { attachLamps, findGlass, litTiles } from '../src/lamps.js';
import { buildVoxelMesh, folkLight, voxelMaterial, warmth } from '../src/voxel.js';
import { makeCharacter } from '../src/entities.js';
import { PROPS } from '../src/models/props.js';

const at = (phase, weather = 'clear') => palette({ season: 'winter', phase, weather, blend: .5 });

test('the lamps burn every night, whatever the weather', () => {
  for (const weather of ['clear', 'rain', 'snow', 'wind', 'fog', 'storm']) {
    assert.equal(at('night', weather).lamp, 1, weather);
    assert.ok(at('night', weather).night > .6, weather);
  }
  assert.ok(at('night', 'snow').stars < .5, 'clouds still hide the stars');
});

test('a clear day needs no lamps, a grey day does', () => {
  assert.equal(at('day').lamp, 0);
  assert.equal(at('day').night, 0);
  assert.ok(at('day', 'storm').lamp > 0);
  assert.ok(at('dusk').lamp > at('dawn').lamp);
});

test('only glass lights up, just in front of the wall', () => {
  const root = new THREE.Group();
  const house = buildVoxelMesh(PROPS.bakeryBuilding, { cacheKey: 'prop:bakeryBuilding' });
  root.add(house, buildVoxelMesh(PROPS.basket, { cacheKey: 'prop:basket' }));
  const { position, doorways } = findGlass(root);
  // Four panes in the shop front and four above. The outer panes of the shop front also show at the side.
  assert.equal(position.length, 10 * 2 * 3 * 3);
  assert.equal(doorways.length, 1);
  const front = new THREE.Box3().setFromObject(house).max.z;
  assert.ok(Math.max(...position.filter((_, i) => i % 3 === 2)) - front < .01);
  assert.ok(doorways[0].z > front - 1);
});

test('a low sun and the moon lay a path of light on the sea, a high sun and clouds do not', () => {
  const bright = p => p.glint.r + p.glint.g + p.glint.b;
  for (const phase of ['dawn', 'dusk', 'night']) assert.ok(bright(at(phase)) > .5, phase);
  assert.equal(bright(at('day')), 0);
  assert.ok(bright(at('dusk', 'storm')) < bright(at('dusk')) * .25);
  assert.ok(at('dusk').glint.r > at('dusk').glint.b * 1.5, 'golden in the evening');
  assert.ok(at('night').glint.b > at('night').glint.r, 'silver at night');
});

test('the sun stands low in the morning and the evening, and clouds hide it', () => {
  assert.equal(at('day').low, 0);
  assert.equal(at('night').low, 0);
  for (const phase of ['dawn', 'dusk']) {
    assert.equal(at(phase).low, 1, phase);
    assert.ok(at(phase, 'snow').low < 1, phase);
  }
});

// A strip of ten green tiles with one lamp on the third.
function strip() {
  const floor = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), 10);
  const floorList = Array.from({ length: 10 }, (_, x) => ({ x, z: 0, c: { instanceId: x } }));
  for (let x = 0; x < 10; x++) floor.setColorAt(x, new THREE.Color(0x6fae4a));
  const lamp = new THREE.Group();
  lamp.position.set(2, 0, 0);
  lamp.lights = [new THREE.Vector3()];
  const group = new THREE.Group();
  group.add(lamp);
  const world = { sun: new THREE.DirectionalLight(0x8fb0ff, 1.4), hemi: new THREE.HemisphereLight(0x88aaff, 0xffffff, 1.2) };
  return { floor, floorList, group, world, lamp: 0, worldPos: (x, z) => new THREE.Vector3(x, 0, z) };
}

test('light falls on the tiles near a lamp only', () => {
  const lit = new Map(litTiles(strip(), [new THREE.Vector3(2, 0, 0)]));
  assert.equal(lit.get(2), 1);
  assert.ok(lit.get(1) < 1 && lit.get(1) > lit.get(0));
  assert.equal(lit.has(5), false);
});

test('every lamp counts for every tile in its reach, also across the squares it is sorted in', () => {
  const lamps = Array.from({ length: 60 }, (_, i) => new THREE.Vector3(i * 7.3 % 24 - 12, 0, i * 3.9 % 18 - 9));
  const floorList = Array.from({ length: 520 }, (_, i) => ({ x: i % 26 - 13, z: Math.floor(i / 26) - 10, c: { instanceId: i } }));
  const lit = new Map(litTiles({ floorList, worldPos: (x, z) => ({ x, z }) }, lamps));
  for (const { x, z, c } of floorList) {
    const sum = lamps.reduce((n, p) => n + Math.max(0, 1 - Math.hypot(p.x - x, p.z - z) / 2.5) ** 1.3, 0);
    assert.ok(Math.abs((lit.get(c.instanceId) || 0) - (sum > .03 ? Math.min(1, sum) : 0)) < 1e-9, `${x},${z}`);
  }
});

test('at dusk a slow device paints warm tiles, and in the morning they have their own colour again', () => {
  const place = strip(), { sun, hemi } = place.world;
  const lamps = attachLamps(place), colour = i => new THREE.Color().fromArray(place.floor.instanceColor.array, i * 3);
  const day = colour(2);
  // What the eye sees: the paint times the light of the hour.
  const seen = i => colour(i).multiply(hemi.color.clone().multiplyScalar(hemi.intensity).add(sun.color.clone().multiplyScalar(sun.intensity)));
  const grass = seen(8);
  place.lamp = 1;
  lamps.update(16);
  assert.ok(seen(2).r > seen(2).g && seen(2).g > seen(2).b, 'warm, even under a blue moon');
  assert.deepEqual(seen(8), grass, 'far from the lamp nothing changes');
  // A flower blooms at night: the floor is coloured anew, and the light stays.
  place.floor.setColorAt(2, new THREE.Color(0x9ad06a));
  place.relight();
  assert.ok(seen(2).r > seen(2).g);
  place.floor.setColorAt(2, day);
  place.relight();
  place.lamp = 0;
  lamps.update(16);
  const back = colour(2);
  for (const c of ['r', 'g', 'b']) assert.ok(Math.abs(back[c] - day[c]) < 1e-5, c);
});

test('northern lights belong to clear winter nights', () => {
  const lights = look => palette({ blend: .5, weather: 'clear', ...look }).aurora;
  assert.ok(lights({ season: 'winter', phase: 'night' }) > .9);
  assert.equal(lights({ season: 'winter', phase: 'day' }), 0);
  assert.equal(lights({ season: 'winter', phase: 'night', weather: 'storm' }) < .5, true);
  for (const season of ['spring', 'summer', 'autumn']) assert.equal(lights({ season, phase: 'night' }), 0);
  // The sea takes them over, and a painted sea is left alone.
  const place = { size: { w: 4, d: 4 }, cellAt: () => null }, size = place.size;
  const sea = createWaterSurface(place, { size, quality: 'still' });
  sea.setNight(1, .4);
  assert.equal(sea.surface.material.uniforms.uAurora.value, .4);
  assert.doesNotThrow(() => createWaterSurface(place, { size, quality: 'flat' }).setNight(1, .4));
});

test('a rainbow stands in the sky when the sun returns after rain, and never by night', () => {
  let found = 0;
  for (let hour = 0; hour < 24 * 60; hour += 3) {
    const now = new Date(2027, 3, 1, 6 + hour), before = new Date(2027, 3, 1, 3 + hour);
    const washed = afterRain(now, 'spring');
    if (washed) found++;
    assert.equal(washed, ['clear', 'wind'].includes(forecast(now, 'spring')) && ['rain', 'storm'].includes(forecast(before, 'spring')));
    assert.equal(afterRain(now, 'spring', 'clear'), false, 'a chosen weather has no past');
  }
  assert.ok(found > 20, String(found));
  const bow = (phase, blend = .5, weather = 'clear') => palette({ season: 'spring', phase, blend, weather, washed: true }).rainbow;
  assert.equal(bow('day'), 1);
  assert.equal(bow('night'), 0);
  assert.equal(bow('dusk'), 0);
  assert.equal(bow('dusk', 0), 1, 'it fades, it does not jump');
  assert.equal(bow('day', .5, 'rain'), 0);
  assert.equal(palette({ season: 'spring', phase: 'day', blend: .5 }).rainbow, 0);
});

test('in blue light everybody keeps their own warm colour, by day nothing changes', () => {
  const lights = (sun, hemi) => ({ sun: new THREE.DirectionalLight(sun, 1.4), hemi: new THREE.HemisphereLight(hemi, 0xffffff, 1.2) });
  const moonlight = lights(0x8fb0ff, 0x5a78d8), warm = warmth(moonlight, 1, new THREE.Color());
  assert.ok(warm.r > warm.g && warm.g > warm.b && warm.r <= 2.4 * 1.2 + 1e-9);
  assert.deepEqual(warmth(moonlight, 0, new THREE.Color()).toArray(), [1, 1, 1]);
  const sunset = warmth(lights(0xff9a50, 0xffc890), 1, new THREE.Color());
  assert.ok(sunset.r === sunset.g && sunset.g === sunset.b, 'golden light needs no help');
  const pal = makeCharacter({ palette: { a: '#8a5530' }, layers: [['a']] }, .5).children[0];
  assert.equal(pal.material.color, folkLight);
  assert.notEqual(pal.material, voxelMaterial());
  assert.deepEqual(folkLight.toArray(), [1, 1, 1], 'plain for every other scene');
});

test('the sand of a lesson stays warm at night, and by day nothing changes', () => {
  const p = palette({ season: 'summer', phase: 'night', blend: .5 }), sand = new THREE.Color(0xe8c690);
  const world = night => { const w = { sun: { color: p.sun.clone() }, hemi: { color: p.fill.clone() } }; warmEvening(w, night); return w; };
  const seen = ({ sun, hemi }) => sun.color.clone().add(hemi.color).multiply(sand);
  const before = seen(world(0)), after = seen(world(1));
  assert.ok(before.r < before.g, 'moonlight alone turns sand green');
  assert.ok(after.r > after.g && after.g > after.b);
  assert.ok(world(0).sun.color.equals(p.sun));
});
