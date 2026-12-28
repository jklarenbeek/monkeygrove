// DOM HUD: equation banner, chips, Mimi bubble, toasts, verb panels.
import { showFace } from './faces.js';
import { mathText, t } from './i18n.js';
import { audio } from './audio.js';
import { drawing } from './math/field-art.js';
import { stacked } from './math/stacked.js';

const $ = (id) => document.getElementById(id);

let handlers = {};
let bubbleTimer = null;
let actionHasContext = false;

export function initHud(h) {
  handlers = h;
  refreshLabels();
  $('btn-hint').addEventListener('click', () => { audio.sfx('click'); handlers.onHint?.(); });
  $('btn-action').addEventListener('click', () => { audio.sfx('click'); handlers.onAction?.(); });
  $('btn-first-quest')?.addEventListener('click', () => handlers.onQuest?.());
  $('btn-atlas')?.addEventListener('click', () => handlers.onMap?.());
  $('btn-home').addEventListener('click', () => { audio.sfx('click'); handlers.onHome?.(); });
  $('btn-settings').addEventListener('click', () => { audio.sfx('click'); handlers.onSettings?.(); });
  $('btn-camera-reset')?.addEventListener('click', () => { audio.sfx('click'); handlers.onResetCamera?.(); });
  $('bubble').addEventListener('click', () => {
    // dialogue pages advance; a transient reaction just dismisses — either
    // way a tap always answers (kids poke the box that's in the way)
    if (!advanceBubble()) { audio.sfx('click'); hideBubble(); }
  });
}

export function refreshLabels() {
  // accessible names for the icon-only round buttons (screen readers / keyboard)
  const label = (id, key) => { const b = $(id); if (b) { const s = t(key); b.setAttribute('aria-label', s); b.title = s; } };
  label('btn-hint', 'hud.hint');
  label('btn-action', 'hud.action');
  if ($('btn-atlas')) $('btn-atlas').lastElementChild.textContent = t('atlas.map');
  if ($('btn-first-quest')) showFirstQuest($('btn-first-quest').dataset.quest);
  label('btn-home', 'hud.home');
  label('btn-settings', 'settings.title');
  label('btn-camera-reset', 'hud.camera_reset');
}

export function showFirstQuest(quest) {
  const btn = $('btn-first-quest');
  if (!btn) return;
  btn.dataset.quest = quest || '';
  btn.classList.toggle('hidden', !quest);
  btn.querySelector('strong').textContent = t(quest === 'garden' ? 'quest.reward' : 'quest.help');
  btn.querySelector('small').textContent = quest ? t('quest.goal.' + quest) : '';
  btn.firstElementChild.textContent = quest === 'garden' ? '🌷' : '🐵';
}

export function showHud(on = true) {
  $('hud').classList.toggle('hidden', !on);
  if (!on) {
    $('toasts').replaceChildren();
    $('hud').removeAttribute('data-task');
    showFirstQuest(null);
    $('banner').classList.add('hidden');
    $('verb-panel').classList.add('hidden');
    setJoystickActive(false);
    setProximityPrompt(null);
    hideBubble();
    hideModelPanel();
  }
}

// Renders '3/4' as a stacked fraction, '?' and '⬚' as a pulsing slot.
export function formatEquation(eq) {
  let html = stacked(mathText(eq))
    .replace(/→ ([?⬚])( \S+)?/, (all) => all.replaceAll(' ', '\u00a0')) // the open place never stands alone on a line
    .replace(/\?/g, '<span class="slot">?</span>')
    .replace(/⬚/g, '<span class="slot">◯</span>')
    .replace(/\([^()]*class="slot"[^()]*\)/, '<span class="point">$&</span>'); // nor does it leave (?, 3)
  return html;
}

export function setInstruction(text) {
  const cue = $('banner-instruction');
  if (cue.textContent === text) return;
  cue.textContent = text;
  if ($('hud').dataset.task === 'share') announce(text);
}

export function setBanner(instruction, equation) {
  const b = $('banner');
  b.classList.remove('hidden', 'solved');
  setInstruction(instruction || '');
  $('banner-equation').innerHTML = formatEquation(equation || '');
}

export function solveBanner(equation) {
  const b = $('banner');
  b.classList.add('solved');
  $('banner-equation').innerHTML = formatEquation(equation);
}

export function wiggleBanner() {
  const b = $('banner');
  b.classList.remove('wiggle');
  void b.offsetWidth;
  b.classList.add('wiggle');
}

export function hideBanner() { $('banner').classList.add('hidden'); }

export function setBananas(n) { $('banana-count').textContent = n; }
export function setStreak(n) { $('streak-count').textContent = n; }
export function setEgg(points, goal) {
  $('egg-fill').style.width = Math.min(100, (points / goal) * 100) + '%';
}

export function setCombo(n) {
  const c = $('combo');
  if (n >= 2) {
    c.classList.remove('hidden');
    $('combo-count').textContent = n;
    c.style.animation = 'none';
    void c.offsetWidth;
    c.style.animation = '';
  } else {
    c.classList.add('hidden');
  }
}

export function setAction(emoji, opts = {}) {
  const b = $('btn-action'), quest = $('btn-first-quest');
  b.classList.remove('ready', 'idle');
  // At the gate of the first task the hand moves from the banner to this button.
  const gate = emoji === '🌊' && quest?.dataset.quest === 'tide';
  for (const button of [b, quest]) button?.classList.toggle('at-gate', gate);
  const visible = !!emoji || opts.visibleWhenIdle;
  actionHasContext = !!emoji;
  if (visible) {
    const symbol = emoji || '✋';
    if (b.textContent !== symbol) b.textContent = symbol;
    b.classList.remove('hidden');
    b.classList.toggle('idle', !emoji);
    if (opts.ready) b.classList.add('ready');
    if (opts.label) { b.setAttribute('aria-label', opts.label); b.title = opts.label; }
    else refreshLabels();
  } else b.classList.add('hidden');
}

export function hasActionContext() { return actionHasContext; }

export function setActionReady(on) {
  const b = $('btn-action');
  b.classList.toggle('ready', !!on && !b.classList.contains('hidden'));
}

export function showHintButton(on) { $('btn-hint').classList.toggle('hidden', !on); }

export function setJoystickActive(on) {
  $('joystick')?.classList.toggle('active', !!on);
}

export function setJoystickVector(x = 0, y = 0) {
  const k = $('joystick-knob');
  if (!k) return;
  const px = Math.max(-1, Math.min(1, x)) * 38;
  const py = Math.max(-1, Math.min(1, y)) * 38;
  k.style.transform = `translate(${px}px, ${py}px)`;
}

export function setProximityPrompt(text) {
  const p = $('proximity-prompt');
  if (!p) return;
  if (text) {
    if (p.textContent !== text) p.textContent = text;
    p.classList.remove('hidden');
  } else if (p.textContent) {
    p.textContent = '';
    p.classList.add('hidden');
  }
}

// ---------- model fallback panel (always-available visual model) ----------



export function showModelPanel(model) {
  if (!model || model.kind === 'none') return false;
  const p = $('model-panel');
  let html;
  if (model.kind === 'array') {
    const { rows, cols } = model.params;
    if (cols > 12) {
      // partial products breakdown for big columns (e.g. 4 × 21)
      const tens = Math.floor(cols / 10) * 10, ones = cols - tens;
      html = `<div class="mp-caption">${rows} × ${cols} = ${rows} × ${tens} + ${rows} × ${ones}
        = ${rows * tens} + ${rows * ones} = ?</div>`;
    } else {
      let cells = '';
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          cells += `<div class="mp-cell ${r % 2 ? 'alt' : ''}" style="animation-delay:${(r * cols + c) * 22}ms"></div>`;
        }
        cells += `<div class="mp-rowlabel" style="grid-column:${cols + 1}">${r === rows - 1 ? '?' : (r + 1) * cols}</div>`;
      }
      html = `<div class="mp-grid" style="grid-template-columns:repeat(${cols},16px) 30px">${cells}</div>
        <div class="mp-caption">${rows} × ${cols} = ?</div>`;
    }
  } else if (model.kind === 'baskets') {
    const { total, baskets, remainder } = model.params;
    let bs = '';
    for (let b = 0; b < baskets; b++) {
      bs += `<div class="mp-basket">🧺<br><b>?</b></div>`;
    }
    if (remainder > 0) bs += `<div class="mp-basket" style="border-color:var(--pink)">🍓<br><b>+${remainder}</b></div>`;
    html = `<div class="mp-baskets">${bs}</div>
      <div class="mp-caption">${total} ÷ ${baskets} = ?${remainder ? ` <span style="color:#c2497a">rest ${remainder}</span>` : ''}</div>`;
  } else if (model.kind === 'numberline') {
    const { n, d, lo = 0, hi = 1 } = model.params;
    let ticks = '';
    for (let i = 0; i <= d * (hi - lo); i++) {
      ticks += `<div class="mp-tick" style="left:${(i / (d * (hi - lo))) * 100}%"></div>`;
    }
    const pos = ((n / d - lo) / (hi - lo)) * 100;
    html = `<div class="mp-line" style="width:280px">${ticks}
        <div class="mp-mark" style="left:${pos}%">🐵</div>
        <div class="mp-endlabel" style="left:0">${lo}</div>
        <div class="mp-endlabel" style="left:100%">${hi}</div>
      </div>
      <div class="mp-caption" style="margin-top:30px">${formatEquation(`${n}/${d}`)}</div>`;
  } else if (model.kind === 'field') {
    const { skillId, meta, work } = model.params;
    html = `<div class="mp-field">${drawing({ skillId, meta })}</div>
      <div class="mp-caption">${formatEquation(work)}</div>`;
  } else if (model.kind === 'sketch') {
    html = `<div class="mp-field">${model.art}</div><div class="mp-caption">${formatEquation(model.equation)}</div>`;
  } else if (model.kind === 'strip') {
    const { a, b, op } = model.params;
    // place-value row: blocks of a thousand and a hundred, rods of ten and dots of one
    // (the model that teaches carrying). 560 is five blocks and six rods, never 56 rods.
    const numRow = (n, cls) => {
      let s = '', seen = 0, rest = n;
      for (const [worth, shape] of [[1000, 'mp-block big'], [100, 'mp-block'], [10, 'mp-rod'], [1, 'mp-cell']]) {
        let same = '';
        for (; rest >= worth; rest -= worth) {
          same += `<div class="${shape} ${cls}" style="animation-delay:${seen++ * 60}ms">${worth > 1 ? worth : ''}</div>`;
        }
        if (same) s += `<div class="mp-same${worth === 10 ? ' tens' : ''}">${same}</div>`;
      }
      return `<div class="mp-pv">${s}<div class="mp-rowlabel">${n}</div></div>`;
    };
    html = numRow(a, '') +
      `<div class="mp-caption" style="margin:0">${op}</div>` +
      numRow(b, op === '+' ? 'alt' : 'b') +
      `<div class="mp-caption">${a} ${op} ${b} = ?</div>`;
  } else {
    return false;
  }
  hideBubble();
  $('toasts').replaceChildren();
  p.innerHTML = `<div class="model-art">${html}</div><button class="cue-button">${t('cue.try')}</button>`;
  p.querySelector('button').onclick = hideModelPanel;
  p.classList.remove('hidden');
  announce(p.textContent);
  return true;
}

export function hideModelPanel() {
  const panel = $('model-panel');
  if (panel.contains(document.activeElement)) $('btn-hint')?.focus();
  panel.classList.add('hidden');
}

// ---------- Mimi bubble ----------
//
// Two kinds of speech, like the games kids love:
//  - dialogue (default): Zelda-style — the bubble STAYS until the child
//    confirms (tap the bubble, or Space/Enter). Nobody reads at a deadline.
//    Pass an array of pages for longer talk, one confirm per page.
//  - transient: quick in-play reactions (cheers, crab yoinks) that
//    self-dismiss — and never steal the stage from an open dialogue.

let bubbleState = null; // { pages, i, face, onDone } while a dialogue is open

function renderBubblePage(html, face, caret) {
  const b = $('bubble');
  showFace($('bubble-face'), face);
  $('bubble-text').innerHTML = html;
  announce(html);
  $('bubble-next').textContent = t(bubbleState && bubbleState.i + 1 < bubbleState.pages.length ? 'cue.next' : 'cue.try');
  $('bubble-next').classList.toggle('hidden', !caret);
  b.classList.remove('hidden');
  b.style.animation = 'none';
  void b.offsetWidth;
  b.style.animation = '';
}

export function say(htmlOrPages, { ms = 2400, face = '🐵', transient = false, onDone = null } = {}) {
  const pages = (Array.isArray(htmlOrPages) ? htmlOrPages : [htmlOrPages])
    .filter(Boolean)
    .map((p) => (typeof p === 'string' ? { html: p } : p)); // pages may carry their own face
  if (!pages.length) return;
  if (transient && (bubbleState || !$('model-panel').classList.contains('hidden'))) return;
  hideModelPanel();
  $('toasts').replaceChildren(); // a reaction never replaces unread dialogue
  if (bubbleTimer) { clearTimeout(bubbleTimer); bubbleTimer = null; }
  bubbleState = transient ? null : { pages, i: 0, face, onDone };
  renderBubblePage(pages[0].html, pages[0].face || face, !transient);
  if (transient) bubbleTimer = setTimeout(() => hideBubble(), ms);
}

// Returns true if a dialogue consumed the confirm (so Space/Enter can fall
// through to the action button when no bubble is open).
export function advanceBubble() {
  if (!$('model-panel').classList.contains('hidden')) { hideModelPanel(); return true; }
  const st = bubbleState;
  if (!st) return false;
  audio.sfx('click');
  st.i++;
  if (st.i < st.pages.length) {
    const p = st.pages[st.i];
    renderBubblePage(p.html, p.face || st.face, true);
  } else { hideBubble(); st.onDone?.(); }
  return true;
}

export function bubbleOpen() { return !!bubbleState; }

export function hideBubble() {
  if ($('bubble-next') === document.activeElement) $('btn-hint')?.focus();
  $('bubble').classList.add('hidden');
  bubbleState = null;
  if (bubbleTimer) { clearTimeout(bubbleTimer); bubbleTimer = null; }
}

// ---------- toasts ----------

// Mirror transient on-screen text into the screen-reader live region so it's
// announced even though toasts/the bubble are off-canvas or animated.
function announce(html) {
  const el = $('sr-announce');
  if (!el) return;
  el.textContent = String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function toast(text, cls = '') {
  if (bubbleState || !$('model-panel').classList.contains('hidden')) return;
  if (!$('bubble').classList.contains('hidden')) return;
  $('toasts').replaceChildren();
  const el = document.createElement('div');
  el.className = 'toast ' + cls;
  el.innerHTML = text;
  $('toasts').appendChild(el);
  announce(text);
  setTimeout(() => el.remove(), 2800);
}

// ---------- verb panels ----------

export function setTask(kind) {
  if (kind !== 'hub') showFirstQuest(null);
  if (kind) $('hud').dataset.task = kind;
  else $('hud').removeAttribute('data-task');
}

export function setVerbPanel(data) {
  const p = $('verb-panel');
  if (!data) { p.classList.add('hidden'); p.innerHTML = ''; return; }
  p.classList.remove('hidden');
  if (data.kind === 'array') {
    const nums = data.count > 0
      ? `<span style="color:var(--leaf-text)">${data.rows}</span> × <span style="color:#b06a2c">${data.cols}</span> = ${data.count}`
      : '🚩';
    const subKey = data.anchored
      ? (data.offBed ? 'verb.array_offsoil' : 'verb.array_stretch')
      : 'verb.array_plant';
    p.innerHTML = `
      <div>${nums}
        <div class="sub">${t(subKey)}</div>
      </div>`;
  }
}
