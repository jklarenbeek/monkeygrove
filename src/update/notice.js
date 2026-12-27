// What a player sees of a new version. On the start screen the game changes by itself.
// During play nothing is interrupted: a button waits on the island.
import { t } from '../i18n.js';
import { persistNow } from '../state.js';

const update = () => globalThis.groveUpdate;

// Settings can only look for a new version where the game is installed as an app or page.
export const canLook = () => !!update();
export const lookForUpdate = () => {
  persistNow();
  return update().look();
};

// The start screen calls this each time it opens. Returns true when the page reloads.
export const refreshOnTitle = () => update()?.state === 'ready' && update().apply(true);

export function drawUpdate() {
  const state = update()?.state, title = document.querySelector('.attract-version'), button = document.getElementById('btn-update');
  if (title) {
    title.querySelector('span')?.remove();
    if (state === 'coming') title.insertAdjacentHTML('afterbegin', `<span role="status">✨ ${t('ui.update_coming')} · </span>`);
  }
  if (!button) return;
  button.classList.toggle('hidden', state !== 'ready');
  button.lastElementChild.textContent = t('ui.update_ready');
}

export function watchUpdates(game) {
  if (!update()) return;
  document.getElementById('btn-update').onclick = () => { persistNow(); update().apply(); };
  window.addEventListener('groveupdate', event => {
    const free = game.mode === 'title' && document.querySelector('#screens .attract-screen') && !document.querySelector('dialog[open]');
    if (['ready', 'stuck'].includes(event.detail) && !free) event.preventDefault();
    drawUpdate();
  });
  drawUpdate();
}
