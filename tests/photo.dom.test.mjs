// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { PerspectiveCamera } from 'three';
import { setLang } from '../src/i18n.js';
import { createProfile, loadSave } from '../src/state.js';
import { camera, drawCard, snap } from '../src/photo.js';

const q = selector => document.querySelector(selector);
let g;

beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = '<div id="hud"></div><div id="screens"></div>';
  document.body.className = '';
  localStorage.clear();
  loadSave();
  setLang('en');
  createProfile('Noor <b>', { lang: 'en' });
  const world = { zoom: 1.2, camera: new PerspectiveCamera(), setZoom(z) { world.zoom = z; } };
  g = { mode: 'hub', transitioning: false, place: {}, input: { userZoom: 1.2 }, world, player: { mesh: { rotation: { y: 0 } }, facing: 0 } };
});
afterEach(() => vi.useRealTimers());

test('the camera opens once, only on the island, and gives the view back', () => {
  g.mode = 'chamber';
  camera(g);
  assert.equal(q('#camera'), null);
  g.mode = 'hub';
  camera(g);
  camera(g);
  assert.equal(document.querySelectorAll('#camera').length, 1);
  assert.ok(document.body.classList.contains('photographing'));
  g.world.zoom = g.input.userZoom = 3.4; // two fingers
  q('#ph-close').click();
  assert.equal(q('#camera'), null);
  assert.ok(!document.body.classList.contains('photographing'));
  assert.deepEqual([g.world.zoom, g.input.userZoom], [1.2, 1.2]);
});

test('a lesson, another island or a page puts the camera away', () => {
  const leave = [() => { g.mode = 'chamber'; }, () => { g.place = {}; }, () => { g.transitioning = true; },
    () => { q('#screens').innerHTML = '<div class="screen"></div>'; }];
  for (const go of leave) {
    g.mode = 'hub'; g.transitioning = false; q('#screens').innerHTML = '';
    camera(g);
    assert.ok(q('#camera'));
    go();
    vi.advanceTimersByTime(250);
    assert.equal(q('#camera'), null);
  }
});

test('Escape goes back one step', () => {
  camera(g);
  const press = () => dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
  q('#camera').classList.add('done');
  press();
  assert.ok(q('#camera') && !q('#camera').classList.contains('done'));
  press();
  assert.equal(q('#camera'), null);
});

test('the photo is read in the same step as it is drawn, and the card carries no name', () => {
  const steps = [], words = [];
  const pen = new Proxy({}, { get: (_, key) => (...args) => { steps.push(key); if (key === 'fillText') words.push(args[0]); }, set: () => true });
  const make = document.createElement.bind(document);
  vi.spyOn(document, 'createElement').mockImplementation(tag => tag === 'canvas' ? { getContext: () => pen } : make(tag));
  const world = { update: ms => steps.push('update ' + ms), renderer: { domElement: { width: 800, getBoundingClientRect: () => ({ left: 0, top: 0, width: 400 }) } } };
  const shot = snap(world, { left: 10, top: 20, width: 300, height: 360 });
  assert.deepEqual(steps, ['update 0', 'drawImage']);
  assert.equal(shot.height, Math.round(shot.width * 1.2));
  drawCard(shot, { paper: '#fff', ink: '#000', signs: ['⭐'] }, [], 'sans-serif');
  vi.restoreAllMocks();
  assert.deepEqual(words, ['Monkey Grove', '⭐']);
});
