// @vitest-environment happy-dom
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { mountGameShell } from './game-shell.mjs';
import { newExplorer } from '../src/screens/intro.js';
import { showTitle, editExplorer } from '../src/screens/explorers.js';
import { dressUp } from '../src/screens/figures.js';
import { readPost } from '../src/villages/atlas.js';
import { keepDesign, seed } from '../src/grove/lanterns.js';
import { activeProfile, migrate, persistNow, deleteProfile, profiles, selectProfile } from '../src/state.js';
import * as hud from '../src/hud.js';
import { hintArt } from '../src/math/hint-art.js';

function setup() {
  localStorage.clear();
  mountGameShell();
}
const el = (id) => document.getElementById(id);

test('the simulated game shell mounts real controls without requesting scripts or styles', () => {
  setup();
  assert(el('screens') && el('btn-settings'));
  assert.equal(document.body.querySelectorAll('script[src], link[rel="stylesheet"]').length, 0);
});

test('two siblings, optional rename, old check draft and profile deletion stay isolated', () => {
  setup();
  const a = newExplorer();
  assert.equal(a.curriculum.ageAtStart, null);
  assert.equal(a.curriculum.groep, null);
  assert.equal(a.curriculum.checkup.completed, false);
  assert.equal(a.avatar.pet, 'duckling');
  assert.equal(a.flags.atFerry, true);
  a.curriculum.checkupDraft = { v: 1, targetBand: 3 };
  a.flags.harbour = true;
  a.grove = { sharing: { total: 8 } };
  const b = newExplorer();
  assert.notEqual(a.name, b.name);
  assert.equal(b.grove, undefined);
  assert.equal(b.flags.harbour, undefined);
  editExplorer(b, () => {});
  el('explorer-name').value = '<b>Sam</b>';
  document.querySelector('[data-creature="bunny"]').click();
  document.querySelector('form').requestSubmit();
  assert.equal(b.avatar.creature, 'bunny');
  showTitle({ onPlay: selectProfile });
  assert.equal(document.querySelectorAll('[data-pid]').length, 2);
  assert.equal(document.querySelector('.t-name b'), null);
  document.querySelector('[data-pid]').click();
  assert.equal(activeProfile().curriculum.checkupDraft.targetBand, 3);
  deleteProfile(a.id);
  assert.equal(profiles().length, 1);
  assert.equal(profiles()[0].name, '<b>Sam</b>');
  assert(!localStorage.getItem('monkeygrove.save').includes('harbour'));
});

test('everybody stands on an island of their own, first as a drawing and then in their clothes', async () => {
  setup();
  const a = newExplorer(), b = newExplorer();
  Object.assign(a.avatar, { creature: 'duckling', pet: 'duckling' });
  let who, wanted;
  showTitle({ onPlay() {}, paint: async (...given) => { [who, wanted] = given; } });
  const self = i => document.querySelectorAll('.who-self')[i];
  assert.equal(document.querySelectorAll('.who-pet').length, 1, 'nobody walks with their own twin');
  assert.deepEqual(who.map(p => p.id), [a.id, b.id]);
  assert.ok(self(0).querySelector('svg') && self(1).querySelector('svg'));
  assert.equal(wanted(), true);
  showTitle({ onPlay() {} });
  assert.equal(wanted(), false, 'nothing is painted for a page that has gone');
  const asked = [], game = { atlas: { portraits(_, people, __, ready) { asked.push(people.length); ready(b, 'data:b'); ready(); } } };
  assert.equal(await dressUp(game, [a, b]), true);
  showTitle({ onPlay() {} });
  assert.match(self(1).innerHTML, /^<img class="figure" alt="" src="data:b">$/);
  assert.ok(self(0).querySelector('svg'), 'one that could not be painted stays a drawing');
  assert.equal(await dressUp(game, [b]), false, 'the same look is painted once');
  b.avatar.hat = 'bloom';
  assert.equal(await dressUp(game, [b]), true, 'new clothes, new picture');
  assert.deepEqual(asked, [2, 1]);
});

test('a stale tab cannot repopulate a profile deleted in another tab', () => {
  setup();
  const a = newExplorer();
  localStorage.removeItem('monkeygrove.save');
  a.flags.harbour = true;
  assert.equal(persistNow(), false);
  assert.equal(profiles().length, 0);
});

test('one native Next, one Try, help replaces the cue, a new problem cancels both', () => {
  setup();
  hud.initHud({});
  hud.say(['One', 'Two']);
  assert.equal(el('bubble-next').tagName, 'BUTTON');
  assert.equal(el('bubble-next').textContent, 'Next');
  hud.toast('reward');
  assert.equal(el('toasts').childElementCount, 0);
  el('bubble-next').click();
  assert.equal(el('bubble-text').textContent, 'Two');
  assert.equal(el('bubble-next').textContent, 'Try');
  hud.showModelPanel(hintArt({ skillId: 'mult_2digit', equation: '4 × 27 = ?', meta: { a: 4, b: 27 } }));
  assert(!el('model-panel').textContent.includes('108'));
  assert(el('bubble').classList.contains('hidden'));
  hud.showModelPanel(hintArt({ skillId: 'big_numbers', model: { kind: 'strip', params: { a: 1560, b: 39, op: '+' } } }));
  const blocks = [...el('model-panel').querySelectorAll('.mp-pv')].map(row => [...row.querySelectorAll('.mp-same')].map(x => `${x.childElementCount}×${x.firstElementChild.textContent}`));
  assert.deepEqual(blocks, [['1×1000', '5×100', '6×10'], ['3×10', '9×']], 'hundreds are blocks, never fifty-six rods');
  hud.say('Transient', { transient: true });
  assert(el('bubble').classList.contains('hidden'));
  assert(hud.advanceBubble());
  assert(!hud.advanceBubble());
  hud.showHud(false);
  assert(el('model-panel').classList.contains('hidden'));
});

test('lanterns are optional on v3 saves, cleared with their owner and never inherited by a sibling', () => {
  setup();
  const a = newExplorer();
  const design = { seed, rows: 4, each: 3, paint: 1 };
  assert(keepDesign(a, design, activeProfile, persistNow));
  const raw = JSON.parse(localStorage.getItem('monkeygrove.save'));
  const get = (s) => s.profiles.find((p) => p.id === a.id);
  assert.deepEqual(get(migrate(structuredClone(raw))).workshop, design);
  const old = structuredClone(raw);
  delete get(old).workshop;
  assert.equal(get(migrate(old)).workshop, undefined);
  const tampered = structuredClone(raw);
  get(tampered).workshop.flags = { festivalDone: true };
  const clean = get(migrate(tampered));
  assert.equal(clean.workshop, undefined);
  assert.deepEqual(clean.math, get(raw).math);
  assert.deepEqual(clean.flags, get(raw).flags);
  const b = newExplorer();
  assert.equal(b.workshop, undefined);
  assert.equal(keepDesign(a, null, activeProfile, persistNow), false);
  assert.deepEqual(selectProfile(a.id).workshop, design);
  deleteProfile(a.id);
  assert(!localStorage.getItem('monkeygrove.save').includes(seed));
});

test('village saves are optional, local to each explorer and removed with them', () => {
  setup();
  const first = newExplorer();
  assert.equal(first.post, undefined);
  const old = JSON.parse(localStorage.getItem('monkeygrove.save'));
  const child = (s) => s.profiles.find((p) => p.id === first.id);
  assert.equal(child(migrate(old)).post, undefined);
  const book = first.post = readPost(null, 2);
  book.yards[2].water = 4;
  book.flights = 5;
  book.plays[0] = 3;
  assert(persistNow());
  const raw = JSON.parse(localStorage.getItem('monkeygrove.save'));
  const migrated = child(migrate(structuredClone(raw)));
  assert.deepEqual(migrated.post, book);
  child(raw).post.extra = 'text';
  child(raw).post.flights = 1000;
  assert.deepEqual(child(migrate(raw)).post, { ...book, flights: 0 });
  const second = newExplorer();
  assert.equal(second.post, undefined);
  assert.deepEqual(selectProfile(first.id).post, book);
  deleteProfile(first.id);
  assert.equal(selectProfile(second.id).post, undefined);
  assert(!localStorage.getItem('monkeygrove.save').includes('"flights"'));
});

test('climate preferences are shared but achievements belong only to their explorer', () => {
  setup();
  const a = newExplorer();
  const record = { done: 3, solo: 2, level: 2, run: 0, round: 4, recent: [4, 2, 1] };
  a.trail = { beam: record };
  a.post = readPost(null, 2);
  a.post.plays[0] = 4;
  persistNow();
  const b = newExplorer();
  const raw = JSON.parse(localStorage.getItem('monkeygrove.save'));
  const child = (s, id = a.id) => s.profiles.find((p) => p.id === id);
  Object.assign(raw.settings, { season: 'summer', phase: 'dusk' });
  const clean = migrate(structuredClone(raw));
  assert.equal(clean.settings.season, 'summer');
  assert.equal(clean.settings.phase, 'dusk');
  assert.deepEqual(child(clean).trail, { beam: record });
  assert.equal(child(clean, b.id).trail, undefined);
  delete child(raw).trail;
  delete raw.settings.season;
  raw.settings.phase = 10;
  const old = migrate(raw);
  assert.equal(old.settings.phase, 'auto');
  assert.equal(old.settings.season, 'auto');
  assert.equal(child(old).post.plays[0], 4);
  assert.equal(child(old).trail, undefined);
  deleteProfile(a.id);
  assert(!localStorage.getItem('monkeygrove.save').includes('"beam":'));
});
