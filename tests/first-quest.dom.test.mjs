// @vitest-environment happy-dom
import { beforeEach, expect, it, vi } from 'vitest';
import { mountGameShell } from './game-shell.mjs';
import { firstAdventure } from '../src/atlas/map.js';
import { createProfile, loadSave, selectProfile } from '../src/state.js';
import { setLang } from '../src/i18n.js';
import { setAction, showFirstQuest } from '../src/hud.js';

let game;
beforeEach(() => {
  mountGameShell();
  localStorage.clear();
  loadSave();
  setLang('en');
  const profile = selectProfile(createProfile('Test', { lang: 'en' }).id);
  profile.flags.firstQuest = 'tide';
  game = {
    profile, mode: 'hub', place: { portals: { tide: { x: 10, z: 10 } } }, player: { x: 1, z: 1, stop() {}, setPlace() {}, pathTo: vi.fn() },
    avatar: { respawnPet() {} }, world: { resetCamera() {} },
    transitionTo: vi.fn(async go => go()), enterWorldFromPortal: vi.fn(),
  };
});

it('brings a new explorer to the gate, and inside when they ask again', async () => {
  await firstAdventure(game);
  expect(game.player.pathTo).toHaveBeenCalledTimes(1);
  expect(game.enterWorldFromPortal).not.toHaveBeenCalled();
  Object.assign(game.player, { x: 9, z: 10 });
  await firstAdventure(game);
  expect(game.enterWorldFromPortal).toHaveBeenCalledWith('tide');
  expect(game.player.pathTo).toHaveBeenCalledTimes(1);
});

it('moves the hand from the banner to the button at the gate, and nowhere else', () => {
  const button = document.getElementById('btn-action'), banner = document.getElementById('btn-first-quest');
  const at = () => [button, banner].map(b => b.classList.contains('at-gate'));
  showFirstQuest('tide');
  setAction('💬', { ready: true });
  expect(at()).toEqual([false, false]);
  setAction('🌊', { ready: true });
  expect(at()).toEqual([true, true]);
  setAction(null);
  expect(at()).toEqual([false, false]);
  showFirstQuest(null);
  setAction('🌊', { ready: true });
  expect(at()).toEqual([false, false]);
});
