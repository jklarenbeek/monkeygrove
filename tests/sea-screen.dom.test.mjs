// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { createProfile, loadSave, persistNow, selectProfile, settings } from '../src/state.js';
import { closeScreen } from '../src/screens/core.js';
import { openSea, settle } from '../src/sea/sea.js';
import { seats } from '../src/sea/rings.js';
import { readSea } from '../src/sea/save.js';
import { lot, starter } from '../src/town/plan.js';

const atlas = { portraits: (game, people, from, done) => done() };
const click = id => document.getElementById(id).click();
function crowd(...names) {
  const people = names.map(name => createProfile(name, { lang: 'en' }));
  settings().lang = 'en';
  selectProfile(people[0].id);
  settings().lang = 'en';
  persistNow();
  return people;
}
beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '<div id="hud"></div><div id="screens"></div>';
});
afterEach(() => { closeScreen(); localStorage.clear(); });

test('everybody on the device gets a seat that stays when another explorer leaves', () => {
  const [a, b, c] = crowd('Ada', 'Bo', 'Cas');
  settle(loadSave().profiles);
  const kept = [a, b, c].map(p => p.sea.seat);
  assert.deepEqual(kept, seats.slice(0, 3));
  const left = loadSave().profiles.filter(p => p.id !== a.id);
  assert.deepEqual([...settle(left).values()], kept.slice(1));
  const fresh = { id: 'new' };
  settle([...left, fresh], () => false);
  assert.ok(!Object.hasOwn(fresh, 'sea'));
});

test('a seat alone never hides old builds', () => {
  const p = { town: { v: 1, plans: [], current: 0, districts: [starter(0).with(12, lot('fountain'))] } }, before = JSON.stringify(readSea(p));
  settle([p], () => true);
  assert.ok(seats.includes(p.sea.seat));
  assert.equal(JSON.stringify(readSea(p)), before);
});

test('a child picks an own island, builds on it and finds it back in the sea', () => {
  const [p] = crowd('Ada');
  const g = { profile: p, atlas, refreshHudCounts: vi.fn() };
  openSea(g);
  assert.equal(document.querySelectorAll('[data-isle]').length, 64);
  assert.equal(document.querySelectorAll('.sea-five button').length, 5);
  click('isle-2');
  for (const id of ['sb-cell-12', 'sb-save', 'sb-back']) click(id);
  assert.equal(readSea(loadSave().profiles[0]).isles[2].land[12].id, 'land');
  assert.ok(seats.includes(loadSave().profiles[0].sea.seat));
  assert.equal(document.querySelector('#isle-1 svg'), null);
  g.switchTo = vi.fn();
  click('walk-2');
  assert.deepEqual(g.switchTo.mock.calls, [['isle', { n: 2, owner: p.id }]]);
});

test('the islands of a brother or sister can be looked at and not changed, and a name is only text', () => {
  const [p, other] = crowd('Ada', '<img src=x onerror=alert(1)>');
  other.town = { v: 1, plans: [], current: 0, districts: [starter(0).with(12, lot('fountain'))] };
  persistNow();
  settle(loadSave().profiles);
  const switchTo = vi.fn();
  openSea({ profile: p, atlas, switchTo }, closeScreen, other.sea.seat);
  assert.equal(document.querySelectorAll('.sea-five button').length, 1);
  assert.equal(document.querySelectorAll('.sea-look').length, 4);
  assert.equal(document.querySelector('.sea-harbour img'), null);
  assert.match(document.querySelector('.sea-harbour h3').textContent, /Islands of <img/);
  click('walk-0');
  assert.deepEqual(switchTo.mock.calls, [['isle', { n: 0, owner: other.id }]]);
});
