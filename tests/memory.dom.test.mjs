// @vitest-environment happy-dom
import { test, beforeEach } from 'vitest';
import assert from 'node:assert/strict';
import { setLang } from '../src/i18n.js';
import {
  showWalkStep, showWalkDone, showProbeItem, showProbeDone, showMemory,
} from '../src/screens/memory.js';

const q = selector => document.querySelector('#screens ' + selector);
const all = selector => [...document.querySelectorAll('#screens ' + selector)];
const type = keys => { for (const key of keys) q(`[data-np="${key}"]`).click(); };
const shown = () => q('#mem-np-val').textContent.trim();

beforeEach(() => {
  document.body.innerHTML = '<div id="screens"></div><div id="toasts"></div>';
  setLang('en');
});

test('a walk stop keeps the typed digits, takes four at most and clears a wrong answer', () => {
  const answers = [];
  let left = 0;
  showWalkStep({
    step: 6, index: 2, total: 5, lociId: 'shop',
    onSubmit: value => { answers.push(value); return value === '18'; }, onExit: () => { left++; },
  });
  assert.equal(q('.placement-eq').textContent.replaceAll('\u00a0', ' '), '12 + 6 = ?');
  type(['ok']);
  assert.deepEqual(answers, [], 'nothing typed is not an answer');
  const key = q('[data-np="1"]');
  type([1, 2, 3, 4, 5]);
  assert.equal(shown(), '1234');
  type(['del', 'del']);
  assert.equal(shown(), '12');
  assert.equal(q('[data-np="1"]'), key, 'the keys stay where they are');
  type(['ok']);
  assert.equal(shown(), '');
  type([1, 8, 'ok']);
  assert.deepEqual(answers, ['12', '18']);
  q('#mem-walk-exit').click();
  assert.equal(left, 1);
});

test('the path above a stop has the numbers that were counted, and never the one that is asked', () => {
  const places = ['gemtree', 'shop', 'nest', 'mimi', 'bridge'];
  for (let index = 0; index < places.length; index++) {
    showWalkStep({ step: 7, index, total: 5, lociId: places[index], places });
    const said = q('.walk-art').textContent;
    assert.deepEqual((said.match(/\d+/g) || []).map(Number), [7, 14, 21, 28, 35].slice(0, index));
    assert.equal(said.split('?').length, 2, 'one place asks');
  }
});

test('the first stop asks for the first number of the walk', () => {
  showWalkStep({ step: 4, index: 0, total: 5, lociId: 'nest' });
  assert.match(q('.placement-eq').textContent, /4/);
  assert.doesNotMatch(q('.placement-eq').textContent, /0 \+ 4/);
});

test('a probe question accepts every answer and opens the next one empty', () => {
  const answers = [];
  const ask = index => showProbeItem({
    index, total: 2, a: 7, b: 8 + index, onExit() {},
    onSubmit: value => { answers.push(value); if (!index) ask(1); },
  });
  ask(0);
  assert.equal(q('.placement-eq').textContent.replaceAll('\u00a0', ' '), '7 × 8 = ?');
  type([5, 4, 'ok']);
  assert.equal(q('.placement-eq').textContent.replaceAll('\u00a0', ' '), '7 × 9 = ?');
  assert.equal(shown(), '', 'no digit of the last question is left');
  type([6, 3, 'ok']);
  assert.deepEqual(answers, ['54', '63']);
});

test('both closing cards lead home and the walk shows its code as text', () => {
  let home = 0;
  showWalkDone({ correct: 4, total: 5, code: 'MW6-5', onClose: () => { home++; } });
  assert.equal(q('.placement-step').textContent, 'MW6-5');
  q('#mem-walk-home').click();
  showWalkDone({ correct: 4, total: 5, onClose() {} });
  assert.equal(q('.placement-step'), null);
  showProbeDone({ n: 8, ok: 6, phase: 'post', onClose: () => { home++; } });
  assert.match(q('.tagline').textContent, /6/);
  q('#mem-probe-home').click();
  assert.equal(home, 2);
});

test('the memory book starts walks and codes and moves a fact to another landmark', () => {
  const log = [];
  showMemory({
    anchors: [{ factKey: '6x8', lociId: 'shop' }, { factKey: '7x8', lociId: 'nest' }],
    loci: ['shop', 'nest', 'mimi'], walkSteps: [2, 5], probe: true,
    onSwap: (...args) => log.push(['swap', ...args]), onStartWalk: step => log.push(['walk', step]),
    onPlayCode: code => log.push(['code', code]), onProbe: () => log.push(['probe']), onClose: () => log.push(['close']),
  });
  const select = q('[data-swap="7x8"]');
  assert.deepEqual(all('[data-swap]').map(s => s.value), ['shop', 'nest']);
  assert.match(all('.s-name')[0].textContent.replaceAll('\u00a0', ' '), /6 × 8 = 48/);
  const code = q('#mem-code-in');
  code.value = 'mw7-5';
  select.value = 'mimi';
  select.dispatchEvent(new Event('change', { bubbles: true }));
  assert.equal(q('[data-swap="7x8"]').value, 'mimi', 'the choice stays on screen');
  assert.equal(q('#mem-code-in'), code);
  assert.equal(code.value, 'mw7-5', 'a half-typed code survives another choice');
  q('#mem-code-play').click();
  q('[data-walk="5"]').click();
  q('#mem-probe').click();
  q('#scr-back').click();
  assert.deepEqual(log, [['swap', '7x8', 'mimi'], ['code', 'mw7-5'], ['walk', 5], ['probe'], ['close']]);
});

test('a player without anchors or walks gets an empty book', () => {
  showMemory({ onClose() {} });
  for (const selector of ['[data-swap]', '[data-walk]', '#mem-code-in', '#mem-probe']) assert.equal(q(selector), null);
});
