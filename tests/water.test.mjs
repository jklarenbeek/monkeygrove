import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createWaterSurface, WATER_TINT } from '../src/water.js';

function fakePlace(w, d) {
  const cells = Array.from({ length: d }, () => Array.from({ length: w }, () => ({ h: 0, walk: true, ch: '.' })));
  return {
    size: { w, d },
    cellAt: (x, z) => (x < 0 || z < 0 || x >= w || z >= d) ? null : cells[z][x],
    worldPos: (x, z) => new THREE.Vector3(x - w / 2 + 0.5, 0, z - d / 2 + 0.5),
  };
}

function stubCanvas() {
  globalThis.document = {
    createElement: () => ({
      width: 0, height: 0,
      getContext: () => ({
        clearRect() {}, beginPath() {}, moveTo() {}, bezierCurveTo() {}, stroke() {},
        fillRect() {}, fill() {}, set strokeStyle(v) {}, set lineWidth(v) {}, set fillStyle(v) {},
        createRadialGradient: () => ({ addColorStop() {} }),
      }),
    }),
  };
}

// The lazy water chunk can take more than 50 timer turns during a parallel
// run. Wait for the import itself and still assert that it installed the FX.
async function waitForWaterFx(water) {
  await vi.dynamicImportSettled();
  water.update(16);
}

test('flat water is one painted picture: bright at the shore, deep far out, without light or blending', () => {
  const place = fakePlace(8, 8);
  const water = createWaterSurface(place, { size: place.size, quality: 'flat', theme: 'tide' });
  const meshes = water.group.children.filter((o) => o.isMesh);
  assert.equal(meshes.length, 1);
  const { map, transparent, isMeshBasicMaterial } = water.surface.material;
  assert.ok(isMeshBasicMaterial && !transparent);
  const { data, width } = map.image, at = (x, z) => [...data.slice((z * width + x) * 4, (z * width + x) * 4 + 3)];
  const hex = ([r, g, b]) => (r << 16) + (g << 8) + b;
  assert.equal(hex(at(0, 0)), WATER_TINT.tide.deep, 'open sea in the corner');
  assert.ok(at(width / 2, width / 2)[0] > 180, 'foam where the water meets the land');
  // Beyond the picture the corner goes on, so nobody sees an edge.
  const uv = water.surface.geometry.attributes.uv.array;
  assert.ok(Math.min(...uv) < 0 && Math.max(...uv) > 1);
  water.setMood({ r: .5, g: .6, b: .7 });
  assert.equal(water.surface.material.color.b, .7, 'the evening colours the whole sea');
});

test('flat water bobs gently and exposes the helper contract', () => {
  const place = fakePlace(8, 8);
  const water = createWaterSurface(place, { size: place.size, quality: 'flat' });
  const y0 = water.surface.position.y;
  water.update(500);
  assert.notEqual(water.surface.position.y, y0, 'the surface bobs');
  for (const fn of ['update', 'dispose', 'setMood', 'spawnFishShadow', 'spawnBubble', 'spawnSparkle']) {
    assert.equal(typeof water[fn], 'function', `exposes ${fn}`);
  }
});

test('flat water spawns nothing (hooks are no-ops without the animated tier)', () => {
  const place = fakePlace(8, 8);
  const water = createWaterSurface(place, { size: place.size, quality: 'flat' });
  const before = water.group.children.length;
  water.spawnFishShadow({ x: 0, z: 0 });
  water.spawnBubble({ x: 0, z: 0 });
  water.spawnShoreRipple({ x: 0, z: 0 });
  assert.equal(water.lifeAnchors.length, 0, 'flat water has no active water-life anchors');
  assert.equal(water.group.children.length, before, 'no spawns on flat water');
});

test('animated water is ONE shader plane with a baked shore-distance field', () => {
  const place = fakePlace(8, 8);
  const water = createWaterSurface(place, { size: place.size, quality: 'animated', theme: 'tide' });
  const meshes = water.group.children.filter((o) => o.isMesh);
  assert.equal(meshes.length, 1, 'a single shader surface, no overlay stack');
  const mat = water.surface.material;
  assert.ok(mat.isShaderMaterial, 'the surface is a custom shader');
  const shore = mat.uniforms.uShore.value;
  assert.ok(shore?.isDataTexture, 'the shore-distance field is a baked data texture');
  // the field must be 0-ish under the island and rise toward open water
  const { data, width, height } = shore.image;
  const at = (u, v) => data[Math.floor(v * height) * width + Math.floor(u * width)];
  assert.ok(at(0.5, 0.5) < 16, 'center of the island reads as land');
  assert.ok(at(0.02, 0.02) > 128, 'far open water reads as deep');
  assert.equal(
    mat.uniforms.uShallow.value.getHex(),
    new THREE.Color(WATER_TINT.tide.shallow).getHex(),
    'the theme tint colors the shader',
  );
});

test('the water clock is global: a rebuilt surface resumes the same phase (no reset)', () => {
  const place = fakePlace(6, 6);
  const a = createWaterSurface(place, { size: place.size, quality: 'animated' });
  a.update(16);
  const b = createWaterSurface(place, { size: place.size, quality: 'animated' });
  b.update(16);
  const ta = a.surface.material.uniforms.uTime.value;
  const tb = b.surface.material.uniforms.uTime.value;
  assert.ok(tb >= ta, 'time never runs backwards across scene rebuilds');
  assert.ok(Math.abs(tb - ta) < 0.5, 'both surfaces read the same session clock');
});

test('animated water exposes safe shoreline anchors for ambient life', async () => {
  const prevDoc = globalThis.document;
  stubCanvas();
  try {
    const place = fakePlace(6, 6);
    const water = createWaterSurface(place, { size: place.size, quality: 'animated', theme: 'hub' });
    await waitForWaterFx(water);
    assert.ok(water.lifeAnchors.length > 0, 'shoreline anchors are exposed');
    assert.ok(water.lifeAnchors.every((a) => Number.isFinite(a.x) && Number.isFinite(a.z)), 'anchors have world positions');
    assert.ok(water.lifeAnchors.every((a) => Number.isFinite(a.outX) && Number.isFinite(a.outZ)), 'anchors include outward water direction');
    assert.ok(water.lifeAnchors.every((a) => a.kind === 'shore'), 'anchors are typed');
    water.spawnBubble(water.lifeAnchors[0]);
    assert.equal(water.group.children.at(-1).geometry.type, 'BoxGeometry');
    water.dispose();
  } finally {
    if (prevDoc === undefined) delete globalThis.document; else globalThis.document = prevDoc;
  }
});

test('animated water can spawn shoreline ripples and dispose them', async () => {
  const prevDoc = globalThis.document;
  stubCanvas();
  try {
    const place = fakePlace(6, 6);
    const water = createWaterSurface(place, { size: place.size, quality: 'animated', theme: 'hub' });
    await waitForWaterFx(water);
    const before = water.group.children.length;
    water.spawnShoreRipple(water.lifeAnchors[0]);
    assert.ok(water.group.children.length > before, 'a local shoreline ripple was added');
    water.dispose();
    assert.equal(water.group.children.length, before, 'dispose clears active water moments');
  } finally {
    if (prevDoc === undefined) delete globalThis.document; else globalThis.document = prevDoc;
  }
});

test('animated water reacts to world events with local ripples', async () => {
  const prevDoc = globalThis.document;
  stubCanvas();
  try {
    const place = fakePlace(6, 6);
    const water = createWaterSurface(place, { size: place.size, quality: 'animated', theme: 'hub' });
    await waitForWaterFx(water);
    const before = water.group.children.length;
    water.react('correct-answer', { position: { x: 0, z: 0 } });
    assert.ok(water.group.children.length > before, 'correct-answer creates a local water response');
  } finally {
    if (prevDoc === undefined) delete globalThis.document; else globalThis.document = prevDoc;
  }
});

test('water-life sprite moments are loaded through a lazy chunk', () => {
  const src = readFileSync(new URL('../src/water.js', import.meta.url), 'utf8');
  assert.match(src, /import\(['"]\.\/waterfx\.js['"]\)/, 'water.js dynamically imports waterfx');
  assert.doesNotMatch(src, /from ['"]\.\/waterfx\.js['"]/, 'waterfx must not be statically imported');
});
