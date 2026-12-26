// @vitest-environment happy-dom
// The shop, the pets and the egg, tapped like a player would.
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { BUILDS } from '../src/island.js';
import { showShop, showPets, showHatch, showIsland } from '../src/screens/panels.js';
import { createProfile, deleteProfile, profiles } from '../src/state.js';
import { closeScreen } from '../src/screens/core.js';
import { setLang, t } from '../src/i18n.js';
import { HATS, TRAILS, PET_CREATURES } from '../src/models.js';
import { BALANCE, RARITY_STARS } from '../src/config.js';
import { mountGameShell } from './game-shell.mjs';

const q = selector => document.querySelector('#screens ' + selector);
const tile = id => q(`[data-item="${id}"]`);
const toast = () => document.querySelector('#toasts').textContent;
let player;

beforeEach(() => {
  mountGameShell();
  for (const p of [...profiles()]) deleteProfile(p.id);
  player = createProfile('Bo & <Li>', { lang: 'nl' });
  setLang('nl');
});
afterEach(() => { closeScreen(); vi.useRealTimers(); });

test('the shop sells once, wears and takes off a hat, and says when bananas run out', () => {
  const changed = vi.fn(), hat = HATS.find(h => !player.owned.hats.includes(h.id)), close = vi.fn();
  player.bananas = hat.price + 3;
  showShop({ onClose: close, onChanged: changed });
  q('[data-tab=hats]').click();
  assert.match(tile(hat.id).textContent, new RegExp(hat.price));
  tile(hat.id).click();
  assert.equal(player.bananas, 3);
  assert.equal(player.avatar.hat, hat.id);
  assert.ok(player.owned.hats.includes(hat.id));
  assert.ok(tile(hat.id).classList.contains('equipped'));
  assert.equal(q('.chip').textContent, '🍌3');
  tile(hat.id).click();
  assert.equal(player.avatar.hat, null);
  assert.equal(player.bananas, 3);
  assert.equal(changed.mock.calls.length, 2);
  const dear = HATS.find(h => h.price > 3 && !player.owned.hats.includes(h.id));
  tile(dear.id).click();
  assert.equal(toast(), t('shop.too_pricey'));
  assert.ok(!player.owned.hats.includes(dear.id));
  assert.equal(changed.mock.calls.length, 2);
  q('#scr-back').click();
  assert.equal(close.mock.calls.length, 1);
});

test('the shop remembers its tab, and a streak freeze costs its price', () => {
  player.bananas = BALANCE.streakFreezePrice;
  const before = player.streak.freezes;
  showShop({ onClose: closeScreen });
  q('[data-tab=trails]').click();
  assert.ok(tile(TRAILS[0].id));
  assert.equal(tile(HATS[0].id), null);
  closeScreen();
  showShop({ onClose: closeScreen });
  assert.ok(tile(TRAILS[0].id));
  q('#buy-freeze').click();
  assert.equal(player.streak.freezes, before + 1);
  assert.equal(player.bananas, 0);
  q('#buy-freeze').click();
  assert.equal(player.streak.freezes, before + 1);
  assert.equal(toast(), t('shop.too_pricey'));
});

test('only a hatched pet follows along, and a second tap lets it rest', () => {
  const [mine, other] = PET_CREATURES.filter(c => c.id !== player.avatar.creature), changed = vi.fn(), hatch = vi.fn();
  player.pets = [mine.id];
  player.avatar.pet = null;
  player.egg = { points: 5, goal: 10 };
  showPets({ onClose: closeScreen, onChanged: changed, onHatch: hatch });
  assert.equal(q('#hatch-now'), null);
  assert.equal(q('#egg-fill').style.width, '50%');
  q(`[data-pet=${other.id}]`).click();
  assert.equal(player.avatar.pet, null);
  assert.ok(q(`[data-pet=${other.id}]`).classList.contains('locked'));
  q(`[data-pet=${mine.id}]`).click();
  assert.equal(player.avatar.pet, mine.id);
  assert.match(q(`[data-pet=${mine.id}]`).textContent, new RegExp(t('pets.follow')));
  q(`[data-pet=${mine.id}]`).click();
  assert.equal(player.avatar.pet, null);
  assert.equal(changed.mock.calls.length, 2);
  player.egg.points = 10;
  showPets({ onClose: closeScreen, onChanged: changed, onHatch: hatch });
  q('#hatch-now').click();
  assert.equal(hatch.mock.calls.length, 1);
});

test('the shop shows every hat on the child\'s own monkey, and every fur under the hat it wears', () => {
  player.avatar.fur = 'mint';
  player.avatar.hat = 'crown';
  const seen = tab => { q(`[data-tab=${tab}]`).click(); return [...document.querySelectorAll('#screens .figure-box')].map(box => box.innerHTML); };
  showShop({ onClose() {} });
  const hats = seen('hats'), furs = seen('furs');
  assert.equal(new Set(hats).size, HATS.length);
  assert.ok(hats.every(svg => svg.includes('#8fd4ae')), 'the monkey keeps its mint fur');
  assert.ok(hats[HATS.findIndex(h => h.id === 'wizard')].includes('#9b8ad0'));
  assert.equal(new Set(furs).size, furs.length);
  assert.ok(furs.every(svg => svg.includes('#f4c95d')), 'the crown stays on');
  closeScreen();
  player.avatar.creature = 'mimi';
  showShop({ onClose() {} });
  const mimi = seen('furs');
  assert.equal(new Set([...furs, ...mimi]).size, furs.length * 2, 'Mimi sees herself');
  assert.ok(mimi.every(svg => !svg.includes('#f4c95d')));
});

test('three taps hatch the egg once, however often a child taps', () => {
  vi.useFakeTimers();
  const pet = PET_CREATURES.find(c => c.rarity && !c.companion), done = vi.fn();
  showHatch(pet, done);
  for (let i = 0; i < 2; i++) q('#hatch-egg').click();
  assert.equal(q('.egg-guest'), null);
  assert.equal(document.querySelectorAll('#hatch-egg polyline').length, 1);
  assert.ok(q('#hatch-egg').classList.contains('cracking'));
  for (let i = 0; i < 4; i++) q('#hatch-egg').click();
  assert.ok(q('.egg-guest .figure path'));
  assert.equal(q('#hatch-label').textContent, t('egg.hatched', { pet: t(pet.nameKey) }) + ' ' + RARITY_STARS[pet.rarity]);
  vi.runAllTimers();
  assert.equal(done.mock.calls.length, 1);
  showHatch(null, done);
  for (let i = 0; i < 3; i++) q('#hatch-egg').click();
  assert.equal(q('#hatch-label').textContent, t('egg.all_pets'));
});

test('Mimi builds only what the player can pay for', () => {
  const fund = vi.fn(), profile = { bananas: 30 };
  const status = [{ id: 'lanterns', state: 'built', emoji: '🏮' }, { id: 'bakery', state: 'unlocked', emoji: '🥐', playerCost: 30 },
    { id: 'stage', state: 'unlocked', emoji: '🎵', playerCost: 31 }, { id: 'plaza', state: 'locked' }];
  showIsland({ profile, status, onClose: closeScreen, onFund: fund });
  assert.equal(q('#island-altar'), null);
  assert.match(q('.card').textContent, new RegExp(t('island.locked_name').replace(/[?]/g, '\\$&')));
  q('[data-fund=stage]').click();
  assert.equal(toast(), t('shop.too_pricey'));
  assert.equal(fund.mock.calls.length, 0);
  q('[data-fund=bakery]').click();
  assert.equal(fund.mock.calls[0][0], 'bakery');
});

test('Mimi shows every building the island can have, and the shadow of what is still to come', () => {
  showIsland({ profile: { bananas: 0 }, status: BUILDS.map(b => ({ ...b, state: 'locked' })), onClose: closeScreen, onFund() {} });
  assert.equal(document.querySelectorAll('.build-row.locked .figure path').length > BUILDS.length, true);
  assert.equal(document.querySelectorAll('.build-row.locked .figure').length, BUILDS.length);
});
