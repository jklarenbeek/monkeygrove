// @vitest-environment happy-dom
// Settings, tapped like a player would. Every choice has to keep their place.
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { showSettings } from '../src/screens/settings.js';
import { openSettings } from '../src/appflow.js';
import { createProfile, deleteProfile, profiles, settings, loadSave } from '../src/state.js';
import { closeScreen } from '../src/screens/core.js';
import { setLang, t } from '../src/i18n.js';
import { languages } from '../src/locales.js';
import { forecast, islandTime } from '../src/seasons.js';
import { mountGameShell } from './game-shell.mjs';

const q = selector => document.querySelector('#screens ' + selector);
const root = document.documentElement;
let player;

beforeEach(() => {
  mountGameShell();
  for (const p of [...profiles()]) deleteProfile(p.id);
  player = createProfile('Bo & <Li>', { lang: 'nl' });
  Object.assign(settings(), { reduceMotion: false, dyslexiaFont: false, highContrast: false, colorblind: false, retro: false, textScale: 1, graphics: 'auto', season: 'auto' });
  setLang('nl');
});
afterEach(closeScreen);

const open = (more = {}) => showSettings({ onClose: closeScreen, onSwitchPlayer() {}, ...more });

test('each comfort choice applies, is saved, and keeps the same button in focus', () => {
  open();
  for (const [id, key, css] of [['motion', 'reduceMotion', 'reduce-motion'], ['contrast', 'highContrast', 'high-contrast'],
    ['colorblind', 'colorblind', 'colorblind'], ['retro', 'retro', 'retro'], ['font', 'dyslexiaFont']]) {
    const button = q('#tg-' + id);
    assert.equal(button.getAttribute('aria-pressed'), 'false', id);
    button.focus();
    button.click();
    assert.equal(settings()[key], true, id);
    assert.equal(JSON.parse(localStorage.getItem('monkeygrove.save')).settings[key], true, id);
    if (css) assert.ok(root.classList.contains(css), id);
    assert.equal(q('#tg-' + id), button, id);
    assert.equal(document.activeElement, button, id);
    assert.equal(button.getAttribute('aria-pressed'), 'true', id);
    button.click();
    assert.equal(settings()[key], false, id);
  }
  const size = q('#tg-textsize');
  for (const [scale, text] of [[1.15, '115%'], [1.3, '130%'], [1.6, '160%'], [2, '200%'], [1, '100%']]) {
    size.click();
    assert.equal(settings().textScale, scale);
    assert.equal(root.style.getPropertyValue('--text-scale'), String(scale));
    assert.equal(size.textContent, `🔠${t('settings.text_size')}${text}`);
  }
});

test('graphics and the sky show the choice, and the weather follows the season', () => {
  open();
  q('[data-graphics=low]').click();
  assert.equal(settings().graphics, 'low');
  assert.deepEqual([...document.querySelectorAll('[data-graphics][aria-pressed=true]')].map(b => b.dataset.graphics), ['low']);
  for (const season of ['winter', 'spring', 'summer', 'autumn']) {
    const select = q('#sky-season');
    select.value = season;
    select.dispatchEvent(new Event('change'));
    assert.equal(settings().season, season);
    assert.equal(q('#sky-season').value, season);
    const date = new Date(), local = forecast(date, islandTime(date, settings()).season);
    assert.equal(q('#sky-weather option').textContent, t('sky.auto') + ' · ' + t('sky.' + local));
  }
});

test('the letters of the sky menus follow the longest text they can ever show, not the one of today', () => {
  open();
  const texts = [...document.querySelectorAll('.sky-pickers option:not([value=auto])')].map(o => `${t('sky.auto')} · ${o.textContent}`);
  assert.equal(texts.length, 14);
  assert.equal(q('.sky-pickers').style.getPropertyValue('--long'), String(Math.max(...texts.map(text => text.length))));
});

test('a language repaints the screen, follows the explorer, and can be changed again', async () => {
  const changed = vi.fn(), close = vi.fn();
  open({ onLangChange: changed, onEdit() {}, onClose: close });
  for (const lang of ['de', 'fr', 'nl']) {
    q('.language-picker').click();
    q(`[data-lang=${lang}]`).click();
    await vi.waitUntil(() => player.lang === lang);
    assert.equal(q('h2').textContent, t('settings.title'));
    assert.match(q('.language-picker').textContent, new RegExp(languages[lang][0]));
    assert.equal(document.activeElement, q('.language-picker'));
    assert.equal(q('dialog'), null);
  }
  assert.equal(changed.mock.calls.length, 3);
  q('#scr-back').click();
  assert.equal(close.mock.calls.length, 1);
});

test('only the actions this player has are shown', () => {
  const story = vi.fn();
  open({ onStory: story });
  for (const id of ['#edit-explorer', '#check-now', '#settings-extra-toggle']) assert.equal(q(id), null);
  q('#watch-intro').click();
  assert.equal(story.mock.calls.length, 1);
});

test('developer tools stay behind their own button and change the active explorer', async () => {
  const game = {
    profile: player, mode: 'title', flowToken: 0, toggleGfxDev: vi.fn(), afterLanguageChange() {}, startHub() {},
  };
  await openSettings(game);
  assert.equal(q('[data-settings-preset]'), null);
  q('#tg-contrast').click();
  q('#settings-extra-toggle').click();
  await vi.waitUntil(() => q('[data-settings-preset]'));
  q('#tg-contrast').click(); // a repaint must not disconnect the tools
  q('#settings-gfxdev-toggle').click();
  assert.equal(game.toggleGfxDev.mock.calls.length, 1);
  q('#dev-bananas').value = '321';
  q('#dev-tide').value = '100';
  q('#settings-manual-devtools').dispatchEvent(new Event('submit', { cancelable: true }));
  await vi.waitUntil(() => player.bananas === 321);
  q('[data-settings-preset=bakery_built]').click();
  assert.ok(player.island.built.includes('bakery'));
  await vi.waitUntil(() => q('[data-settings-preset]'));
  q('#settings-extra-toggle').click();
  await vi.waitUntil(() => !q('[data-settings-preset]'));
  assert.equal(loadSave().profiles[0], player);
});
