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
export const TRAIL_EMOJI = { sparkle: '✨', petal: '🌸', bubble: '🫧', star: '⭐', grove: '🍃' };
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

export function backBtn(onBack, label = null) {
  return `<button class="round-btn screen-close" id="scr-back" aria-label="${esc(t('nav.back'))}">${label || '✖️'}</button>`;
}

export function flash(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  $('toasts').appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
