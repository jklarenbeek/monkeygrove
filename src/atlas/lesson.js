import { t } from '../i18n.js';
import { closeScreen } from '../screens/core.js';
import { button, sheet } from './paper.js';
import { gardenTarget } from './seedprize.js';

// The lesson owns the saved prize. Visiting the garden only redraws the
// existing result on return, keeping the child's choices and next steps.
export function lessonSheet({ g, game, current, draw, exit }, title, body, act, style = 'at-orders') {
  const { seed } = gardenTarget(g.profile, game.prize);
  const root = sheet(title, body, id => {
    if (id !== 'lesson-plant') return act(id);
    if (!current() || g.mode !== 'hub') return closeScreen();
    if (seed) g.atlas.openGarden(g, seed, () => {
      if (current() && g.mode === 'hub') draw();
      else closeScreen();
    });
  }, exit, style, 'yard');
  if (seed) {
    const receipt = root.querySelector('.at-receipt[role=status]');
    receipt.insertAdjacentHTML('afterend', button('lesson-plant', '🌱 ' + t('result.plant'), 'at-mint'));
    root.querySelector('#lesson-plant').focus();
  }
  root.onkeydown = e => {
    if (e.key === 'Escape' && !e.repeat && root.isConnected) {
      e.preventDefault();
      exit();
    }
  };
  return root;
}
