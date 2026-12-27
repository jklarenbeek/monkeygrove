// Intro flow overlays: the attract loop, the title / player-select, the story
// pages, and the Crab King finale.
import { version as gameVersion } from '../../package.json';
import { render, esc, backBtn } from './core.js';
import { storyHexagram } from './hexagram.js';
import { t, explorerName } from '../i18n.js';
import { languagePicker, bindLanguage } from '../langFlags.js';
import { audio } from '../audio.js';
import { profiles, settings, createProfile, deleteProfile, persistNow, equip } from '../state.js';
import { AVATAR_CREATURES } from '../models.js';
import { head, portrait } from './figures.js';
import { forgetSteps } from '../steps.js';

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
        <button class="btn green attract-start" id="attract-start">▶ ${play}</button>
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
  // "not yet" (clicks there must not bubble into start)
  el.querySelector('.attract-shell').addEventListener('click', (e) => {
    if (!e.target.closest('button')) start();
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

// Browser confirmation buttons follow the OS language on a shared device.
// Keep both actions in the selected language and make cancellation the default.
export function confirmRemoval(root, name, remove) {
  if (!root.isConnected || root.querySelector('dialog[open]')) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'profile-confirm';
  dialog.setAttribute('aria-labelledby', 'delete-heading');
  dialog.innerHTML = `<form method="dialog">
    <strong>${esc(name)}</strong>
    <h2 id="delete-heading">${t('ui.confirm_delete')}</h2>
    <button class="btn soft" value="back" autofocus>${t('nav.back')}</button>
    <button class="btn" value="delete">${t('ui.delete')}</button>
  </form>`;
  root.append(dialog);
  dialog.onkeydown = e => e.stopPropagation();
  dialog.onclose = () => {
    dialog.remove();
    if (root.isConnected && dialog.returnValue === 'delete') remove();
  };
  dialog.showModal();
}

export function showTitle({ onPlay, onParents, onDuel, onLangChange }) {
  const ps = profiles();
  let starting = false;
  const el = render(`
    <div class="card player-card">
      <h3>${t('title.who')}</h3>
      <div class="tile-grid" id="profile-grid">
        ${ps.map((p) => `
          <button class="tile pressable" data-pid="${esc(p.id)}">
            <div class="t-icon"><span class="figure-box">${portrait(p.avatar)}</span></div>
            <div class="t-name">${esc(explorerName(p))}</div>
            <div class="t-price">🍌 ${p.bananas} · 🔥 ${p.streak.count}</div>
          </button>`).join('')}
        <button class="tile pressable new-explorer-tile" id="tile-new">
          <div class="t-icon">✨</div>
          <div class="t-name">${t('title.new_player')}</div>
        </button>
      </div>
    </div>
    <div class="menu-row title-menu" id="title-menu">
      ${languagePicker()}
      ${ps.length >= 2 ? `<button class="btn soft" id="btn-duel">⚔️ ${t('title.duel')}</button>` : ''}
      <button class="btn soft" id="btn-parents">${t('title.parents')}</button>
    </div>
  `);

  for (const tile of el.querySelectorAll('[data-pid]')) {
    tile.onclick = () => {
      if (starting || !el.isConnected || el.querySelector('dialog[open]')) return;
      starting = true;
      onPlay(tile.dataset.pid);
    };
    let timer;
    tile.onpointerdown = () => {
      timer = setTimeout(() => {
        confirmRemoval(el, tile.querySelector('.t-name').textContent, () => {
          deleteProfile(tile.dataset.pid);
          // The steps are of the device, not of one explorer. They go with any explorer that goes.
          forgetSteps();
          showTitle({ onPlay, onParents, onDuel, onLangChange });
        });
      }, 900);
    };
    tile.onpointerup = tile.onpointercancel = tile.onpointerleave = () => clearTimeout(timer);
  }
  el.querySelector('#tile-new').onclick = () => {
    if (starting || !el.isConnected) return;
    starting = true;
    onPlay(newExplorer().id);
  };
  bindLanguage(el, () => {
    onLangChange?.();
    showTitle({ onPlay, onParents, onDuel, onLangChange });
  });
  el.querySelector('#btn-parents').onclick = onParents;
  el.querySelector('#btn-duel')?.addEventListener('click', onDuel);
}

export function editExplorer(p, done) {
  const el = render(`${backBtn()}
    <form class="card menu-col">
      <label for="explorer-name">${t('title.wizard_name_title')}</label>
      <input id="explorer-name" maxlength="16" autocomplete="off" value="${esc(explorerName(p))}">
      <div class="menu-row">${AVATAR_CREATURES.map(({ id, nameKey }) => `
        <button class="round-btn" type="button" data-creature="${id}" aria-label="${esc(t(nameKey))}"
          aria-pressed="${p.avatar.creature === id}">${portrait({ creature: id })}</button>`).join('')}</div>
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
    const name = el.querySelector('input').value.trim();
    if (name && name !== explorerName(p)) {
      p.name = name;
      delete p.aliasNumber;
    }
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
      <div id="story-face" style="font-size:64px">${head(faces[0]) || faces[0]}</div>
      <div id="story-text" style="font-weight:700;line-height:1.4;min-height:64px">${lines[0]}</div>
    </div>
    <button class="btn green" id="story-next">${t('ui.ok')} →</button>
    <div style="flex:2"></div>
  `);
  el.querySelector('#story-next').addEventListener('click', () => {
    audio.sfx('click');
    step++;
    if (step >= lines.length) { onDone(); return; }
    el.querySelector('#story-face').innerHTML = head(faces[step]) || faces[step];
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
      <div id="story-face" style="font-size:64px">${head(faces[0]) || faces[0]}</div>
      <div id="story-text" style="font-weight:700;line-height:1.4;min-height:64px">${lines[0]}</div>
    </div>
    <button class="btn green" id="story-next">${t('ui.ok')} →</button>
    <div style="flex:2"></div>
  `);
  el.querySelector('#story-next').addEventListener('click', () => {
    audio.sfx('click');
    step++;
    if (step >= lines.length) { onDone(); return; }
    el.querySelector('#story-face').innerHTML = head(faces[step]) || faces[step];
    el.querySelector('#story-text').innerHTML = lines[step];
    if (step === lines.length - 1) el.querySelector('#story-next').textContent = '🎪 ' + t('title.start');
  });
}
