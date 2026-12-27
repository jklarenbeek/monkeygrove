import { test } from 'vitest';
import assert from 'node:assert/strict';
import { Signs } from '../src/verbs/signs.js';

// A stand-in for a sprite: only its place and its size matter here.
const sprite = () => {
  const vec = (x, y) => ({ x, y, set(a, b) { this.x = a; this.y = b; }, copy(v) { this.x = v.x; this.y = v.y; } });
  return { position: vec(0, 0), scale: vec(.55, 1.1) };
};
test('signs in a chamber stay readable on a small board and keep their foot in place', () => {
  const was = globalThis.window;
  globalThis.window = { innerWidth: 390, innerHeight: 844 };
  try {
    const world = { zoom: 1, baseVSpan: 60 }, signs = new Signs({ worldPos: (x, _z, lift = 0) => ({ x, y: 1 + lift }) });
    const low = sprite(), high = sprite(), aside = sprite();
    signs.stand(low, { x: 1, z: 0 }, .6, 31);
    signs.stand(high, { x: 2, z: 0 }, .6, 31, { row: 1 });
    signs.stand(aside, { x: 3, z: 0 }, .6, 31, { aside: 1 });
    signs.update(world);
    const px = 844 / 60;
    assert.ok(Math.abs(low.scale.y * px - 31) < .01);
    assert.ok(Math.abs(low.scale.x / low.scale.y - .5) < 1e-9, 'the shape stays the same');
    assert.ok(Math.abs(low.position.y - low.scale.y / 2 - 1.6) < 1e-9, 'the foot stays above its tile');
    assert.ok(high.position.y - high.scale.y / 2 > low.position.y + low.scale.y / 2, 'the second row is above the first');
    assert.equal(aside.position.x, 4);

    // Close by, a sign keeps its own size.
    world.baseVSpan = 10;
    signs.update(world);
    assert.equal(low.scale.y, 1.1);
    assert.equal(aside.position.x, 3);

    signs.drop([low]);
    assert.equal(signs.list.length, 2);
  } finally { globalThis.window = was; }
});
