// The title screen over the living island, and the start of a new explorer. Part of the
// first download, so what can wait is in explorers.js.
import { version as gameVersion } from '../../package.json';
import { render, esc } from './core.js';
import { t, explorerName } from '../i18n.js';
import { languagePicker, bindLanguage } from '../langFlags.js';
import { audio } from '../audio.js';
import { profiles, settings, createProfile, persistNow } from '../state.js';

export function newExplorer() {
  const alias = n => t('start.alias', { n });
  let n = 1;
  const taken = new Set(profiles().map(explorerName));
  while (taken.has(alias(n))) n++;
  const p = createProfile(alias(n), { avatarPet: 'duckling' });
  p.aliasNumber = n;
  p.flags.atFerry = true;
  p.flags.needsWelcome = true;
  p.flags.introDue = true; // the opening of the story still has to play
  persistNow();
  return p;
}

export function showAttract({ onLibrary, onStart, onParents, onDuel, onLangChange, onSwitch, onSettings }) {
  const ps = profiles();
  const play = ps.length === 1 ? t('start.continue', { name: esc(explorerName(ps[0])) }) : t('title.play');
  const logo = ['🐵', 'Monkey', 'Grove', '🍌']
    .map((w, i) => `<span class="lw" style="--d:${i}"><span>${w}</span></span>`).join(' ');
  const first = document.getElementById('boot');
  const el = render(`
    <div class="attract-shell">
      <div class="attract-top">
        <h1 class="attract-logo" aria-label="Monkey Grove">${logo}</h1>
        <div class="attract-tagline">${t('attract.tagline')}</div>
      </div>

      <div class="attract-bottom">
        <div class="attract-go"><button class="btn green attract-start" id="attract-start">▶ ${play}</button></div>
        <div class="menu-row attract-menu" id="attract-menu">
          ${ps.length === 1 ? `<button class="btn soft" id="switch-explorer">${t('settings.switch_player')}</button>` : ''}
          <button class="btn soft" aria-label="${t('settings.title')}" id="start-settings">⚙️</button>
          ${languagePicker()}
          <button type="button" class="round-btn" id="start-books" aria-label="${t('ui.library')}" title="${t('ui.library')}">📖</button>
          ${ps.length >= 2 ? `<button class="btn soft" id="btn-duel">⚔️ ${t('title.duel')}</button>` : ''}
          <button class="btn soft" id="btn-parents">${t('title.parents')}</button>
        </div>
        <small class="attract-version">v${esc(gameVersion)}</small>
      </div>
    </div>
  `);
  el.classList.add('attract-screen');
  if (first) el.classList.add('flowing');

  let closed = false;
  let padFrame = null;
  // True for the first control that leaves this screen.
  const stop = () => {
    if (closed) return false;
    closed = true;
    window.removeEventListener('keydown', onKey);
    if (padFrame) cancelAnimationFrame(padFrame);
    return true;
  };
  const start = () => {
    if (closed || el.querySelector('dialog[open]')) return;
    stop();
    audio.init();
    audio.setSfx(settings().sfx);
    audio.setMusic(settings().music);
    audio.music('title'); // intro theme; carries through player-select + story until the hub
    audio.sfx('correct');
    onStart();
  };
  const onKey = (e) => {
    if (e.target.closest?.('button')) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      start();
    }
  };
  const pollGamepad = () => {
    if (closed) return;
    const pads = globalThis.navigator?.getGamepads?.() || [];
    for (const pad of pads) {
      if (pad?.buttons?.[9]?.pressed || pad?.buttons?.[0]?.pressed) {
        start();
        return;
      }
    }
    padFrame = requestAnimationFrame(pollGamepad);
  };

  window.addEventListener('keydown', onKey);
  pollGamepad();
  el.querySelector('#attract-start').addEventListener('click', start);
  // the whole screen starts the game — the menu row is the only island of
  // "not yet" (clicks there must not bubble into start). While there are numbers
  // to catch (chase.js), a tap that misses one must not take them away.
  el.querySelector('.attract-shell').addEventListener('click', (e) => {
    if (!e.target.closest('button') && !el.querySelector('.chase-row:not([hidden], .won)')) start();
  });
  el.querySelector('#attract-menu').addEventListener('click', (e) => e.stopPropagation());
  bindLanguage(el, () => {
    audio.sfx('click');
    onLangChange?.();
    stop();
    showAttract({ onLibrary, onStart, onParents, onDuel, onLangChange, onSwitch, onSettings });
  });
  el.querySelector('#switch-explorer')?.addEventListener('click', () => { stop(); onSwitch(); });
  el.querySelector('#start-books').onclick = () => { stop(); onLibrary(); };
  // Settings may still have to load. The title keeps working until they open.
  el.querySelector('#start-settings').addEventListener('click', () => onSettings(stop));
  el.querySelector('#btn-parents')?.addEventListener('click', () => {
    audio.sfx('click');
    stop();
    onParents();
  });
  el.querySelector('#btn-duel')?.addEventListener('click', () => {
    audio.sfx('click');
    stop();
    onDuel();
  });
}
