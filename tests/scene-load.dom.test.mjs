// @vitest-environment happy-dom
import { beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { enterScene, loadActivity } from '../src/scenes/load.js';
import { SCENES } from '../src/scenes/registry.js';
import { HubController } from '../src/hub.js';
import { settings } from '../src/state.js';
import { languages } from '../src/locales.js';
import { t } from '../src/i18n.js';

beforeEach(() => {
  document.body.innerHTML = '<div id="bubble"></div><button id="bubble-next"></button>';
  settings().lang = 'nl';
});

function island() {
  const game = {
    mode: 'hub', profile: { id: 'one' }, flowToken: 1, atlas: { showMap: vi.fn() },
    player: { stop: vi.fn() }, setScene(scene) { this.scene = scene; },
  };
  game.scene = new HubController(game);
  return game;
}

const offline = () => Promise.reject(new TypeError('Module unavailable'));

test('a failed activity download leaves Kaart working on the same island', async () => {
  for (const [id, entry] of Object.entries(SCENES)) {
    const game = island(), hub = game.scene;
    const failed = { ...entry, load: offline, canEnter: () => true };
    assert.equal(await enterScene(game, failed, id, {}), false);
    assert.equal(game.scene, hub);
    assert.equal(game.mode, 'hub');
    const dialog = document.querySelector('dialog[open]');
    assert.match(dialog.textContent, /Spel opnieuw laden/);
    dialog.close();
    hub.openMap();
    assert.equal(game.atlas.showMap.mock.calls[0][0], game);
  }
});

test('refused, late and failed previous requests never replace the new screen', async () => {
  const game = island(), hub = game.scene;
  const entry = { canEnter: () => false, load: vi.fn(), make: vi.fn() };
  assert.equal(await enterScene(game, entry, 'business', {}), false);
  assert.equal(entry.load.mock.calls.length, 0);
  assert.equal(game.flowToken, 1);
  for (const load of [offline, () => Promise.resolve({})]) {
    const pending = enterScene(game, { load, make: entry.make }, 'villages', {});
    assert.equal(game.mode, 'hub');
    game.flowToken++;
    assert.equal(await pending, false);
    assert.equal(game.scene, hub);
  }
  assert.equal(entry.make.mock.calls.length, 0);
  assert.equal(document.querySelector('dialog'), null);
});

test('the first ferry still falls back to the island, and successful loads enter exactly once', async () => {
  const game = { ...island(), mode: 'title', startHub: vi.fn() };
  assert.equal(await enterScene(game, { load: offline }, 'ferry', {}), false);
  assert.equal(game.startHub.mock.calls.length, 1);
  const scene = { enter: vi.fn(() => game.mode === 'villages' && game.scene === scene) };
  const entry = { load: async () => ({}), make: () => scene };
  assert(await enterScene(game, entry, 'villages', {}));
  assert.equal(scene.enter.mock.calls.length, 1);
});

test('the active language supplies one recovery dialog, even if two imports fail', async () => {
  for (const lang of Object.keys(languages)) {
    settings().lang = lang;
    await Promise.all([loadActivity(offline(), () => true), loadActivity(offline(), () => true)]);
    const dialogs = document.querySelectorAll('dialog[open]');
    assert.equal(dialogs.length, 1);
    const dialog = dialogs[0];
    assert.equal(dialog.querySelector('h2').textContent, t('ui.activity_error'));
    assert.equal(dialog.querySelector('[autofocus]').textContent, t('nav.back'));
    assert.equal(dialog.querySelector('[value=reload]').textContent, t('ui.reload_game'));
    dialog.close();
  }
});
