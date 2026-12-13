// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { play } from '../src/splash/splash.js';
import { createProfile, selectProfile, settings, persistNow } from '../src/state.js';
import { closeScreen } from '../src/screens/core.js';

const el = selector => document.querySelector(selector);
const tap = selector => el(selector).click();
const key = k => el('.sp-screen').dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
function game(group) {
  const profile = createProfile('Explorer', { lang: 'en' });
  profile.curriculum.groep = group;
  settings().reduceMotion = true;
  persistNow();
  return { profile, refreshHudCounts: vi.fn() };
}

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '<div id="hud"></div><div id="screens"></div>';
});
afterEach(() => {
  closeScreen();
  localStorage.clear();
  vi.unstubAllGlobals();
});

test('direct entry enforces group membership and an old screen cannot credit another explorer', () => {
  const junior = game(7);
  play(junior, closeScreen);
  assert(!el('.sp-screen'));
  const player = game(8);
  play(player, closeScreen);
  key('ArrowUp');
  selectProfile(junior.profile.id);
  key('ArrowRight');
  tap('#sp-help');
  assert.equal(player.profile.splash, undefined);
  assert.equal(junior.profile.splash, undefined);
  assert.equal(player.profile.bananas, 0);
  assert.equal(junior.profile.bananas, 0);
  assert.equal(player.refreshHudCounts.mock.calls.length, 0);
});

test('keyboard, undo and the album preserve the current route without marking it assisted', () => {
  const player = game(8);
  const oldMath = JSON.stringify(player.profile.math);
  play(player, closeScreen);
  assert.equal(el('.sp-show h2').textContent, 'Operation Splash');
  assert(!el('#sp-chaos'));
  key('ArrowUp');
  key('Backspace');
  assert(el('#sp-undo').disabled);
  key('ArrowUp');
  tap('#sp-book');
  assert(!el('#sp-picture'));
  assert.equal(document.querySelectorAll('#screens .screen').length, 1);
  key('Escape');
  key('ArrowRight');
  assert.match(el('.sp-proof').textContent, /3 \+ 5 = 8/);
  assert.equal(player.profile.bananas, 8);
  assert.equal(player.profile.splash.solo, 1);
  assert.equal(JSON.stringify(player.profile.math), oldMath);
  key('Escape');
  assert(!el('.sp-screen'));
  assert(!el('#hud').inert);
});

test('only local speech in the child’s language can read the clue and listening is unscored', () => {
  const player = game(8);
  const local = { lang: 'en-GB', localService: true };
  const speech = { getVoices: () => [{ lang: 'nl-NL', localService: true }, { lang: 'en', localService: false }],
    speak: vi.fn(), cancel: vi.fn() };
  vi.stubGlobal('speechSynthesis', speech);
  vi.stubGlobal('SpeechSynthesisUtterance', class {
    constructor(text) { this.text = text; }
  });
  play(player, closeScreen);
  assert(!el('#sp-listen'));
  speech.getVoices = () => [local];
  play(player, closeScreen);
  tap('#sp-listen');
  const line = speech.speak.mock.calls[0][0];
  assert.equal(line.voice, local);
  assert.match(line.text, /add up to 8/);
  assert.equal(player.profile.splash, undefined);
  tap('#sp-exit');
  assert(speech.cancel.mock.calls.length);
});
