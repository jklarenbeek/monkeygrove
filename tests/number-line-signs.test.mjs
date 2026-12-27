import { test } from 'vitest';
import assert from 'node:assert/strict';
import { LineVerb } from '../src/verbs/LineVerb.js';

// A stand-in for a sprite: only its place and its size matter here.
const sprite = () => {
  const vec = (x, y) => ({ x, y, set(a, b) { this.x = a; this.y = b; }, copy(v) { this.x = v.x; this.y = v.y; } });
  return { position: vec(0, 0), scale: vec(.55, 1.1) };
};
const line = world => {
  const verb = Object.create(LineVerb.prototype);
  Object.assign(verb, { signs: [], ctx: { world, place: { worldPos: (x, _z, lift) => ({ x, y: 1 + lift }) } } });
  return verb;
};

test('signs on the number line stay readable on a small board and keep their foot in place', () => {
  const was = globalThis.window;
  globalThis.window = { innerWidth: 390, innerHeight: 844 };
  try {
    const world = { zoom: 1, baseVSpan: 60 }, verb = line(world), low = sprite(), high = sprite();
    verb._stand(low, { x: 1, z: 0 }, .6, 31);
    verb._stand(high, { x: 2, z: 0 }, .6, 31, 1);
    verb.update();
    const px = 844 / 60;
    assert.ok(Math.abs(low.scale.y * px - 31) < .01);
    assert.ok(Math.abs(low.scale.x / low.scale.y - .5) < 1e-9, 'the shape stays the same');
    assert.ok(Math.abs(low.position.y - low.scale.y / 2 - 1.6) < 1e-9, 'the foot stays above its tile');
    assert.ok(high.position.y - high.scale.y / 2 > low.position.y + low.scale.y / 2, 'the second row is above the first');

    // Close by, a sign keeps its own size.
    world.baseVSpan = 10;
    verb.update();
    assert.equal(low.scale.y, 1.1);
  } finally { globalThis.window = was; }
});
