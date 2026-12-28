import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as T from 'three';
import { mist, wrapped } from '../src/mist.js';
import { palette } from '../src/climate.js';

test('a bank of mist keeps its place on the land while the explorer walks past it', () => {
  for (let middle = -40; middle < 40; middle += .5) {
    const here = wrapped(7, middle);
    assert.ok(here >= -13 && here < 13);
    const land = middle + here;
    assert.ok(Math.abs(((land - 7) / 26) - Math.round((land - 7) / 26)) < 1e-9, 'at 7, or a whole field further');
  }
});

test('mist comes and goes unseen at the edge of the field, and lies under every label', () => {
  const { mesh, update } = mist(), { seen } = mesh.geometry.attributes, m = new T.Matrix4(), at = new T.Vector3();
  const day = palette({ season: 'autumn', phase: 'day', blend: .5, weather: 'fog' });
  let most = 0;
  for (let time = 0; time < 200; time += .7) {
    update(day, time, new T.Vector3(3, 0, -5));
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m);
      at.setFromMatrixPosition(m);
      const far = Math.max(Math.abs(at.x - 3), Math.abs(at.z + 5));
      if (far > 12.9) assert.ok(seen.getX(i) < .03);
      most = Math.max(most, seen.getX(i));
    }
  }
  assert.ok(most > .4 && most <= .601, 'thick enough to see, thin enough to see through');
  assert.ok(mesh.renderOrder < 0);
});
