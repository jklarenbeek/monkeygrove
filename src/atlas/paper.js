import { phrase } from '../i18n/text.js';
import { glued, render, whole } from '../screens/core.js';
import { settings } from '../state.js';
import { audio } from '../audio.js';

export const say = (...args) => phrase(settings().lang, ...args);
export const button = (key, text, cls = '') => `<button type="button" class="${cls}" id="${key}">${text}</button>`;
// The longest word decides how large the letters can be: no word is cut in two.
export const fitting = (name, gap = /\s+/) => `<span style="--long:${Math.max(...name.split(gap).map(word => word.length))}">${name}</span>`;

// A place to go or a thing to do, for a `.at-cards` list: a picture, its name and how far you are.
export const card = (key, icon, name, cls = '', count = '') => button(key,
  `<i aria-hidden="true">${icon}</i><span>${name}${count === '' ? '' : `<small>${count}</small>`}</span>`, cls);

export function sheet(title, content, act, back, cls = '', music = null) {
  const close = back ? button('atlas-close', '‹', 'at-back') : '';
  const root = render(`<section class="at-paper">
    <header>${close}<h2>${title}</h2></header>${whole(content)}
    <p class="at-note" role="status" hidden></p></section>`, 'at-screen ' + cls, music);
  if (back) root.querySelector('#atlas-close').ariaLabel = say('Terug', 'Back');
  // A canvas pointerup can open this sheet before Chrome sends the same
  // finger's click. Only accept a touch that began on this sheet. Keyboard,
  // assistive and programmatic clicks need no pointer.
  let touched = false;
  root.onpointerdown = () => { touched = true; };
  root.onpointercancel = () => { touched = false; };
  root.onclick = e => {
    if (e.pointerType === 'touch' && e.detail && !touched) return;
    touched = false;
    const b = e.target.closest('button');
    if (!b || b.disabled || !root.isConnected) return;
    audio.sfx('click');
    if (b.id === 'atlas-close') back();
    else act(b.id, b);
  };
  return root;
}

export function tip(message) {
  const note = document.querySelector('.at-note');
  if (!note) return;
  note.hidden = false;
  note.textContent = glued(message);
  note.scrollIntoView({ block: 'nearest' });
}

// Three answers with the same steps between them, so that neither the middle one nor the gaps give the
// right one away. It is the smallest, the middle or the largest, on any of the three buttons. The same
// sum shows the same buttons.
const SETS = [[0, 1, 3], [-1, 0, 2], [-3, -2, 0]];
export function answers(answer, salt) {
  let n = Math.imul(answer + 7, 374761393) ^ Math.imul(salt + 3, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n = (n ^ (n >>> 16)) >>> 0;
  const list = SETS[n % (answer > 2 ? 3 : answer > 0 ? 2 : 1)].map(step => answer + step), first = (n >>> 8) % 3;
  if (n & 65536) list.reverse();
  return [0, 1, 2].map(i => list[(first + i) % 3]);
}
export const choices = (answer, salt) => '<div class="at-answers">'
  + answers(answer, salt).map(n => button('answer-' + n, n)).join('') + '</div>';
