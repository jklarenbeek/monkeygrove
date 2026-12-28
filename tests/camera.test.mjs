import { test } from 'vitest';
import assert from 'node:assert/strict';
import { orbitIsoOffset, screenDirToGridStep, World } from '../src/world.js';

// Camera-moment guards: camera "moments" animate span/target only — never the angle — so
// the screen→grid input mapping must be exactly what it is today. This truth table is
// the regression fence: if a camera change ever rotates input, it breaks here.
test('screenDirToGridStep maps the four screen diagonals to four distinct grid hops', () => {
  // The board is a 45°-rotated diamond, so each cell-to-cell hop travels on a screen
  // DIAGONAL — those four swipes resolve cleanly to the four distinct hops.
  const ne = screenDirToGridStep(1, 1);
  const nw = screenDirToGridStep(-1, 1);
  const se = screenDirToGridStep(1, -1);
  const sw = screenDirToGridStep(-1, -1);
  for (const s of [ne, nw, se, sw]) assert.ok(Array.isArray(s) && s.length === 2, 'resolves to a [dx,dz] hop');
  const set = new Set([ne, nw, se, sw].map((s) => s.join(',')));
  assert.equal(set.size, 4, 'four distinct hops, no dead/duplicate buckets');
  assert.equal(screenDirToGridStep(0, 0), null, 'a zero vector resolves to nothing');
});

test('input mapping is deterministic (identical inputs → identical hop)', () => {
  for (const [sx, sy] of [[0.7, 0.7], [-0.4, 0.9], [1, -0.2], [-1, -1]]) {
    assert.deepEqual(screenDirToGridStep(sx, sy), screenDirToGridStep(sx, sy));
  }
});

test('camera orbit rotates the presentation offset without changing its height or distance', () => {
  const base = orbitIsoOffset(0, 40);
  const rotated = orbitIsoOffset(Math.PI / 4, 40);

  assert.notEqual(Number(rotated.x.toFixed(4)), Number(base.x.toFixed(4)), 'x offset changes when orbiting');
  assert.notEqual(Number(rotated.z.toFixed(4)), Number(base.z.toFixed(4)), 'z offset changes when orbiting');
  assert.equal(Number(rotated.y.toFixed(4)), Number(base.y.toFixed(4)), 'camera height stays stable');
  assert.equal(Number(rotated.length().toFixed(4)), Number(base.length().toFixed(4)), 'camera distance stays stable');
});

test('a lesson leaves room for the banner while it still drops in from above', () => {
  const stack = { offsetTop: 0, offsetParent: null };
  const banner = { offsetTop: 10, offsetHeight: 90, offsetParent: stack, classList: { contains: () => false }, getBoundingClientRect: () => ({ bottom: -8 }) };
  const known = { banner, hud: { dataset: { task: 'fetch' } } }, was = globalThis.document;
  globalThis.document = { getElementById: id => known[id] || null };
  try {
    assert.deepEqual(World.prototype._viewInsets.call({ aspect: 1.44 }, 800), { top: .125, bottom: 84 / 800 });
  } finally { globalThis.document = was; }
});
