import { phrase } from '../i18n/text.js';
import { render } from '../screens/core.js';
import { settings } from '../state.js';
import { audio } from '../audio.js';

export const say = (...args) => phrase(settings().lang, ...args);
export const button = (key, text, cls = '') => `<button type="button" class="${cls}" id="${key}">${text}</button>`;
// The longest word decides how large the letters can be: no word is cut in two.
export const fitting = (name, gap = /\s+/) => `<span style="--long:${Math.max(...name.split(gap).map(word => word.length))}">${name}</span>`;

// A sum stays on one line, and so do a small picture and its word. A sum of words that is too long goes on
// with its sign in front. Only the words between the tags change.
const glued = text => text.replace(/([\d?%]) (?=[−+×÷=] (?:🍌|🪙 )?[\d?])/g, '$1\u00a0').replace(/([−+×÷=]|🪙|🍲) (?=\S)/g, '$1\u00a0').replace(/ (?=[−+]\d)/g, '\u00a0');
export const whole = html => html.replace(/>[^<]+/g, glued);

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

export function choices(answer, salt) {
  const answers = [answer, answer + 2, Math.max(0, answer - 1)];
  if (answer === 0) answers[2] = 4;
  const start = (answer * 13 + salt * 5) % 3;
  return '<div class="at-answers">' + answers.map((_, i) => {
    const n = answers[(start + i) % 3];
    return button('answer-' + n, n);
  }).join('') + '</div>';
}
