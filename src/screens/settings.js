// Settings: language, sky, sound, comfort and accessibility, the explorer's own
// actions, and the developer tools in a development build. A choice repaints in
// place, so a player who scrolled down to a button stays there.
import { open, heading, button, closeButton } from '../ui.js';
import { t } from '../i18n.js';
import { languagePicker, bindLanguage } from '../langFlags.js';
import { applyComfortSettings, reducedMotion } from '../a11y.js';
import { audio } from '../audio.js';
import { settings, persistNow } from '../state.js';
import { seasons, phases, islandTime, weatherTypes, forecast } from '../seasons.js';
import { GRAPHICS_SETTINGS, refreshGfx } from '../gfx.js';
import { forgetTier } from '../pace.js';
import { version } from '../../package.json';
import { canLook, lookForUpdate } from '../update/notice.js';

const SIZES = [1, 1.15, 1.3, 1.6, 2];
const strong = { style: 'font-weight:800' };
const markup = html => ['div', { style: 'display:contents', innerHTML: html }];

function skyPicker(s, key, values) {
  const date = new Date();
  const local = key === 'weather' ? forecast(date, islandTime(date, s).season) : islandTime(date)[key];
  return ['label', {}, t('sky.' + key),
    ['select', { id: 'sky-' + key, value: s[key], on: { change: { action: 'sky', with: key } } },
      ['option', { value: 'auto' }, t('sky.auto') + ' · ' + t('sky.' + local)],
      values.map(id => ['option', { value: id }, t('sky.' + id)])]];
}

export function showSettings({ onClose, onSwitchPlayer, onLangChange, devTools, onEdit, onStory, onCheck }) {
  const s = settings();
  const soft = (id, action, label, pressed) => button(id, 'soft', action, label, { 'aria-pressed': pressed });
  const comfort = (id, key, label, on, off = on) =>
    soft('tg-' + id, { action: 'flip', with: key }, `${s[key] ? on : off} ${t('settings.' + label)}`, !!s[key]);

  let news = '';

  const view = () => [
    closeButton(),
    heading(t('settings.title')),
    ['div', { class: 'card' }, ['div', { class: 'menu-col' },
      ['div', { class: 'menu-row', style: 'align-items:center' },
        ['span', strong, t('settings.lang')], markup(languagePicker(true))],
      ['div', { class: 'sky-pickers' },
        skyPicker(s, 'season', seasons), skyPicker(s, 'phase', phases), skyPicker(s, 'weather', weatherTypes)],
      ['div', { class: 'menu-row' },
        soft('tg-sfx', 'sfx', `${s.sfx ? '🔊' : '🔇'} ${t('settings.sfx')}`),
        soft('tg-music', 'music', `${s.music ? '🎵' : '🚫'} ${t('settings.music')}`),
        soft('tg-ambience', 'ambience', `${s.ambience !== false ? '🌊' : '🔇'} ${t('settings.ambience')}`, s.ambience !== false)],
      ['div', { class: 'menu-col' },
        soft('tg-motion', 'motion', `${reducedMotion() ? '🐢' : '🏃'} ${t('settings.reduce_motion')}`, reducedMotion()),
        comfort('font', 'dyslexiaFont', 'dyslexia_font', '🔤'),
        s.dyslexiaFont && ['p', { class: 'parent-note' }, t('quest.read_font')],
        comfort('contrast', 'highContrast', 'high_contrast', '◑', '○'),
        comfort('retro', 'retro', 'retro', '📺'),
        comfort('colorblind', 'colorblind', 'colorblind', '◑', '○'),
        soft('tg-textsize', 'size', `🔠 ${t('settings.text_size')}: ${Math.round((s.textScale || 1) * 100)}%`)],
      ['div', { class: 'menu-col' },
        ['span', { ...strong, title: t('settings.graphics_relaunch') }, `🎨 ${t('settings.graphics')}`],
        ['div', { class: 'lang-toggle', id: 'graphics-toggle', role: 'group', 'aria-label': t('settings.graphics') },
          GRAPHICS_SETTINGS.map(g => button(undefined, 'soft', { action: 'graphics', with: g }, t('settings.graphics_' + g),
            { 'data-graphics': g, 'aria-pressed': (s.graphics || 'auto') === g }))]],
      onEdit && soft('edit-explorer', 'edit', `✏️ ${t('start.edit')}`),
      onStory && soft('watch-intro', 'story', `🦀 ${t('start.story')}`),
      onCheck && soft('check-now', 'check', `🐒 ${t('checkup.title')}`),
      soft('switch-player', 'player', `👥 ${t('settings.switch_player')}`),
      canLook() && soft('look-update', 'update', `✨ ${t('ui.update_look')}`),
      ['p', { class: 'parent-note', role: 'status' }, news && t('ui.update_' + news) + ' · ', `v${version}`],
      devTools && markup(devTools.toggleHtml)]],
    devTools && markup(devTools.panelHtml),
  ];

  const set = (key, value, apply = applyComfortSettings) => { s[key] = value; apply(); persistNow(); };
  const draw = open(view, {
    close: onClose, edit: onEdit, story: onStory, check: onCheck, player: onSwitchPlayer,
    sky: (key, event) => set(key, event.target.value, () => {}),
    sfx: () => set('sfx', !s.sfx, () => audio.setSfx(s.sfx)),
    music: () => set('music', !s.music, () => audio.setMusic(s.music)),
    ambience: () => set('ambience', s.ambience === false, () => audio.setAmbience(s.ambience)),
    motion: () => set('reduceMotion', !reducedMotion()),
    flip: key => set(key, !s[key]),
    size: () => set('textScale', SIZES[(SIZES.findIndex(v => Math.abs(v - (s.textScale || 1)) < .01) + 1) % SIZES.length]),
    // Density, ambient life and sway change at once. The rest applies at the next launch.
    // Choosing Auto again also gives a device that was once too slow a new chance.
    graphics: g => { if (g === 'auto') forgetTier(); set('graphics', g, refreshGfx); },
    update: async () => {
      news = 'coming';
      draw();
      const found = await lookForUpdate();
      if (found === 'ready' || !document.getElementById('look-update')) return;
      news = found;
      draw();
    },
  });
  // A new language replaces the picker, so bind the button that is there now.
  const language = () => bindLanguage(draw(), () => {
    onLangChange?.();
    if (devTools) devTools.onToggle(devTools.open);
    else language();
  }, onEdit !== undefined);
  language();
  devTools?.bind(draw());
}
