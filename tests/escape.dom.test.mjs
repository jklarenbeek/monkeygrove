// @vitest-environment happy-dom
import { beforeEach, expect, test, vi } from 'vitest';
import { leaveWithEscape } from '../src/screens/core.js';

const page = (html, own) => {
  document.body.innerHTML = `<div id="screens"><div class="screen" tabindex="-1">${html}</div></div>`;
  const root = document.querySelector('.screen');
  if (own) root.onkeydown = own;
  return root;
};
const press = (target, more) => {
  const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...more });
  target.dispatchEvent(e);
};
beforeEach(() => {
  removeEventListener('keydown', leaveWithEscape);
  addEventListener('keydown', leaveWithEscape);
});

test.each(['scr-back', 'atlas-close'])('Escape presses the back button #%s of the open page, once', id => {
  const root = page(`<button id="${id}">x</button><button id="other">y</button>`), back = vi.fn();
  root.querySelector('#' + id).onclick = back;
  press(root.querySelector('#other'));
  press(root.querySelector('#other'), { repeat: true });
  expect(back).toHaveBeenCalledTimes(1);
});

test('a page without a back button, with a key of its own or below an open window stays', () => {
  press(page('<button>x</button>').firstChild);
  const back = vi.fn(), own = vi.fn();
  let root = page('<button id="scr-back">x</button>', own);
  root.firstChild.onclick = back;
  press(root.firstChild);
  expect(own).toHaveBeenCalledTimes(1);
  root = page('<button id="scr-back">x</button><dialog open></dialog><select></select>');
  root.firstChild.onclick = back;
  press(root.firstChild);
  root.querySelector('dialog').remove();
  press(root.querySelector('select'));
  expect(back).not.toHaveBeenCalled();
});

test('the page that opens after a lesson closed itself does not close with the same key', () => {
  const back = vi.fn();
  const lesson = page('<button id="atlas-close">x</button>', () => {
    page('<button id="atlas-close">map</button>').firstChild.onclick = back;
  });
  press(lesson.firstChild);
  expect(back).not.toHaveBeenCalled();
});
