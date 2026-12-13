// Intro flow overlays: the attract loop, the title / player-select, the story
// pages, and the Crab King finale.
import { version as gameVersion } from '../../package.json';
import { render, esc, PET_EMOJI, backBtn } from './core.js';
import { storyHexagram } from './story.js';
import { t, setLang } from '../i18n.js';
import { languageButton } from '../langFlags.js';
import { audio } from '../audio.js';
import { profiles, settings, createProfile, deleteProfile, persistNow, equip } from '../state.js';
import { AVATAR_CREATURES } from '../models.js';

export function newExplorer(alias = n => t('start.alias', { n })) {
  let n = 1;
  const taken = new Set(profiles().map((p) => p.name));
  while (taken.has(alias(n))) n++;
  const p = createProfile(alias(n), { avatarPet: 'duckling' });
  p.flags.atFerry = true;
  p.flags.needsWelcome = true;
  persistNow();
  return p;
}

export function showAttract({ onGerman, onStart, onParents, onDuel, onLangChange, onSwitch, onSettings }) {
  const ps = profiles();
  const s = settings();
  const play = ps.length === 1 ? t('start.continue', { name: esc(ps[0].name) }) : t('title.play');
  const logo = ['🐵', 'Monkey', 'Grove', '🍌']
    .map((w, i) => `<span class="lw" style="--d:${i}"><span>${w}</span></span>`).join(' ');
  const el = render(`
    <div class="attract-shell">
      <div class="attract-top">
        <h1 class="attract-logo" aria-label="Monkey Grove">${logo}</h1>
        <div class="attract-tagline">${t('attract.tagline')}</div>
      </div>

      <div class="attract-bottom">
        <button class="btn green attract-start" id="attract-start">▶ ${play}</button>
        <div class="menu-row attract-menu" id="attract-menu">
          ${ps.length === 1 ? `<button class="btn soft" id="switch-explorer">${t('settings.switch_player')}</button>` : ''}
          <button class="btn soft" aria-label="${t('settings.title')}" id="start-settings">⚙️</button>
          <div class="lang-toggle">
            ${languageButton('en', s.lang)}
            ${languageButton('nl', s.lang)}
            <button type="button" class="round-btn" lang="de" id="start-german" aria-label="Deutsch · Lesen und Schreiben" title="Deutsch · Lesen und Schreiben"><span class="flag-icon flag-de"></span></button>
          </div>
          ${ps.length >= 2 ? `<button class="btn soft" id="btn-duel">⚔️ ${t('title.duel')}</button>` : ''}
          <button class="btn soft" id="btn-parents">${t('title.parents')}</button>
        </div>
        <small class="attract-version">v${esc(gameVersion)}</small>
      </div>
    </div>
  `);
  el.classList.add('attract-screen');

  let closed = false;
  let padFrame = null;
  const stop = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKey);
    if (padFrame) cancelAnimationFrame(padFrame);
  };
  const start = () => {
    if (closed) return;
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
  // "not yet" (clicks there must not bubble into start)
  el.querySelector('.attract-shell').addEventListener('click', (e) => {
    if (!e.target.closest('button')) start();
  });
  el.querySelector('#attract-menu').addEventListener('click', (e) => e.stopPropagation());
  for (const b of el.querySelectorAll('[data-lang]')) {
    b.addEventListener('click', () => {
      audio.sfx('click');
      setLang(b.dataset.lang);
      if (ps.length === 1) ps[0].lang = b.dataset.lang;
      persistNow();
      onLangChange?.();
      stop();
      showAttract({ onGerman, onStart, onParents, onDuel, onLangChange, onSwitch, onSettings });
    });
  }
  el.querySelector('#switch-explorer')?.addEventListener('click', () => { stop(); onSwitch(); });
  el.querySelector('#start-german').onclick = () => { stop(); onGerman(); };
  el.querySelector('#start-settings').addEventListener('click', () => { stop(); onSettings(); });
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

export function showTitle({ onPlay, onParents, onDuel, onLangChange }) {
  const ps = profiles();
  const s = settings();
  const profileIcon = (profile) => PET_EMOJI[profile.avatar?.creature]
    || PET_EMOJI[profile.avatar?.pet] || '🐵';
  let starting = false;
  const el = render(`
    <div class="card player-card">
      <h3>${t('title.who')}</h3>
      <div class="tile-grid" id="profile-grid">
        ${ps.map((p) => `
          <button class="tile pressable" data-pid="${esc(p.id)}">
            <div class="t-icon">${profileIcon(p)}</div>
            <div class="t-name">${esc(p.name)}</div>
            <div class="t-price">🍌 ${p.bananas} · 🔥 ${p.streak.count}</div>
          </button>`).join('')}
        <button class="tile pressable new-explorer-tile" id="tile-new">
          <div class="t-icon">✨</div>
          <div class="t-name">${t('title.new_player')}</div>
        </button>
      </div>
    </div>
    <div class="menu-row title-menu" id="title-menu">
      <div class="lang-toggle">
        ${languageButton('en', s.lang)}
        ${languageButton('nl', s.lang)}
      </div>
      ${ps.length >= 2 ? `<button class="btn soft" id="btn-duel">⚔️ ${t('title.duel')}</button>` : ''}
      <button class="btn soft" id="btn-parents">${t('title.parents')}</button>
    </div>
  `);

  for (const tile of el.querySelectorAll('[data-pid]')) {
    tile.onclick = () => {
      if (starting || !el.isConnected) return;
      starting = true;
      onPlay(tile.dataset.pid);
    };
    let timer;
    tile.onpointerdown = () => {
      timer = setTimeout(() => {
        if (el.isConnected && confirm(t('ui.confirm_delete'))) {
          deleteProfile(tile.dataset.pid);
          showTitle({ onPlay, onParents, onDuel, onLangChange });
        }
      }, 900);
    };
    tile.onpointerup = tile.onpointercancel = tile.onpointerleave = () => clearTimeout(timer);
  }
  el.querySelector('#tile-new').onclick = () => {
    if (starting || !el.isConnected) return;
    starting = true;
    onPlay(newExplorer().id);
  };
  for (const b of el.querySelectorAll('[data-lang]')) {
    b.onclick = () => {
      setLang(b.dataset.lang);
      persistNow();
      onLangChange?.();
      showTitle({ onPlay, onParents, onDuel, onLangChange });
    };
  }
  el.querySelector('#btn-parents').onclick = onParents;
  el.querySelector('#btn-duel')?.addEventListener('click', onDuel);
}

export function editExplorer(p, done) {
  const el = render(`${backBtn()}
    <form class="card menu-col">
      <label for="explorer-name">${t('title.wizard_name_title')}</label>
      <input id="explorer-name" maxlength="16" autocomplete="off" value="${esc(p.name)}">
      <div class="menu-row">${AVATAR_CREATURES.map(({ id, nameKey }) => `
        <button class="round-btn" type="button" data-creature="${id}" aria-label="${esc(t(nameKey))}"
          aria-pressed="${p.avatar.creature === id}">${PET_EMOJI[id]}</button>`).join('')}</div>
      <button class="btn green">✓ ${t('start.save')}</button>
    </form>`);
  let creature = p.avatar.creature;
  el.querySelector('#scr-back').onclick = done;
  for (const button of el.querySelectorAll('[data-creature]')) {
    button.onclick = () => {
      creature = button.dataset.creature;
      for (const b of el.querySelectorAll('[data-creature]')) b.setAttribute('aria-pressed', b === button);
    };
  }
  el.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    p.name = el.querySelector('input').value.trim() || p.name;
    equip(p, 'creature', creature);
    persistNow();
    done();
  };
}

// ---------- story intro ----------

// Chapter 0 — "The One": the island was one whole thing, the Crab King split it
// and the grove went gray, and you'll weave it back one gentle line at a time.
// The fallen island (the all-faint founding hexagram) sits above the words as the
// through-line into the line-draw ceremonies the rest of the game pays off.
export function showStory(onDone) {
  let step = 0;
  const lines = [t('story.1'), t('story.2'), t('story.3'), t('story.4')];
  const faces = ['🦀', '🌫️', '🌴', '☯️'];
  const fallen = { lines: [false, false, false, false, false, false] };
  const el = render(`
    <div style="flex:1"></div>
    <div class="card" style="text-align:center">
      <div style="margin-bottom:10px">${storyHexagram(fallen)}</div>
      <div id="story-face" style="font-size:64px">${faces[0]}</div>
      <div id="story-text" style="font-size:20px;font-weight:700;line-height:1.4;min-height:64px">${lines[0]}</div>
    </div>
    <button class="btn green" id="story-next">${t('ui.ok')} →</button>
    <div style="flex:2"></div>
  `);
  el.querySelector('#story-next').addEventListener('click', () => {
    audio.sfx('click');
    step++;
    if (step >= lines.length) { onDone(); return; }
    el.querySelector('#story-face').textContent = faces[step];
    el.querySelector('#story-text').innerHTML = lines[step];
    if (step === lines.length - 1) el.querySelector('#story-next').textContent = t('title.start') + ' 🍌';
  });
}

// The Crab King interrupts the plaza funding: apology + he pays half.
export function showFinale(onDone) {
  let step = 0;
  const lines = [t('finale.1'), t('finale.2'), t('finale.3'), t('finale.4')];
  const faces = ['🦀', '🦀', '🦀', '🐵'];
  const el = render(`
    <div style="flex:1"></div>
    <div class="card" style="text-align:center">
      <div id="story-face" style="font-size:64px">${faces[0]}</div>
      <div id="story-text" style="font-size:20px;font-weight:700;line-height:1.4;min-height:64px">${lines[0]}</div>
    </div>
    <button class="btn green" id="story-next">${t('ui.ok')} →</button>
    <div style="flex:2"></div>
  `);
  el.querySelector('#story-next').addEventListener('click', () => {
    audio.sfx('click');
    step++;
    if (step >= lines.length) { onDone(); return; }
    el.querySelector('#story-face').textContent = faces[step];
    el.querySelector('#story-text').innerHTML = lines[step];
    if (step === lines.length - 1) el.querySelector('#story-next').textContent = '🎪 ' + t('title.start');
  });
}
