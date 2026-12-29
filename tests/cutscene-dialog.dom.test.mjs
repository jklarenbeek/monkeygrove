// @vitest-environment happy-dom
// The cutscene dialog bar: tap-anywhere paging, the arm delay that protects a
// fresh page from a stale double-tap, Skip/Escape, and screen-reader mirroring.
import { beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import {
  openCutsceneUi, showCutscenePage, advancePage, closeCutsceneUi, cutsceneUiOpen,
} from '../src/cutscene/dialog.js';

beforeEach(() => {
  closeCutsceneUi();
  document.body.innerHTML = '<div id="ui"></div><div id="sr-announce"></div>';
});

test('open builds the overlay once, labels Skip, and close hides it again', () => {
  openCutsceneUi({ onSkip: () => {} });
  const root = document.getElementById('cutscene-ui');
  assert.ok(root, 'overlay exists');
  assert.equal(root.classList.contains('hidden'), false);
  assert.match(document.getElementById('cutscene-skip').textContent, /Skip/);
  assert.equal(cutsceneUiOpen(), true);

  openCutsceneUi({ onSkip: () => {} }); // idempotent — still exactly one overlay
  assert.equal(document.querySelectorAll('#cutscene-ui').length, 1);

  closeCutsceneUi();
  assert.equal(root.classList.contains('hidden'), true);
  assert.equal(cutsceneUiOpen(), false);
});

test('a page shows name/face/text, mirrors to the screen reader, and resolves on advance', async () => {
  openCutsceneUi({ onSkip: () => {} });
  const page = showCutscenePage({ name: 'Mimi', html: 'The <b>Crab King</b> pinched…', face: '🐒', armMs: 0 });
  assert.equal(document.getElementById('cutscene-face').textContent, '🐒');
  assert.equal(document.getElementById('cutscene-name').textContent, 'Mimi');
  assert.match(document.getElementById('cutscene-text').innerHTML, /<b>Crab King<\/b>/);
  assert.match(document.getElementById('sr-announce').textContent, /Mimi: The Crab King pinched/);
  assert.equal(document.getElementById('cutscene-dialog').classList.contains('hidden'), false);

  advancePage();
  await page; // resolved — the scene may flow on
  closeCutsceneUi();
});

test('narrator pages hide the name line', () => {
  openCutsceneUi({ onSkip: () => {} });
  showCutscenePage({ html: 'Two big pincers glint…', face: '👀', armMs: 0 });
  assert.equal(document.getElementById('cutscene-name').classList.contains('hidden'), true);
  closeCutsceneUi();
});

test('the arm delay swallows a tap that lands right after the page appears', async () => {
  openCutsceneUi({ onSkip: () => {} });
  let resolved = false;
  const page = showCutscenePage({ html: 'page', armMs: 60_000 }).then(() => { resolved = true; });
  advancePage(); // too early — ignored
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(resolved, false, 'early tap ignored');
  closeCutsceneUi();
  void page;
});

test('Escape and the Skip button both fire onSkip', () => {
  let skips = 0;
  openCutsceneUi({ onSkip: () => { skips++; } });
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  document.getElementById('cutscene-skip').click();
  assert.equal(skips, 2);
  closeCutsceneUi();
  // once closed, keys are unbound
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  assert.equal(skips, 2);
});

test('Space/Enter advance the open page like a tap', async () => {
  openCutsceneUi({ onSkip: () => {} });
  const page = showCutscenePage({ html: 'page', armMs: 0 });
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
  await page;
  closeCutsceneUi();
});

test('a tap first brings words into view that are still out of sight, and turns the page after the last', async () => {
  openCutsceneUi({ onSkip: () => {} });
  let turned = false;
  const page = showCutscenePage({ html: 'a long page in very large letters', armMs: 0 }).then(() => { turned = true; });
  const bar = document.getElementById('cutscene-dialog');
  let top = 0;
  Object.defineProperties(bar, { scrollHeight: { value: 420 }, clientHeight: { value: 200 }, scrollTop: { get: () => top, set: v => { top = Math.min(220, v); } } });
  const seen = [];
  for (let taps = 0; taps < 9 && !turned; taps++) { advancePage(); await Promise.resolve(); await Promise.resolve(); seen.push(top); }
  await page;
  assert.deepEqual(seen, [150, 220, 220], 'nothing is skipped, the third tap turns the page');
  closeCutsceneUi();
});

test('a hand shows that the story waits for a tap: soon the first time, later once a page has been turned', async () => {
  vi.resetModules();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    const ui = await import('../src/cutscene/dialog.js'), hand = () => !document.getElementById('cutscene-hand').classList.contains('hidden');
    ui.openCutsceneUi({ onSkip: () => {} });
    ui.showCutscenePage({ html: 'one', armMs: 0 });
    assert.equal(hand(), false);
    vi.advanceTimersByTime(ui.HAND_MS.first);
    assert.equal(hand(), true);
    ui.advancePage();
    assert.equal(hand(), false);
    vi.advanceTimersByTime(60000);
    assert.equal(hand(), false, 'not between two pages');
    ui.showCutscenePage({ html: 'two', armMs: 0 });
    vi.advanceTimersByTime(ui.HAND_MS.later - 1);
    assert.equal(hand(), false, 'who reads slowly is left alone');
    vi.advanceTimersByTime(1);
    assert.equal(hand(), true);
    ui.closeCutsceneUi();
    assert.equal(hand(), false);
  } finally { vi.useRealTimers(); }
});

test('Enter on a chosen button is for that button, and anywhere else it turns the page', async () => {
  openCutsceneUi({ onSkip: () => {} });
  let turned = false;
  const page = showCutscenePage({ html: 'Hello', armMs: 0 }).then(() => { turned = true; });
  const press = (target, more) => {
    const e = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...more });
    target.dispatchEvent(e);
    return e.defaultPrevented;
  };
  const skip = document.getElementById('cutscene-skip');
  assert.equal(press(skip), false, 'the browser may press the button');
  assert.equal(press(skip, { repeat: true }), true, 'a held key presses it once');
  await Promise.resolve();
  assert.equal(turned, false);
  assert.equal(press(document.body), true);
  await page;
  assert.equal(turned, true);
});
