// Shared spine for every full-screen DOM overlay: the #screens host, which screen
// owns it, the render helper for HTML screens, the close button, the toast flash,
// HTML escaping, and the emoji lookup tables. Screens drawn from data use ../ui.js.
import { audio } from '../audio.js';
import { t } from '../i18n.js';

const $ = (id) => document.getElementById(id);
const host = () => $('screens');

export const PET_EMOJI = {
  monkey: '🐵', mimi: '🐒',
  bunny: '🐰', duckling: '🐥', kitten: '🐱', piglet: '🐷',
  redpanda: '🦊', turtle: '🐢', owl: '🦉', dragon: '🐉',
};
export const HAT_EMOJI = {
  cap: '🧢', bow: '🎀', crown: '👑', flowercrown: '🌸',
  beanie: '🧶', wizard: '🧙‍♂️', pirate: '🏴‍☠️', party: '🥳',
};
export const WORLD_EMOJI = { tide: '🌊', garden: '🌱', stump: '🥥', vines: '🍇' };

let release = null;

// One screen owns the host at a time. `stop` ends the updates of a screen that is
// drawn from data, so it can never repaint or empty a newer one.
export function own(music = null, stop = null, open = true) {
  const previous = release;
  release = null;
  previous?.();
  release = stop;
  audio.overlay(music);
  for (const id of ['hud', 'top-stack']) if ($(id)) $(id).inert = open;
}

export function closeScreen() {
  own(null, null, false);
  host().innerHTML = '';
}

export function render(html, extraClass = '', music = null) {
  own(music);
  const className = ['screen', extraClass].filter(Boolean).join(' ');
  host().innerHTML = `<div class="${className}">${html}</div>`;
  const el = host().firstElementChild;
  // move keyboard/screen-reader focus into the freshly opened screen
  el.tabIndex = -1;
  el.focus?.({ preventScroll: true });
  return el;
}

export function backBtn() {
  return `<button class="round-btn screen-close" id="scr-back" aria-label="${esc(t('nav.back'))}">✖️</button>`;
}

// Escape is the back button of the open page. Lessons and games with a key of their own (`onkeydown`)
// go back by themselves; the page that opens after that must not close with the same key.
export function leaveWithEscape(e) {
  if (e.key !== 'Escape' || e.repeat || e.defaultPrevented || document.querySelector('dialog[open]')) return;
  const page = host()?.querySelector('.screen');
  if (!page || page.onkeydown || e.target.matches?.('select') || !(page.contains(e.target) || e.target === document.body)) return;
  const back = page.querySelector('#scr-back, #atlas-close');
  if (!back || back.disabled) return;
  e.preventDefault();
  back.click();
}

export function flash(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  $('toasts').appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

// A sum stays on one line, and so do a small picture and its word. A long sum, and a sum of words,
// goes on with its sign in front. In HTML only the words between the tags change.
const SUM = /(?:€|🍌|🪙 )?[\d?][\d.,/%]*(?: [−+×÷=] (?:€|🍌|🪙 )?[\d?][\d.,/%]*)+/g;
export const glued = text => text.replace(SUM, sum => sum.length > 22 ? sum : sum.replaceAll(' ', '\u00a0'))
  .replace(/([−+×÷=]|🪙|🍲) (?=\S)/g, '$1\u00a0').replace(/ (?=[−+]\d)/g, '\u00a0');
export const whole = html => html.replace(/>[^<]+/g, glued);

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
