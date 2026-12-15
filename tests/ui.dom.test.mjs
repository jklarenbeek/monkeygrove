// @vitest-environment happy-dom
// The rules that let screens drawn from data and HTML screens share one host.
import { beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { open, rich } from '../src/ui.js';
import { closeScreen, render } from '../src/screens/core.js';
import { audio } from '../src/audio.js';
import { mountGameShell } from './game-shell.mjs';

const host = () => document.getElementById('screens');
const q = selector => host().querySelector(selector);
const button = (id, on, ...text) => ['button', { id, on: { click: on } }, ...text];

beforeEach(() => {
  mountGameShell();
  closeScreen();
});

test('an action repaints the same elements, so focus and the language dialog stay', () => {
  let n = 0;
  const add = vi.fn((by, event) => { n += by; assert.equal(event.type, 'click'); });
  open(() => [['h2', {}, 'Teller'], button('one', { action: 'add', with: 2 }, n), n > 2 && ['p', {}, 'veel']], { add },
    { className: 'test-screen' });
  const root = q('.screen.test-screen'), one = q('#one'), dialog = document.createElement('dialog');
  assert.equal(document.activeElement, root);
  assert.equal(root.tabIndex, -1);
  root.append(dialog);
  one.focus();
  one.scrollIntoView = vi.fn();
  one.click();
  one.click();
  assert.deepEqual(one.scrollIntoView.mock.calls, [[{ block: 'nearest' }], [{ block: 'nearest' }]]);
  assert.equal(add.mock.calls.length, 2);
  assert.equal(q('#one'), one);
  assert.equal(one.textContent, '4');
  assert.equal(document.activeElement, one);
  assert.equal(q('p').textContent, 'veel');
  assert.equal(dialog.parentNode, root);
});

test('a screen opened by an action is the only one shown, and the old view never runs again', () => {
  for (const next of [() => open(() => [['h2', {}, 'Nieuw']], {}), () => render('<h2>Nieuw</h2>')]) {
    const old = vi.fn(() => [['h2', {}, 'Oud'], button('go', 'go')]);
    open(old, { go: next });
    q('#go').click();
    assert.equal(old.mock.calls.length, 1);
    assert.equal(host().children.length, 1);
    assert.equal(q('h2').textContent, 'Nieuw');
    assert.equal(document.activeElement, q('.screen'));
  }
});

test('a late change draws while the screen is open and does nothing after it was replaced', () => {
  let text = 'wacht';
  const view = vi.fn(() => [['p', {}, text]]), draw = open(view, {}), root = q('.screen');
  text = 'klaar';
  assert.equal(draw(), root);
  assert.equal(q('p').textContent, 'klaar');
  render('<p>ander scherm</p>');
  assert.equal(draw(), root);
  assert.equal(view.mock.calls.length, 2);
  assert.equal(host().innerHTML.includes('klaar'), false);
  assert.equal(q('p').textContent, 'ander scherm');
});

test('closing is harmless twice, and only an open screen covers the HUD', () => {
  const overlay = vi.spyOn(audio, 'overlay'), hud = document.getElementById('hud');
  open(() => [button('close', 'close')], { close: () => { closeScreen(); closeScreen(); } }, { music: 'quiet' });
  assert.equal(overlay.mock.calls.at(-1)[0], 'quiet');
  assert.equal(hud.inert, true);
  q('#close').click();
  assert.equal(host().childNodes.length, 0);
  assert.equal(hud.inert, false);
  assert.equal(overlay.mock.calls.at(-1)[0], null);
  overlay.mockRestore();
});

test('a name is text, and only bold from our own messages becomes an element', () => {
  const name = 'Bo & <Li>';
  open(() => [['h2', { title: name }, name], ['p', {}, rich('Een <b>groot</b> en <b>klein</b> eiland')]], {});
  assert.equal(q('h2').textContent, name);
  assert.equal(q('h2').title, name);
  assert.equal(q('h2').children.length, 0);
  assert.equal(q('p').innerHTML, 'Een <b>groot</b> en <b>klein</b> eiland');
  assert.deepEqual(rich('gewoon <i>'), [null, 'gewoon <i>']);
});

// The panels of the island are not part of the first download.
async function title(panels) {
  vi.resetModules();
  vi.doMock('../src/screens/panels.js', panels);
  vi.doMock('../src/atlas/map.js', () => ({}));
  const { showTitle, openSettings } = await import('../src/appflow.js');
  const game = {
    flowToken: 0, setScene() {}, clearPlace() {}, startHub: vi.fn(), hub: { buildAttractIsland() {} },
  };
  showTitle(game);
  return { game, openSettings };
}

test('without the panels, Settings and Play show the load error and the title keeps working', async () => {
  const { game } = await title(() => { throw new TypeError('offline'); });
  for (const id of ['#start-settings', '#attract-start']) {
    q(id).click();
    const dialog = await vi.waitUntil(() => document.querySelector('dialog.activity-error[open]'));
    dialog.close();
    assert.ok(q('#attract-start').isConnected);
    assert.equal(game.panels, undefined);
  }
  assert.equal(game.startHub.mock.calls.length, 0);
});

test('Settings that load late never cover a newer screen', async () => {
  let ready;
  const loading = new Promise(done => { ready = done; }), showSettings = vi.fn();
  const { game, openSettings } = await title(async () => { await loading; return { showSettings }; });
  q('#start-settings').click();
  render('<h2>Kies een speler</h2>');
  ready();
  await new Promise(done => setTimeout(done, 30));
  assert.equal(showSettings.mock.calls.length, 0);
  assert.equal(q('h2').textContent, 'Kies een speler');
  await openSettings(game);
  assert.equal(showSettings.mock.calls.length, 1);
});
