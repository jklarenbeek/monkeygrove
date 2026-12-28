// Who plays, changing or removing an explorer, and the story told on cards where a scene
// cannot play. Comes with panels.js, which is always there before anybody walks on the island.
import { render, esc, backBtn } from './core.js';
import { storyHexagram } from './hexagram.js';
import { t, explorerName } from '../i18n.js';
import { languagePicker, bindLanguage } from '../langFlags.js';
import { audio } from '../audio.js';
import { profiles, deleteProfile, persistNow, equip } from '../state.js';
import { AVATAR_CREATURES } from '../models.js';
import { drawn, head, picture, portrait } from './figures.js';
import { newExplorer } from './intro.js';
import { forgetSteps } from '../steps.js';
import './who.css';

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

// A round piece of beach with grass, a flower and a shell: everybody has one to stand on.
const ISLE = [
  ['..sssssss..', '.sssssssss.', 'sssssssssss', 'sssssssssss', 'sssssssssss', '.sssssssss.', '..sssssss..'],
  ['...........', '...ggggg...', '.gghgggghg.', '.ghggghgggr', '.gggggggg..', '...gghg....', '...........'],
  ['...........', '...........', '..w........'],
];
const isle = () => drawn('isle', () => ({ layers: ISLE, palette: { s: '#ffe2a0', g: '#8fdc6a', h: '#7bcb5b', w: '#ffffff', r: '#ff9b85' } }));

// `paint(cards)` draws every explorer in their own clothes as soon as those are loaded
// (dress/mirror.js). Until then, and without it, the picture is the animal itself.
export function showTitle({ onPlay, onParents, onDuel, onLangChange, paint }) {
  const ps = profiles();
  let starting = false;
  const el = render(`
    <h2 class="who-title">${t('title.who')}</h2>
    <div class="who" id="profile-grid">
      ${ps.map((p) => `
        <button class="who-card pressable" data-pid="${esc(p.id)}">
          <span class="who-spot">${isle()}<span class="who-self">${portrait(p.avatar)}</span>${
            p.avatar.pet && p.avatar.pet !== (p.avatar.creature || 'monkey') ? `<span class="who-pet">${picture(p.avatar.pet)}</span>` : ''}</span>
          <span class="t-name">${esc(explorerName(p))}</span>
          <span class="t-price">🍌 ${p.bananas} · 🔥 ${p.streak.count}</span>
        </button>`).join('')}
      <button class="who-card pressable new-explorer-tile" id="tile-new">
        <span class="who-spot">${isle()}<span class="who-self who-new">✨</span></span>
        <span class="t-name">${t('title.new_player')}</span>
      </button>
    </div>
    <div class="menu-row title-menu" id="title-menu">
      ${languagePicker()}
      ${ps.length >= 2 ? `<button class="btn soft" id="btn-duel">⚔️ ${t('title.duel')}</button>` : ''}
      <button class="btn soft" id="btn-parents">${t('title.parents')}</button>
    </div>
  `);
  el.classList.add('who-screen');
  const spots = el.querySelectorAll('.who-self');
  paint?.(ps.map((profile, i) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 320;
    return { profile, canvas, done: () => spots[i].replaceChildren(canvas) };
  }), () => el.isConnected);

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
          showTitle({ onPlay, onParents, onDuel, onLangChange, paint });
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
    showTitle({ onPlay, onParents, onDuel, onLangChange, paint });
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
