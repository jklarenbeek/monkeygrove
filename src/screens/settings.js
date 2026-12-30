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
import './settings.css';

const SIZES = [1, 1.15, 1.3, 1.6, 2];
const strong = { style: 'font-weight:800' };
const markup = html => ['div', { style: 'display:contents', innerHTML: html }];

const skies = { season: seasons, phase: phases, weather: weatherTypes };

// A menu cannot wrap. The longest text of this language decides how large its letters can be.
const longestSky = () => Math.max(...Object.values(skies).flat().map(id => `${t('sky.auto')} · ${t('sky.' + id)}`.length));

function skyPicker(s, key) {
  const date = new Date();
  const local = key === 'weather' ? forecast(date, islandTime(date, s).season) : islandTime(date)[key];
  return ['label', {}, t('sky.' + key),
    ['select', { id: 'sky-' + key, value: s[key], on: { change: { action: 'sky', with: key } } },
      ['option', { value: 'auto' }, t('sky.auto') + ' · ' + t('sky.' + local)],
      skies[key].map(id => ['option', { value: id }, t('sky.' + id)])]];
}

export function showSettings({ onClose, onSwitchPlayer, onLangChange, devTools, onEdit, onStory, onCheck }) {
  const s = settings();
  const face = (icon, label, ...more) => [null, ['i', { 'aria-hidden': 'true' }, icon], ['span', {}, label], ...more];
  // A tile for a sound, a row with a switch for a comfort choice, and a plain button for a page.
  const sound = (id, on, icon) => button('tg-' + id, 'soft set-tile', id, face(on ? icon : '🔇', t('settings.' + id)), { 'aria-pressed': on });
  const choice = (id, action, icon, label, on) =>
    button('tg-' + id, 'soft set-row', action, face(icon, t('settings.' + label), ['b', { class: 'set-switch' }]), { 'aria-pressed': !!on });
  const comfort = (id, key, label, icon) => choice(id, { action: 'flip', with: key }, icon, label, s[key]);
  const page = (id, action, icon, label) => button(id, 'soft set-page', action, face(icon, t(label)));

  let news = '';

  const view = () => [
    closeButton(),
    heading(t('settings.title')),
    ['div', { class: 'card settings' }, ['div', { class: 'menu-col' },
      ['div', { class: 'menu-row', style: 'align-items:center' },
        ['span', strong, t('settings.lang')], markup(languagePicker(true))],
      ['div', { class: 'set-tiles' },
        sound('sfx', !!s.sfx, '🔊'), sound('music', !!s.music, '🎵'), sound('ambience', s.ambience !== false, '🌊')],
      ['div', { class: 'sky-pickers', style: '--long:' + longestSky() }, Object.keys(skies).map(key => skyPicker(s, key))],
      ['div', { class: 'set-rows' },
        choice('motion', 'motion', '🐢', 'reduce_motion', reducedMotion()),
        comfort('font', 'dyslexiaFont', 'dyslexia_font', '🔤'),
        s.dyslexiaFont && ['p', { class: 'parent-note' }, t('quest.read_font')],
        comfort('contrast', 'highContrast', 'high_contrast', '🌓'),
        comfort('colorblind', 'colorblind', 'colorblind', '🌈'),
        comfort('retro', 'retro', 'retro', '📺'),
        button('tg-textsize', 'soft set-row', 'size', face('🔠', t('settings.text_size'), ['b', {}, `${Math.round((s.textScale || 1) * 100)}%`]))],
      ['span', { ...strong, title: t('settings.graphics_relaunch') }, `🎨 ${t('settings.graphics')}`],
      ['div', { class: 'set-graphics', id: 'graphics-toggle', role: 'group', 'aria-label': t('settings.graphics') },
        GRAPHICS_SETTINGS.map(g => button(undefined, 'soft', { action: 'graphics', with: g }, t('settings.graphics_' + g),
          { 'data-graphics': g, 'aria-pressed': (s.graphics || 'auto') === g }))],
      ['div', { class: 'set-pages' },
        onEdit && page('edit-explorer', 'edit', '✏️', 'start.edit'),
        onStory && page('watch-intro', 'story', '🦀', 'start.story'),
        onCheck && page('check-now', 'check', '🐒', 'checkup.title'),
        page('switch-player', 'player', '👥', 'settings.switch_player'),
        canLook() && page('look-update', 'update', '✨', 'ui.update_look')],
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
    size: () => {
      set('textScale', SIZES[(SIZES.findIndex(v => Math.abs(v - (s.textScale || 1)) < .01) + 1) % SIZES.length]);
      onLangChange?.(); // the names on the island are drawn again, now in this size
    },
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
