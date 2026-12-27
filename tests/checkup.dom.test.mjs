// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { setLang } from '../src/i18n.js';
import { showCheckup } from '../src/screens/checkup.js';

const q = selector => document.querySelector('#screens ' + selector);
const all = selector => [...document.querySelectorAll('#screens ' + selector)];
const type = keys => { for (const key of keys) q(`[data-np="${key}"]`).click(); };
const shown = () => q('#np-val').textContent.trim();

beforeEach(() => {
  document.body.innerHTML = '<div id="screens"></div><div id="toasts"></div>';
  setLang('en');
});
afterEach(() => vi.restoreAllMocks());

test('the school year is asked once and skipping ends the check', () => {
  const picked = [];
  let skipped = 0;
  const check = showCheckup({ packId: 'NL_PO', onSkip: () => { skipped++; } });
  assert.deepEqual(Object.keys(check), ['askGroep', 'askBirthday', 'showKleuter', 'presentItem', 'showDone']);
  check.askGroep({ onPick: groep => picked.push(groep) });
  assert.equal(all('[data-groep]').length, 9);
  q('[data-groep="5"]').click();
  q('[data-groep="6"]')?.click();
  assert.deepEqual(picked, [5], 'a double tap counts once');
  check.askGroep({ onPick: groep => picked.push(groep) });
  q('[data-groep="none"]').click();
  assert.deepEqual(picked, [5, null]);
  check.askGroep({ onPick() {} });
  q('#checkup-skip').click();
  assert.equal(skipped, 1);
  q('[data-groep="1"]').click();
  check.presentItem({ answer: 3, equation: '1 + 2 = ?' }, {}, () => {});
  assert.equal(q('#np-val'), null, 'nothing opens after the check ended');
});

test('a birthday is passed on only when it is a whole date', () => {
  const picked = [];
  const check = showCheckup({ packId: 'NL_PO' });
  const ask = () => check.askBirthday({ onPick: date => picked.push(date) });
  ask();
  q('#checkup-bday').value = '2018-06-15';
  q('#checkup-bday-ok').click();
  ask();
  q('#checkup-bday-ok').click();
  ask();
  q('#checkup-bday').value = '2018-06-15';
  q('#checkup-bday-later').click();
  assert.deepEqual(picked, ['2018-06-15', null, null]);
});

test('an item takes a typed number, names the mistake and measures the time', () => {
  let now = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const answers = [];
  const check = showCheckup({ packId: 'NL_PO', onStop() {} });
  const problem = { answer: 56, equation: '7 × 8 = ?', choices: [{ value: 54, tag: 'table_slip' }] };
  check.presentItem(problem, { count: 3 }, answer => answers.push(answer));
  assert.match(q('.checkup-notebook').textContent, /^❀❀❀✿$/);
  assert.ok(q('.placement-eq .slot'));
  type([1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(shown(), '1234567', 'seven digits at most');
  type(['del', 'del', 'del', 'del', 'del', 'del', 'del']);
  type(['ok']);
  assert.equal(answers.length, 0);
  now = 5200;
  type([5, 4, 'ok', 'ok', 6]);
  assert.deepEqual(answers, [{ value: '54', correct: false, tag: 'table_slip', ms: 4200 }]);
  assert.ok(all('button').every(button => button.disabled), 'a second answer is impossible');
  assert.equal(document.querySelectorAll('.toast').length, 1);
  check.presentItem(problem, { count: 4 }, answer => answers.push(answer));
  assert.equal(shown(), '');
  assert.ok(all('button').every(button => !button.disabled));
  now = 6000;
  type([0, 5, 6, 'ok']);
  assert.deepEqual(answers[1], { value: '056', correct: true, tag: 'correct', ms: 800 });
});

test('an answer that is not a whole number is picked from tiles, with fractions drawn', () => {
  const answers = [];
  const check = showCheckup({ packId: 'NL_PO', onStop: () => answers.push('stop') });
  const problem = { answer: '3/4', equation: '1/2 + 1/4 = ?', choices: [{ value: '3/4' }, { value: '2/6', tag: 'add_tops' }] };
  check.presentItem(problem, { count: 0 }, answer => answers.push([answer.value, answer.correct, answer.tag]));
  const drawn = place => all(place + ' .frac').map(f => [f.querySelector('.n').textContent, f.querySelector('.d').textContent].join('/'));
  assert.deepEqual(drawn('.placement-eq'), ['1/2', '1/4']);
  assert.deepEqual(drawn('.tile'), ['3/4', '2/6']);
  assert.equal(q('.placement-eq').textContent.replace(/\s+/g, ' ').trim(), '12 + 14 = ?');
  q('[data-value="2/6"]').click();
  assert.deepEqual(answers, [['2/6', false, 'add_tops']]);
  check.presentItem(problem, { count: 0 }, () => {});
  q('#checkup-stop').click();
  assert.deepEqual(answers.at(-1), 'stop');
});

test('the two closing cards start the game once', () => {
  let played = 0;
  const play = () => { played++; };
  const young = showCheckup({ packId: 'NL_PO' });
  young.showKleuter(play);
  q('#checkup-kleuter-play').click();
  q('#checkup-kleuter-play')?.click();
  const done = showCheckup({ packId: 'NL_PO' });
  done.showDone({ receipt: '🍌 +10', worldEmoji: '🌊' }, play);
  assert.match(q('.placement-step').textContent, /\+10/);
  q('#checkup-done-play').click();
  assert.equal(played, 2);
});
