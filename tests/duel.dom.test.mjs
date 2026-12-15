// @vitest-environment happy-dom
import { beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { setLang } from '../src/i18n.js';
import { createProfile, loadSave } from '../src/state.js';
import { parseCode, showDuelSetup } from '../src/duel.js';

const q = selector => document.querySelector('#screens ' + selector);
const all = selector => [...document.querySelectorAll('#screens ' + selector)];
let titles;

beforeEach(() => {
  document.body.innerHTML = '<div id="screens"></div><div id="toasts"></div>';
  localStorage.clear();
  loadSave();
  setLang('en');
  titles = 0;
  for (const name of ['Bo & <Li>', 'Sam', 'Noor']) createProfile(name, { lang: 'en' });
  showDuelSetup({ showTitle: () => { titles++; } });
});
const chosen = () => all('[data-pid].equipped .t-name').map(n => n.textContent);

test('two players and a world are picked, and the last two choices count', () => {
  assert.deepEqual(all('[data-pid] .t-name').map(n => n.textContent), ['Bo & <Li>', 'Sam', 'Noor']);
  assert.equal(q('#duel-start').disabled, true);
  all('[data-pid]')[0].click();
  assert.equal(q('#duel-start').disabled, true);
  all('[data-pid]')[1].click();
  assert.equal(q('#duel-start').disabled, false);
  all('[data-pid]')[2].click();
  assert.deepEqual(chosen(), ['Sam', 'Noor']);
  all('[data-pid]')[2].click();
  assert.deepEqual(chosen(), ['Sam']);
  q('#duel-back').click();
  assert.equal(titles, 1);
});

test('a new code can be read back, and a wrong code starts nothing', () => {
  q('[data-world="tide"]').click();
  q('#code-make').click();
  assert.equal(parseCode(q('#code-out').textContent).world, 'tide');
  assert.equal(q('#code-in').value, q('#code-out').textContent);
  q('#code-in').value = 'nothing';
  q('#code-in').dispatchEvent(new Event('input', { bubbles: true }));
  q('#code-play').click();
  assert(q('#code-in').isConnected);
  q('#code-in').value = 'g3-k7qz2';
  q('#code-in').dispatchEvent(new Event('input', { bubbles: true }));
  q('#code-play').click();
  assert.equal(q('#code-in'), null);
  assert(q('#duel-go'));
});

test('choosing a player or a world keeps the code, the place and the focus', () => {
  q('#code-make').click();
  const code = q('#code-out').textContent, screen = q('.screen');
  screen.scrollTop = 200;
  all('[data-pid]')[0].click();
  assert(screen.isConnected, 'the same screen stays open');
  assert.equal(q('#code-in').value, code);
  assert.equal(q('#code-out').textContent, code);
  q('#code-in').value = 'G3-K7';
  q('#code-in').dispatchEvent(new Event('input', { bubbles: true }));
  const world = q('[data-world="vines"]');
  world.focus();
  world.click();
  assert.equal(q('#code-in').value, 'G3-K7', 'a half typed code stays');
  assert.equal(document.activeElement.dataset.world, 'vines');
  assert.equal(screen.scrollTop, 200);
});
