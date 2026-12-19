import { t } from '../i18n.js';
import { placeStep } from '../steps.js';

// An open tab can outlive the version of the game in the offline cache.
// Never reload automatically. A player may want to keep playing on the island.
function showLoadError() {
  if (document.querySelector('dialog.activity-error[open]')) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'activity-error';
  dialog.setAttribute('aria-labelledby', 'activity-error-title');
  dialog.innerHTML = `<form method="dialog">
    <h2 id="activity-error-title">${t('ui.activity_error')}</h2>
    <button class="btn soft" value="back" autofocus>${t('nav.back')}</button>
    <button class="btn green" value="reload">${t('ui.reload_game')}</button>
  </form>`;
  dialog.onkeydown = e => e.stopPropagation();
  dialog.onclose = () => {
    dialog.remove();
    if (dialog.returnValue === 'reload') location.reload();
  };
  document.body.append(dialog);
  dialog.showModal();
}

// Only handle the import itself. Errors inside an activity should stay visible
// to developers. A player who has moved on should see no late error or screen.
export async function loadActivity(pending, current) {
  let mod;
  try {
    mod = await pending;
  } catch {
    if (current()) showLoadError();
    return null;
  }
  return current() ? mod : null;
}

export async function enterScene(game, entry, id, params) {
  if (entry.canEnter && !entry.canEnter(game, params)) return false;
  const token = ++game.flowToken;
  const current = () => token === game.flowToken;
  const mod = await loadActivity(entry.load(), current);
  if (!mod) {
    // The first ferry has no previous playable scene to return to.
    if (current() && game.mode === 'title' && id === 'ferry') game.startHub();
    return false;
  }
  // The HUD and the mode must agree even if the import fails. In particular
  // the map button requires hub mode whenever the island is still on screen.
  const scene = entry.make(mod, game, params);
  game.mode = id;
  game.setScene(scene);
  placeStep(id);
  return scene.enter();
}
