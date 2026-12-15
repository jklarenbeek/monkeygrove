// Chamber result: tap the chest to reveal the rewards, then choose Next or Home.
import { open, heading, button } from '../ui.js';
import { t } from '../i18n.js';
import { audio } from '../audio.js';

export function showResult({ rewards, wonder = null, onWonderOpen, onNext, onHome }) {
  let opened = false, told = false;
  const shown = (on, name) => on ? name : name + ' hidden';
  const draw = open(() => [
    ['div', { style: 'flex:1' }],
    heading(t('result.title')),
    ['button', { type: 'button', id: 'result-chest', 'aria-label': t('result.tap_chest'), disabled: opened, on: { click: 'chest' } },
      opened ? '🎉' : '🎁'],
    ['div', { class: shown(!opened, 'tagline'), id: 'chest-hint' }, t('result.tap_chest')],
    ['div', { class: shown(opened, 'reward-row'), id: 'reward-row' },
      opened && rewards.map(reward => ['div', { class: 'reward-item' }, reward])],
    // A gentle "did you know?" about what just happened. It only appears after the
    // chest, so it never competes with the reward, and Next always skips it.
    wonder && [button('result-wonder', shown(opened && !told, 'soft'), 'wonder', `✨ ${t('result.wonder')}`, { style: 'margin-top:12px' }),
      ['div', { class: shown(told, 'card'), id: 'wonder-card', style: 'max-width:400px;margin:10px auto;text-align:center' },
        wonderText(wonder)]],
    ['div', { class: shown(opened, 'menu-row'), id: 'result-btns', style: 'margin-top:18px' },
      button('res-next', 'green', 'next', `${t('result.next')} →`),
      button('res-home', 'soft', 'home', `🏝️ ${t('result.home')}`)],
    ['div', { style: 'flex:2' }],
  ], {
    chest() {
      opened = true;
      audio.sfx('chest');
      draw().querySelector('#res-next').focus({ preventScroll: true });
    },
    wonder() {
      told = true;
      audio.sfx('correct');
      onWonderOpen?.(wonder.id);
    },
    next: onNext, home: onHome,
  });
}

export const wonderText = ({ titleKey, bodyKey }) => [['div', { style: 'font-weight:800' }, t(titleKey)],
  ['div', { style: 'font-size:14px;line-height:1.5;color:var(--ink-soft);margin-top:6px' }, t(bodyKey)]];
