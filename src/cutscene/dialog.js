// Cutscene dialog bar — the story prose over the live 3D scene. One page at a
// time, advanced by a tap anywhere (or Space/Enter), Zelda-style like the hub
// bubble, plus an always-visible Skip button (Escape) so a replaying child is
// never trapped in a movie. Text mirrors into #sr-announce for screen readers.
import { showFace } from '../faces.js';
import { t } from '../i18n.js';
import { audio } from '../audio.js';
import { reader } from '../reader.js';

// Taps landing right after a page appears are ignored briefly, so a double-tap
// on the previous page can never blow through the next one unread.
export const PAGE_ARM_MS = 280;

// The name of the scene fills the screen for a moment. A tap goes on at once.
const TITLE_MS = 2700;

let voice = null;   // this device can read the language of the game aloud
let aloud = false;  // once a child asks for the voice, it reads every page

// A hand shows a child who cannot read yet that the story waits for a tap: soon at first, and only
// after a long time once a page has been turned.
export const HAND_MS = { first: 5000, later: 15000 };
let turned = false, hand = 0;

let state = null; // { onSkip, resolve, armAt } while the overlay is open

const el = (id) => document.getElementById(id);

function ensureRoot() {
  let root = el('cutscene-ui');
  if (root) return root;
  root = document.createElement('div');
  root.id = 'cutscene-ui';
  root.className = 'hidden';
  root.innerHTML = `
    <button class="btn soft" id="cutscene-skip"></button>
    <button class="round-btn" id="cutscene-read" hidden>🔊</button>
    <div id="cutscene-title" class="hidden"><small></small><b></b></div>
    <div id="cutscene-dialog" class="hidden">
      <div id="cutscene-face"></div>
      <div id="cutscene-body">
        <span id="cutscene-name" class="hidden"></span>
        <span id="cutscene-text"></span>
      </div>
      <div id="cutscene-next">▼</div>
    </div>
    <div id="cutscene-hand" class="hidden" aria-hidden="true">👆</div>`;
  (el('ui') || document.body).appendChild(root);
  root.addEventListener('click', () => advancePage());
  root.querySelector('#cutscene-skip').addEventListener('click', (e) => {
    e.stopPropagation();
    audio.sfx('click');
    state?.onSkip?.();
  });
  root.querySelector('#cutscene-read').addEventListener('click', (e) => {
    e.stopPropagation();
    aloud = !aloud;
    if (e.detail) e.currentTarget.blur();   // after a tap or the mouse, the next key turns the page again
    showVoice(root);
    if (aloud) speak(); else voice?.stop();
  });
  return root;
}

function point(ms) {
  clearTimeout(hand);
  el('cutscene-hand')?.classList.add('hidden');
  if (ms) hand = setTimeout(() => el('cutscene-hand')?.classList.remove('hidden'), ms);
}

function showVoice(root) {
  const button = root.querySelector('#cutscene-read');
  button.hidden = !voice;
  button.setAttribute('aria-label', t('pizza.read'));
  button.setAttribute('aria-pressed', String(aloud));
}

function findVoice() {
  voice ||= reader();
  const root = el('cutscene-ui');
  if (root) showVoice(root);
}

function speak() {
  const text = el('cutscene-text')?.textContent;
  // Pictures in the text are there to look at.
  if (text && state?.resolve) voice?.read(text.replace(/\p{Extended_Pictographic}|\uFE0F/gu, ''));
}

function onKey(e) {
  if (!state) return;
  // A button that was chosen with the keyboard keeps its own key, as on the title page and the island.
  if ((e.key === ' ' || e.key === 'Enter') && e.target?.closest?.('#cutscene-ui button')) {
    if (e.repeat) e.preventDefault();
    return;
  }
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); advancePage(); }
  else if (e.key === 'Escape') { e.preventDefault(); state.onSkip?.(); }
}

function announce(html) {
  const live = el('sr-announce');
  if (!live) return;
  live.textContent = String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

// Open the overlay for one scene run. Idempotent; pairs with closeCutsceneUi().
export function openCutsceneUi({ onSkip } = {}) {
  const root = ensureRoot();
  state = { onSkip, resolve: null, armAt: 0 };
  root.querySelector('#cutscene-skip').textContent = `⏭ ${t('cutscene.skip')}`;
  root.querySelector('#cutscene-dialog').classList.add('hidden');
  root.querySelector('#cutscene-title').classList.add('hidden');
  findVoice();
  // Many browsers only know their voices a moment after the first question.
  window.speechSynthesis?.addEventListener?.('voiceschanged', findVoice);
  root.classList.remove('hidden');
  window.addEventListener('keydown', onKey);
}

export function showCutsceneTitle({ title, chapter = '', ms = TITLE_MS }) {
  if (!state) return Promise.resolve();
  const card = ensureRoot().querySelector('#cutscene-title');
  card.querySelector('small').textContent = chapter;
  card.querySelector('b').textContent = title;
  card.classList.remove('hidden');
  announce(chapter ? `${chapter}: ${title}` : title);
  return new Promise((resolve) => {
    const timer = setTimeout(done, ms);
    function done() {
      clearTimeout(timer);
      card.classList.add('hidden');
      if (state) state.title = null;
      resolve();
    }
    state.title = done;
  });
}

// Show one prose page; resolves when the child taps it onward. `armMs` is
// overridable for tests only.
export function showCutscenePage({ name = null, html = '', face = '✨', armMs = PAGE_ARM_MS } = {}) {
  if (!state) return Promise.resolve();
  const root = ensureRoot();
  const dialog = root.querySelector('#cutscene-dialog');
  dialog.scrollTop = 0;
  const nameEl = root.querySelector('#cutscene-name');
  showFace(root.querySelector('#cutscene-face'), face);
  nameEl.textContent = name || '';
  nameEl.classList.toggle('hidden', !name);
  root.querySelector('#cutscene-text').innerHTML = html;
  announce(name ? `${name}: ${html}` : html);
  dialog.classList.remove('hidden');
  // restart the pop-in so every page visibly arrives
  dialog.style.animation = 'none';
  void dialog.offsetWidth;
  dialog.style.animation = '';
  state.armAt = performance.now() + armMs;
  const page = new Promise((resolve) => { state.resolve = resolve; });
  if (aloud) speak();
  point(turned || aloud ? HAND_MS.later : HAND_MS.first);
  return page;
}

export function advancePage() {
  if (state?.title) { state.title(); return; }
  if (!state?.resolve || performance.now() < state.armAt) return;
  turned = true;
  point(HAND_MS.later);
  // Words that are still out of sight come first: the last line stays in view, so the eye finds its place.
  const bar = el('cutscene-dialog'), below = bar.scrollHeight - bar.clientHeight - bar.scrollTop;
  if (below > 6) { bar.scrollTop += Math.min(below, Math.max(30, bar.clientHeight - 50)); return; }
  point(0);
  audio.sfx('click');
  voice?.stop();
  // hide the bar between pages so the choreography plays unobstructed
  el('cutscene-ui')?.querySelector('#cutscene-dialog')?.classList.add('hidden');
  const resolve = state.resolve;
  state.resolve = null;
  resolve();
}

export function cutsceneUiOpen() { return !!state; }

export function closeCutsceneUi() {
  window.removeEventListener('keydown', onKey);
  window.speechSynthesis?.removeEventListener?.('voiceschanged', findVoice);
  point(0);
  voice?.stop();
  voice = null; // the next scene can be in another language
  state?.title?.();
  state = null;
  const root = el('cutscene-ui');
  if (!root) return;
  root.classList.add('hidden');
  root.querySelector('#cutscene-dialog')?.classList.add('hidden');
}
