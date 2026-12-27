// @vitest-environment happy-dom
import { afterEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { Houses } from '../src/houses/houses.js';

afterEach(() => { document.body.innerHTML = ''; });

test('beside a panel the camera looks at the table and the friend, and afterwards at the whole room again', () => {
  const stage = {}, mesh = {}, world = { cover: { right: 0, bottom: 0 }, uncover(right, bottom) { this.cover = { right, bottom }; } };
  const scene = Object.assign(Object.create(Houses.prototype), { game: { world, place: { stage }, player: { mesh } }, club: null });
  scene.frame(16);
  assert.deepEqual([world.followObj, world.followMode], [mesh, 'zoomed']);
  document.body.innerHTML = '<div class="hs-panel"></div>';
  document.querySelector('.hs-panel').getBoundingClientRect = () => ({ left: innerWidth * .46, top: 80 });
  for (let i = 0; i < 200; i++) scene.frame(16);
  assert.deepEqual([world.followObj, world.followMode], [stage, 'always']);
  assert.ok(Math.abs(world.cover.right - .54) < .01 && world.cover.bottom === 0);
  document.body.innerHTML = '';
  for (let i = 0; i < 200; i++) scene.frame(16);
  assert.deepEqual([world.followObj, world.followMode], [mesh, 'zoomed']);
  assert.ok(world.cover.right < .01);
});
