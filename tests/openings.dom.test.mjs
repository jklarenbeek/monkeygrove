// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { mountGameShell } from './game-shell.mjs';
import { install } from './fixtures/openings-example.mjs';
import { addActivity, addHelper, addMapButton, askRow, mapButtons, startDuel } from '../src/openings.js';
import { SCENES } from '../src/scenes/registry.js';
import { enterScene } from '../src/scenes/load.js';
import { ChamberFlow } from '../src/chamberflow.js';
import { generateDuelProblems } from '../src/duel.js';
import { showMap } from '../src/atlas/map.js';
import { language } from '../src/language/language.js';
import { createProfile, loadSave, persistNow, profiles, selectProfile } from '../src/state.js';
import { setLang, t } from '../src/i18n.js';

const $ = id => document.getElementById(id);
const soon = () => new Promise(done => setTimeout(done));
const started = Object.keys(SCENES);
let undo, game;

beforeEach(() => {
  mountGameShell();
  localStorage.clear();
  loadSave();
  setLang('en');
  const profile = selectProfile(createProfile('Test', { lang: 'en' }).id);
  game = {
    profile, mode: 'hub', flowToken: 1, place: { markers: { P: [{ x: 1, z: 1 }] }, cellAt: () => null }, player: { x: 1, z: 1, stop() {} },
    setScene(scene) { this.scene?.exit?.(); this.scene = scene; },
    switchTo(id, params) { return enterScene(this, SCENES[id], id, params); },
    prepareChamber: async () => true, refreshHudCounts() {}, runChamber: vi.fn(), startHub: vi.fn(), showTitle: vi.fn(),
  };
  undo = null;
});
afterEach(() => {
  undo?.();
  vi.restoreAllMocks();
  assert.deepEqual(Object.keys(SCENES), started);
  assert.deepEqual(mapButtons(), []);
});

const map = () => { showMap(game); return $('screens').innerHTML; };

test('without additions the map and a hint have nothing extra', () => {
  const before = map();
  assert(!before.includes('add-'));
  assert.equal(askRow(() => ({}), () => {}), null);
  install()();
  assert.equal(map(), before);
});

test('an added activity opens from its own button, in the language of the child', async () => {
  undo = install();
  map();
  assert.equal($('add-pond').textContent, 'Duck pond');
  setLang('nl');
  map();
  assert.equal($('add-pond').textContent, 'Eendenvijver');
  $('add-pond').click();
  await soon();
  assert.equal(game.mode, 'pond');
  assert.equal(game.scene.ducks, 5);
  const pond = game.scene;
  game.setScene(null);
  assert.equal(pond.open, false);
});

test('a name that exists is refused, and an addition only removes itself', () => {
  for (const id of [...started, 'hub', 'title', 'chamber', '__proto__', 'Pond']) assert.throws(() => addActivity(id, {}));
  const remove = addMapButton('one', { label: () => 'One' });
  assert.throws(() => addMapButton('one', { label: () => 'Two' }));
  assert.throws(() => addMapButton('"><img', { label: () => 'No' }));
  remove();
  const again = addMapButton('one', { label: () => 'Three' });
  remove();
  assert.equal(mapButtons()[0].label, 'Three');
  again();
});

test('words from outside stay text, and a faulty button is left out', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const remove = [
    addMapButton('bad', { label: () => { throw new Error('broken'); } }),
    addMapButton('odd', { label: () => '<img src=x>' }),
  ];
  map();
  assert.equal($('add-bad'), null);
  assert.equal($('add-odd').textContent, '<img src=x>');
  assert.equal($('add-odd').querySelector('img'), null);
  assert($('more'));
  remove.forEach(f => f());
});

// ---------- help under a hint ----------

function chamber() {
  const [[problem]] = generateDuelProblems(7, 'garden');
  Object.assign(game, {
    mode: 'chamber', currentWorld: 'garden', problem, helper: { face: '🐰' },
    verb: { done: false, showModel: () => true },
  });
  const flow = new ChamberFlow(game);
  game.setScene(flow);
  return { flow, problem };
}

test('the hint of the game comes first, and then the child can ask', async () => {
  let asked;
  undo = install({ answer: async q => { asked = q; return 'Look at <b>one</b> row.'; } });
  const { flow, problem } = chamber();
  assert.equal($('add-again'), null);
  flow.useHint();
  const hint = $('bubble-text').textContent;
  assert(hint.length > 5);
  assert.equal(game.lastHint, problem.kind);
  $('add-again').click();
  assert.equal($('bubble-text').textContent, hint, 'the hint stays while the answer is under way');
  assert.equal($('add-again').disabled, true);
  await soon();
  assert.equal($('bubble-text').textContent, 'Look at <b>one</b> row.');
  assert.equal($('add-again').disabled, false);
  assert.equal(game.lastHint, problem.kind, 'what the game learns from a hint is unchanged');
  assert.deepEqual(Object.keys(asked).sort(),
    ['answer', 'equation', 'form', 'group', 'hint', 'lang', 'skill', 'speaker', 'subject', 'text']);
  assert.equal(asked.speaker, 'bunny');
  assert.equal(asked.answer, problem.answer);
  assert(!/[<>]/.test(asked.text + asked.hint));
});

test('no answer, a failure and an answer that comes too late leave the hint alone', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  let reply;
  const answers = [async () => null, async () => '  ', async () => 7, () => { throw new Error('no'); },
    () => Promise.reject(new Error('no'))];
  undo = install({ answer: () => reply() });
  const { flow } = chamber();
  flow.useHint();
  const hint = $('bubble-text').textContent;
  for (reply of answers) {
    $('add-again').click();
    await soon();
    assert.equal($('bubble-text').textContent, hint);
    assert.equal($('add-again').disabled, false);
  }
  let late;
  reply = () => new Promise(done => { late = done; });
  $('add-again').click();
  game.setScene(null);
  late('Too late');
  await soon();
  assert.equal($('bubble-text').textContent, hint);
  assert.equal($('add-again'), null);
});

test('a spelling exercise offers the same help, with the word that was typed', async () => {
  let asked;
  undo = install({ answer: async q => { asked = q; return 'Listen to the <i>end</i>.'; } });
  setLang('nl');
  const press = name => document.querySelector(`[data-lt=${name}]`).click();
  await language(game, () => {});
  press('studio');
  press('skill-verb');
  const field = document.querySelector('.lt-task input');
  field.value = 'zzz';
  document.querySelector('.lt-task form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  assert($('add-again'), 'a wrong answer already shows the hint');
  press('hint');
  assert.equal(document.querySelectorAll('.asks').length, 1);
  document.querySelector('.lt-task input').value = 'zzzz';
  $('add-again').click();
  await soon();
  assert.equal(document.querySelector('.lt-hint').textContent, 'Listen to the <i>end</i>.');
  assert.deepEqual([asked.subject, asked.skill, asked.typed, asked.lang, asked.speaker], ['language', 'verb', 'zzzz', 'nl', 'mimi']);
  assert(asked.text && asked.hint && asked.answer);
});

// ---------- a duel with someone elsewhere ----------

const play = async points => {
  for (let round = 0; round < 3; round++) {
    $('duel-go').click();
    await soon();
    game.duel.scoreCorrect(1);
    if (points && !round) game.duel.scoreCorrect(points);
    game.duel.chamberDone();
  }
};

test('a duel finishes without waiting for the partner, and reports once', async () => {
  const done = vi.fn();
  undo = install({ onDone: done, partner: { name: 'Otter <3', score: null } });
  map();
  $('add-otter').click();
  await vi.waitFor(() => assert($('duel-go')));
  assert.match($('screens').textContent, /Otter <3: 🍌 ⏳/);
  await play();
  assert.match($('screens').textContent, /Test: 🍌 30/);
  assert.match($('screens').textContent, /Otter <3: 🍌 ⏳/);
  assert.deepEqual(done.mock.calls, [[{ world: 'garden', seed: 12345, score: 30 }]]);
  $('duel-done').click();
  assert.equal(game.startHub.mock.calls.length, 1);
  assert.equal(game.showTitle.mock.calls.length, 0);
  persistNow();
  assert.equal(profiles().length, 1);
  assert(!localStorage.getItem('monkeygrove.save').includes('Otter'));
});

test('a known score stands beside the own score, without a winner', async () => {
  assert.equal(await startDuel(game, { world: 'tide', seed: 0, partner: { name: 'Otter', score: 90 } }), true);
  await play();
  const text = $('screens').textContent;
  assert.match(text, /Test: 🍌 30/);
  assert.match(text, /Otter: 🍌 90/);
  assert(!text.includes('🏆') && !text.includes(t('duel.winner', { name: 'Otter', score: 90 })));
});

test('a duel that cannot be played does not start', async () => {
  const partner = { name: 'Otter', score: null };
  for (const wrong of [{ world: 'moon', seed: 1 }, { world: 'toString', seed: 1 }, { world: 'tide', seed: -1 },
    { world: 'tide', seed: 1.5 }, { world: 'tide', seed: 2 ** 32 }, { world: 'tide', seed: '1' }]) {
    assert.equal(await startDuel(game, { ...wrong, partner }), false);
  }
  const pending = startDuel(game, { world: 'tide', seed: 1, partner });
  game.flowToken++;
  assert.equal(await pending, false);
  assert.equal($('duel-go'), null);
});

test('a fault in an addition stays there', async () => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  const broken = () => { throw new Error('broken'); };
  const remove = addMapButton('bad', { label: () => 'Bad', open: broken });
  map();
  $('add-bad').click();
  await soon();
  assert($('more'), 'the map stays open');
  remove();
  await startDuel(game, { world: 'tide', seed: 3, partner: { name: 'Otter', score: 1 }, onDone: broken });
  await play();
  $('duel-done').click();
  assert.equal(game.startHub.mock.calls.length, 1);
  assert.equal(logged.mock.calls.length, 2);
});

test('an answer after the puzzle is solved is dropped', async () => {
  let late;
  undo = install({ answer: () => new Promise(done => { late = done; }) });
  const { flow } = chamber();
  Object.assign(game, { combo: 0, solvedInChamber: 0 });
  flow.useHint();
  $('add-again').click();
  await soon();
  try { flow.onCorrect({}, {}); } catch { /* the bare game has no rewards */ }
  const said = $('bubble-text').textContent;
  late('Too late');
  await soon();
  assert.equal($('add-again'), null);
  assert.equal($('bubble-text').textContent, said);
});

test('every helper is asked by its own button', async () => {
  const remove = ['a', 'b'].map(id => addHelper(id, { label: () => id, answer: async q => id + q }));
  const told = [], row = askRow(() => '!', text => told.push(text));
  document.body.append(row);
  $('add-b').click();
  await soon();
  $('add-a').click();
  await soon();
  assert.deepEqual(told, ['b!', 'a!']);
  remove.forEach(f => f());
});
