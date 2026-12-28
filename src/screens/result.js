// Chamber result: tap the chest to reveal the rewards, then choose Next or Home.
import { open, heading, button } from '../ui.js';
import { t } from '../i18n.js';
import { audio } from '../audio.js';
import { chestArt, sparks } from './chest-art.js';
import { shown } from './figures.js';

export function showChestRetry(retry, leave) {
  const draw = open(() => [
    ['div', { class: 'card', role: 'alert' }, t('business.save_failed')],
    button('res-retry', 'green', 'retry', '🎁 ' + t('result.retry')),
    button('res-leave', 'soft', 'leave', t('result.leave')),
  ], { retry, leave }, { className: 'chest-retry' });
  draw().querySelector('#res-retry').focus();
}

// `hat` is the picture of the player wearing a hat that was in the chest. `friends()` gives the
// pictures of the explorer and the pet. They wait beside the chest and jump when it opens.
export function showResult({ rewards, hat, friends = () => [], onGarden, guided = false, wonder = null, onWonderOpen, onNext, onHome }) {
  let opened = false, told = false;
  const when = (on, name) => on ? name : name + ' hidden';
  const actions = [button('res-next', guided ? 'soft' : 'green', 'next', `${t('result.next')} →`),
    button('res-home', guided ? 'green' : 'soft', 'home', guided ? `🌷 ${t('quest.reward')}` : `🏝️ ${t('result.home')}`)];
  if (guided) actions.reverse();
  if (onGarden) actions.push(button('res-garden', 'soft', 'garden', '🌱 ' + t('result.plant')));
  const draw = open(() => [
    ['div', { style: 'flex:1' }],
    heading(t('result.title')),
    ['div', { class: opened ? 'chest-spot opened' : 'chest-spot' },
      ['span', { class: 'chest-light', 'aria-hidden': 'true' }],
      ['button', { type: 'button', id: 'result-chest', 'aria-label': t('result.tap_chest'), disabled: opened, on: { click: 'chest' }, innerHTML: chestArt }],
      ['span', { class: 'chest-sparks', 'aria-hidden': 'true', innerHTML: opened ? sparks : '' }],
      friends().map(art => ['span', { class: 'chest-friend', 'aria-hidden': 'true', innerHTML: art || '' }])],
    ['div', { class: when(!opened, 'tagline'), id: 'chest-hint' }, t('result.tap_chest')],
    ['div', { class: when(opened, 'reward-row'), id: 'reward-row' },
      opened && hat && ['div', { class: 'reward-item won-hat cheer' }, shown(hat, 'cheer-friend')],
      opened && rewards.map((reward, i) => ['div', { class: 'reward-item', style: `--n:${i}` }, reward])],
    // A gentle "did you know?" about what just happened. It only appears after the
    // chest, so it never competes with the reward, and Next always skips it.
    wonder && [button('result-wonder', when(opened && !told, 'soft'), 'wonder', `✨ ${t('result.wonder')}`, { style: 'margin-top:12px' }),
      ['div', { class: when(told, 'card'), id: 'wonder-card', style: 'max-width:400px;margin:10px auto;text-align:center' },
        wonderText(wonder)]],
    ['div', { class: when(opened, 'menu-row'), id: 'result-btns', style: 'margin-top:18px' },
      actions],
    ['div', { style: 'flex:2' }],
  ], {
    chest() {
      opened = true;
      audio.sfx('chest');
      const next = draw().querySelector(guided ? '#res-home' : '#res-next');
      next.focus({ preventScroll: true });
      requestAnimationFrame(() => { if (next.isConnected) next.scrollIntoView?.({ block: 'nearest' }); });
    },
    wonder() {
      told = true;
      audio.sfx('correct');
      onWonderOpen?.(wonder.id);
    },
    next: onNext, home: onHome, garden: onGarden,
  }, { className: 'result-screen' });
  return draw;
}

export const wonderText = ({ titleKey, bodyKey }) => [['div', { style: 'font-weight:800' }, t(titleKey)],
  ['div', { style: 'font-size:calc(14px * var(--text-scale));line-height:1.5;color:var(--ink-soft);margin-top:6px' }, t(bodyKey)]];
