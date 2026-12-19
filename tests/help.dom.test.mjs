// @vitest-environment happy-dom
// Help under "For parents": the switch for the last steps is off until a parent turns
// it on, off means nothing is kept and nothing is fetched, and a help desk from outside
// gets the steps only when the parent chose that.
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { mountGameShell } from './game-shell.mjs';
import { createProfile, loadSave, selectProfile } from '../src/state.js';
import { setLang } from '../src/i18n.js';
import { helpTexts, subjects } from '../src/help/texts.js';
import { languages, baseLanguage } from '../src/locales.js';

const recorderLoads = vi.hoisted(() => ({ count: 0 }));
vi.mock('../src/steps-recorder.js', async original => {
  recorderLoads.count++;
  return original();
});

const $ = id => document.getElementById(id);
let steps, openings, parents, undo;

beforeEach(async () => {
  vi.resetModules();
  recorderLoads.count = 0;
  mountGameShell();
  localStorage.clear();
  loadSave();
  setLang('en');
  steps = await import('../src/steps.js');
  openings = await import('../src/openings.js');
  parents = await import('../src/screens/parents.js');
  undo = null;
});
afterEach(() => undo?.());

const show = () => parents.showParents({ profile: selectProfile(createProfile('Zebra', { lang: 'en' }).id), report: null, onClose() {} });
const card = () => document.querySelector('[data-help]');

test('off is off: no entry in the browser, no step kept, and the recorder is never loaded', async () => {
  await steps.startSteps();
  steps.worldStep('tide', 'started');
  steps.placeStep('ferry');
  steps.forgetSteps();
  expect(await steps.allowSteps(false)).toBe(false);
  expect([steps.stepsOn(), steps.lastSteps(), steps.stepsMessage(), localStorage.getItem(steps.STEPS_KEY), recorderLoads.count]).toEqual([false, [], null, null, 0]);
  expect(Object.keys(localStorage).filter(key => key.includes('step'))).toEqual([]);
});

test('a parent turns the steps on, reads them in plain words, and turning them off removes them', async () => {
  show();
  expect(card().querySelectorAll('details.help-subject').length).toBe(6);
  expect(card().querySelector('ol')).toBe(null);
  expect($('help-steps').textContent).toBe('Keep the last steps');
  $('help-steps').click();
  await vi.waitFor(() => expect($('help-steps').textContent).toBe('Stop, and remove them'));
  expect([steps.stepsOn(), recorderLoads.count, $('help-steps').textContent, card().textContent.includes('No steps yet.')]).toEqual([true, 1, 'Stop, and remove them', true]);

  steps.placeStep('island');
  steps.worldStep('tide', 'started');
  steps.worldStep('tide', 'helped');
  steps.worldStep('tide', 'finished');
  steps.placeStep('ferry');
  // Only names of the list are kept: an addition, a save or a typing error leaves no trace.
  steps.placeStep('add-something');
  steps.placeStep('constructor');
  steps.worldStep('__proto__', 'started');
  steps.worldStep('tide', 'shouted');
  expect(steps.lastSteps().map(([name, result]) => name + ' ' + result)).toEqual(
    ['place.island started', 'world.tide started', 'world.tide helped', 'world.tide finished', 'place.ferry started']);
  show();
  expect([...card().querySelectorAll('ol li')].map(li => li.textContent)).toEqual(
    ['Dot’s ferry: opened', 'Tide Pools: puzzle finished', 'Tide Pools: asked for a hint', 'Tide Pools: opened', 'The island: opened']);

  // The entry in the browser holds names, results and seconds. No name of a child, and nothing else.
  const kept = localStorage.getItem(steps.STEPS_KEY);
  expect(kept).not.toContain('Zebra');
  // `at` is the moment of the last step, to count the seconds to the next one.
  expect(Object.keys(JSON.parse(kept)).sort()).toEqual(['at', 'counts', 'days', 'latest', 'steps', 'version']);
  expect([JSON.parse(kept).counts, JSON.parse(kept).days]).toEqual([false, []]);
  expect(JSON.parse(kept).latest.every(step => step.length === 3 && typeof step[2] === 'number')).toBe(true);
  // It survives a new start of the game, because the entry is there.
  vi.resetModules();
  const again = await import('../src/steps.js');
  expect(again.stepsOn()).toBe(false);
  await again.startSteps();
  expect([again.stepsOn(), again.lastSteps().length]).toEqual([true, 5]);
  // Removing an explorer forgets the steps and keeps the switch.
  again.forgetSteps();
  expect([again.stepsOn(), again.lastSteps()]).toEqual([true, []]);
  again.placeStep('stage');
  expect(await again.allowSteps(false)).toBe(false);
  expect([again.stepsOn(), again.lastSteps(), localStorage.getItem(again.STEPS_KEY)]).toEqual([false, [], null]);
});

test('without a help desk there is no button to ask, and a desk gets the steps only when the parent says so', async () => {
  show();
  expect(card().querySelectorAll('button').length).toBe(1);
  expect(card().querySelector('input')).toBe(null);

  const asked = [];
  undo = openings.addHelpDesk('desk', { label: () => 'Ask <us>', open: given => asked.push(given) });
  await steps.allowSteps(true);
  steps.worldStep('garden', 'started');
  show();
  expect($('add-desk').textContent).toBe('Ask <us>');
  $('add-desk').click();
  expect(asked).toEqual([{ steps: null }]);
  card().querySelector('input[type=checkbox]').click();
  $('add-desk').click();
  expect(asked[1]).toEqual({ steps: { format: 'steps/1', product: 'monkeygrove', version: expect.stringMatching(/^\d+\.\d+\.\d+$/), steps: [['world.garden', 'started', 0]] } });
  // Turning the steps off also takes the choice back.
  $('help-steps').click();
  await vi.waitFor(() => expect($('help-steps').textContent).toBe('Keep the last steps'));
  $('add-desk').click();
  expect(asked[2]).toEqual({ steps: null });
  // A desk that breaks stays away, and the page stays.
  undo();
  undo = openings.addHelpDesk('broken', { label() { throw new Error('no label'); }, open() {} });
  const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
  show();
  expect(card().querySelectorAll('button').length).toBe(1);
  quiet.mockRestore();
});

test('every language of the game has every help text, with the same places to fill in', () => {
  const keys = Object.keys(helpTexts.en), slots = text => (text.match(/\{\w+\}/g) ?? []).sort().join();
  expect(Object.keys(languages).map(baseLanguage).filter(lang => !helpTexts[lang])).toEqual([]);
  for (const [lang, table] of Object.entries(helpTexts)) {
    expect(Object.keys(table), lang).toEqual(keys);
    for (const key of keys) {
      expect(table[key].trim().length > 0, `${lang} ${key}`).toBe(true);
      expect(slots(table[key]), `${lang} ${key}`).toBe(slots(helpTexts.en[key]));
    }
  }
  expect(subjects.flatMap(id => ['q.' + id, 'a.' + id]).filter(key => !keys.includes(key))).toEqual([]);
});
