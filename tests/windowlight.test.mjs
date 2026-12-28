import { test } from 'vitest';
import assert from 'node:assert/strict';
import { windowlight } from '../src/windowlight.js';

const pane = { at: (along, into) => [along, into], wide: 1, low: 1, high: 2, lean: .5 };
const corners = mesh => {
  const { position, color } = mesh.geometry.attributes;
  return Array.from({ length: position.count }, (_, i) => ({ x: position.getX(i), y: position.getY(i), z: position.getZ(i), light: color.getX(i) + color.getY(i) + color.getZ(i) }));
};

test('light falls through a window into the room at every hour, before the letters are drawn', () => {
  for (const phase of ['dawn', 'day', 'dusk', 'night']) {
    const mesh = windowlight([pane], [], phase), all = corners(mesh);
    assert.equal(all.length, 5 * 6, 'four panes on the floor and one beam');
    assert.ok(all.every(p => p.z >= 0 && Number.isFinite(p.light)));
    assert.ok(mesh.renderOrder < 0, 'never over a label');
    assert.equal(mesh.material.depthWrite, false);
  }
});

test('candles burn at dusk and at night only', () => {
  const candle = { x: 0, y: .4, z: 0 };
  assert.equal(corners(windowlight([], [candle], 'day')).length, 0);
  assert.equal(corners(windowlight([], [candle], 'dawn')).length, 0);
  assert.ok(corners(windowlight([], [candle], 'dusk')).length > 0);
  assert.ok(corners(windowlight([], [candle], 'night')).length > 0);
});

test('no light lies beside the floor, and a pool of candlelight fades out before its edge', () => {
  const floor = (x, z) => z < 1.23 && x > -1.03;
  const all = corners(windowlight([pane], [{ x: 0, y: .4, z: 0 }], 'dusk', floor)).filter(p => p.y < .1);
  assert.ok(all.length > 0);
  assert.ok(all.every(p => floor(p.x, p.z)));
  const edge = Math.max(...all.map(p => p.z));
  assert.ok(all.filter(p => Math.abs(p.z - edge) < 1e-6).every(p => p.light === 0));
});
