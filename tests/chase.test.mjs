// @vitest-environment happy-dom
import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Chase } from '../src/chase.js';
import { figure } from '../src/digits.js';
import { drain, useDrain } from '../src/drain.js';
import { audio } from '../src/audio.js';

function title({ sky = 300 } = {}) {
  document.body.innerHTML = '<div class="attract-shell"><div class="attract-top"><h1 class="attract-logo"></h1></div><div class="attract-bottom"></div></div>';
  const size = (el, values) => { for (const [k, v] of Object.entries(values)) Object.defineProperty(el, k, { value: v, configurable: true }); };
  size(document.querySelector('.attract-logo'), { offsetTop: 0, offsetHeight: 52 });
  size(document.querySelector('.attract-bottom'), { offsetTop: 108 + sky });
  size(HTMLElement.prototype, { clientWidth: 800, clientHeight: 640 });
  const camera = new THREE.PerspectiveCamera(50, 800 / 640, .06, 420);
  camera.position.set(0, 6.6, 0); camera.lookAt(0, 2, 10); camera.updateMatrixWorld();
  const flight = { u: 0, place: { group: new THREE.Group() }, bird: new THREE.Group(), along: (u, reach, way) => way.set(0, 0, 1) };
  flight.bird.position.set(0, 6, 0);
  const game = { mode: 'title', world: { flight, camera }, particles: { emit: vi.fn() } };
  const chase = new Chase(game, flight);
  return { game, flight, chase, run(seconds, each) { for (let i = 0; i < seconds * 60; i++) { chase.update(1000 / 60); each?.(); } } };
}
vi.spyOn(audio, 'init').mockImplementation(() => {});
afterEach(() => { drain.value.w = 0; document.body.innerHTML = ''; });
const buttons = () => [...document.querySelectorAll('.chase button')];

test('every number is made of blocks, and ten needs two figures', () => {
  for (let n = 1; n <= 10; n++) {
    const { layers } = figure(n);
    assert.equal(layers.length, 5);
    assert.equal(layers[0][0].length, n === 10 ? 7 : 3);
    assert.ok(layers.flat().join('').match(/[YO]/g).length > 12);
  }
});

test('the king comes, the land turns grey, and numbers fall in the free part of the picture', () => {
  const { chase, run } = title();
  run(1); assert.equal(chase.king.visible, false); assert.equal(drain.value.w, 0);
  let most = 0;
  run(12, () => {
    most = Math.max(most, chase.loose.length);
    for (const b of buttons()) if (!b.hidden && b.style.transform) {
      const [, x, y] = b.style.transform.match(/translate\(([-\d.]+)px, ?([-\d.]+)px\)/).map(Number);
      assert.ok(x > 0 && x < 800 && y > 100 && y < 400, `${x} ${y}`);
    }
  });
  assert.equal(chase.king.visible, true);
  assert.ok(drain.value.w > .8);
  assert.ok(most >= 2 && most <= 3);
});

test('a number that nobody takes falls again later, and all ten bring the colours back', () => {
  const { chase, game, run } = title();
  run(6); const first = chase.loose[0].n;
  run(8); assert.ok(chase.back.size === 0 && !document.querySelector('.back'));
  const wide = drain.value.z, seen = new Set();
  for (let i = 0; i < 40 && chase.back.size < 10; i++) { run(2.5, () => chase.loose.forEach(it => seen.add(it.n))); buttons().filter(b => !b.hidden).forEach(b => b.click()); }
  assert.ok(seen.has(first));
  assert.equal(document.querySelectorAll('.chase-row .back').length, 10);
  assert.ok(drain.value.z < wide && game.particles.emit.mock.calls.length === 10);
  run(8);
  assert.equal(chase.king.visible, false);
  assert.ok(drain.value.w < .01);
  assert.equal(buttons().length, 0);
});

test('a tap on a number never starts the game, and Play leaves no grey land and no buttons behind', () => {
  const { game, run } = title(), started = vi.fn();
  document.querySelector('.attract-shell').addEventListener('click', started);
  run(6); buttons()[0].click();
  assert.equal(started.mock.calls.length, 0);
  game.mode = 'hub'; run(.1);
  assert.equal(drain.value.w, 0);
  assert.equal(document.querySelector('.chase, .chase-row'), null);
});

test('without room between the name and Play there is no chase, and it does not flicker', () => {
  const { chase, run } = title({ sky: 60 });
  run(8, () => assert.equal(chase.row.hidden, true));
  assert.equal(chase.king.visible, false); assert.equal(buttons().length, 0); assert.ok(drain.value.w < .01);
});

test('one drawing of the page after another keeps what was caught', () => {
  const { chase, run } = title();
  run(6); buttons()[0].click();
  document.querySelector('.chase').remove(); document.querySelector('.chase-row').remove();
  run(.1);
  assert.equal(document.querySelectorAll('.chase-row .back').length, 1);
  assert.equal(chase.back.size, 1);
});

test('the shader part fits this three.js, and asking twice changes nothing', () => {
  useDrain(); const { ShaderChunk, ShaderLib } = THREE, before = ShaderChunk.project_vertex;
  useDrain();
  assert.equal(ShaderChunk.project_vertex, before);
  assert.equal(ShaderLib.lambert.uniforms.uDrain, drain);
  assert.equal(THREE.UniformsUtils.clone(ShaderLib.lambert.uniforms).uDrain.value, drain.value, 'one value for all');
  for (const part of ['color_pars_vertex', 'project_vertex', 'color_pars_fragment', 'opaque_fragment']) assert.ok(ShaderLib.lambert[part.includes('fragment') ? 'fragmentShader' : 'vertexShader'].includes(`#include <${part}>`));
});

test('behind the settings there is no grey, no king and no number, and back on the title they go on', () => {
  const { chase, run } = title(), shell = () => document.querySelector('.attract-shell');
  run(6); buttons()[0].click();
  const page = document.body.innerHTML; document.body.innerHTML = '<div>settings</div>';
  run(3);
  assert.equal(chase.king.visible, false); assert.ok(drain.value.w < .01);
  assert.ok(chase.loose.every(it => !it.mesh.visible));
  document.body.innerHTML = page; document.querySelectorAll('.chase, .chase-row').forEach(e => e.remove());
  Object.defineProperty(shell().querySelector('.attract-logo'), 'offsetHeight', { value: 52 });
  Object.defineProperty(shell().querySelector('.attract-bottom'), 'offsetTop', { value: 408 });
  run(3);
  assert.equal(chase.king.visible, true); assert.ok(drain.value.w > .8); assert.equal(chase.back.size, 1);
});
