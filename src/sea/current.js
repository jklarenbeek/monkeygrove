import { button, say as s, sheet } from '../atlas/paper.js';
import { t } from '../i18n.js';
import { closeScreen } from '../screens/core.js';
import { activeProfile } from '../state.js';

// Another tab can save a newer game while a screen of the sea is open. Nothing may be written over it, and the
// child gets one way on: open the game again.
export function current(g, p) {
  if (p && g.profile === p && p === activeProfile()) return true;
  sheet(s('De groeiende zee', 'The growing sea'), `<p class="at-card" role="alert">${s('Het spel is ergens anders veranderd.', 'The game changed elsewhere.')}</p>
    ${button('sea-reload', t('ui.reload_game'), 'at-mint')}`, id => { if (id === 'sea-reload') location.reload(); }, closeScreen);
  return false;
}
