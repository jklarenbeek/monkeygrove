import { sheet, button, tip } from '../atlas/paper.js';
import { esc } from '../screens/core.js';
import { persistNow } from '../state.js';
import { audio } from '../audio.js';

export const card = body => '<div class="vz-card">' + body + '</div>';
export const grid = body => '<div class="at-list">' + body + '</div>';
export const bar = (n, total) => `<progress value="${n}" max="${total}"></progress><small>${n} / ${total}</small>`;
export { button, tip, esc };

export function panel(title, body, actions, back) {
  return sheet(title, body, (id, btn) => actions[id]?.(btn), back, 'vz');
}

export function commit(ctx, changes) {
  const { p, w } = ctx;
  const before = Object.fromEntries(Object.keys(changes).map(k => [k, p[k]]));
  Object.assign(p, changes);
  if (persistNow()) return true;
  Object.assign(p, before);
  tip(w.save);
  return false;
}

// Record once, after a solution. Preserve assistance across retries. The
// previous screen is detached before moving to the next item.
export function ask(ctx, q, next, back) {
  const { w, rng } = ctx;
  const { title, body, answer, hint, why, narrow, score } = q;
  const solution = q.solution ?? answer;
  let help = false, tries = 0;
  const tell = message => {
    help = true;
    tip(message);
  };
  const submit = value => {
    if (!root.isConnected || value === '') return;
    if (q.matches ? !q.matches(value) : value !== answer) {
      tries++;
      tell(w.retry + ' ' + (tries > 1 ? (why || hint) + ' · ' + solution : hint));
      return;
    }
    if (score && !score(help, tries)) return;
    audio.sfx('correct');
    panel(title, body + card('✓ <strong>' + esc(solution) + '</strong><p>' + esc(why || hint) + '</p>') +
      button('vz-next', w.next + ' ›', 'at-mint'), { 'vz-next': () => next(!help) }, back);
  };
  const actions = { 'vz-hint': () => tell(hint) };
  const choices = q.options && (q.sorted ? q.options : rng.shuffle(q.options));
  let controls;
  if (choices) {
    controls = '<div class="vz-options ' + (narrow ? 'vz-numbers' : '') + '">' + choices.map((value, i) => {
      const id = 'vz-a' + i;
      actions[id] = () => submit(value);
      return button(id, esc(q.labels?.[i] ?? q.format?.(value) ?? value));
    }).join('') + '</div>';
  } else {
    controls = `<form><input type="text" maxlength="180" aria-label="${esc(title)}" spellcheck="false"
      autocomplete="off" autocorrect="off" autocapitalize="off">${button('vz-send', w.check, 'at-mint')}</form>`;
    actions['vz-send'] = () => submit(root.querySelector('input').value.trim().normalize('NFC').replace(/[’‘]/gu, "'"));
  }
  const root = panel(title, body + controls + button('vz-hint', '💡 ' + w.hint, 'at-link'), actions, back);
  const form = root.querySelector('form');
  if (form) form.onsubmit = e => { e.preventDefault(); actions['vz-send'](); };
  return root;
}
