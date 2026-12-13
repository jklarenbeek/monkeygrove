import { t } from '../i18n.js';
import { audio } from '../audio.js';
import { settings } from '../state.js';
import { card, button, panel, tip } from './ui.js';

export function pilot({ w }, back) {
  function block(i) {
    const questions = w['check' + i].split('~');
    const on = settings().music ? w.yes : w.no;
    const listen = i ? '' : button('vz-audio', '♫ ' + w.hear + ' · ' + t('settings.music') + ' · ' + on, 'at-mint');
    const controls = questions.map(question =>
      `<label class="vz-observe">${question}<select><option>–</option><option>${w.yes}</option><option>${w.no}</option></select></label>`);
    return card(`<h3>${['🎵', '🚩', '🍎', '📚'][i]}</h3><p>${w['pilot' + i]}</p>` + listen + controls.join(''));
  }
  function save() {
    const rows = [...root.querySelectorAll('select')].filter(el => el.selectedIndex)
      .map(el => el.parentNode.firstChild.textContent + ' · ' + el.value);
    if (!rows.length) return tip(w.observe);
    const url = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/plain' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'monkeygrove.txt';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  const listen = () => {
    audio.init();
    audio.overlay('stage');
    [1, 1.25, 1.5].forEach((pitch, i) => setTimeout(() => {
      if (root.isConnected) audio.sfx('pick', { pitch });
    }, i * 320));
  };
  const root = panel(w.test, card(w.observe) + [0, 1, 2, 3].map(block).join('') +
    button('vz-notes', w.download, 'at-gold'), { 'vz-audio': listen, 'vz-notes': save }, back);
}
