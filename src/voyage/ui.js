import { sheet, button, tip, card as picture } from '../atlas/paper.js';
import { esc } from '../screens/core.js';
import { t } from '../i18n.js';
import { loadSave, persistNow } from '../state.js';
import { gardenPrize } from '../atlas/grove.js';
import { prizeText } from '../atlas/seedprize.js';
import { audio } from '../audio.js';
import { stacked } from '../math/stacked.js';

export const card = body => '<div class="vz-card">' + body + '</div>';
export const grid = body => '<div class="at-list">' + body + '</div>';
export const cards = (body, cls = '') => `<div class="at-list at-cards ${cls}">${body}</div>`;
export const bar = (n, total) => `<progress value="${n}" max="${total}"></progress><small>${n} / ${total}</small>`;
export { button, tip, picture, esc };

export function panel(title, body, actions, back) {
  return sheet(title, body, (id, btn) => actions[id]?.(btn), back, 'vz');
}

// Keep the learning record, bookmark and prize in the same write. One
// callback belongs to one solved screen, even across repeated save failures.
export function ticket({ p, game, token }, changes, complete, bananas = 1) {
  let paid;
  return () => {
    const save = loadSave();
    if (game.profile !== p || game.mode !== 'hub' || game.flowToken !== token ||
        save.activeProfile !== p.id || !save.profiles.includes(p)) return;
    if (paid) return paid;
    const keys = [...Object.keys(changes), 'groveLand', 'bananas'];
    const before = new Map();
    for (const key of keys) {
      if (Object.hasOwn(p, key)) before.set(key, p[key]);
    }
    Object.assign(p, changes);
    const prize = gardenPrize(p, bananas, complete);
    if (!persistNow()) {
      for (const key of keys) {
        if (before.has(key)) p[key] = before.get(key);
        else delete p[key];
      }
      return;
    }
    paid = prize;
    game.refreshHudCounts();
    return paid;
  };
}

export function award(ctx, changes, complete, show, back, bananas = 1) {
  const collect = ticket(ctx, changes, complete, bananas);
  function retry() {
    const paid = collect();
    if (paid) return show(paid);
    const root = panel(ctx.w.save, button('vz-retry', '🎁 ' + t('result.retry'), 'at-gold') +
      button('vz-leave', t('result.leave')), { 'vz-retry': retry, 'vz-leave': back }, back);
    root.querySelector('#vz-retry').focus();
  }
  retry();
}

export function receipt(ctx, title, body, actions, back, prize) {
  const garden = Number.isInteger(prize.seed);
  const items = prizeText(prize, !!prize.bananas).split(' · ').map(s => '<span>' + esc(s) + '</span>');
  panel(title, '<div class="vz-prize" role="status">' + items.join('') + '</div>' + body +
    (garden ? button('vz-plant', '🌱 ' + t('result.plant'), 'at-mint') : ''), {
    ...actions,
    'vz-plant': () => ctx.game.atlas.openGarden(ctx.game, prize.seed + 1),
  }, back);
}

// Record once, after a solution. Preserve assistance across retries. The
// previous screen is detached before moving to the next item.
export function ask(ctx, q, next, back) {
  const { w, rng } = ctx;
  const { title, body, answer, hint, why, narrow, score } = q;
  const solution = q.solution ?? answer;
  const write = q.math ? text => stacked(esc(text)) : esc;   // a sum has real fractions, a story does not
  let help = false, tries = 0;
  const tell = message => {
    help = true;
    // A picture that helps to look, where the words could only have been the answer.
    const art = root.querySelector('.vz-art');
    if (!art || tries > 1) return void tip(message);
    if (tries) tip(w.retry);
    art.hidden = false;
    art.scrollIntoView({ block: 'nearest' });
  };
  const submit = value => {
    if (!root.isConnected || value === '') return;
    if (q.matches ? !q.matches(value) : value !== answer) {
      tries++;
      tell(w.retry + ' ' + (tries > 1 ? (why || hint) + ' · ' + solution : hint));
      return;
    }
    const changes = score ? score(help, tries) : {};
    if (ctx.advance) {
      changes.voyage = ctx.advance();
      if (!changes.voyage) return;
    }
    award(ctx, changes, !!ctx.complete, prize => {
      audio.sfx('correct');
      receipt(ctx, title, body + card('✓ <strong>' + write(solution) + '</strong><p>' + write(why || hint) + '</p>') +
        button('vz-next', w.next + ' ›', 'at-mint'), { 'vz-next': () => next(!help, prize) }, back, ctx.summary ? { bananas: prize.bananas } : prize);
    }, back);
  };
  const actions = { 'vz-hint': () => tell(hint) };
  const choices = q.options && (q.sorted ? q.options : rng.shuffle(q.options));
  let controls;
  if (choices) {
    const signs = !q.labels && choices.every(v => /^(?:\p{Extended_Pictographic}|\u200d|\ufe0f)+$/u.test(v));
    controls = '<div class="vz-options ' + (signs ? 'vz-signs' : narrow ? 'vz-numbers' : '') + '">' + choices.map((value, i) => {
      const id = 'vz-a' + i;
      actions[id] = () => submit(value);
      return button(id, write(q.labels?.[i] ?? q.format?.(value) ?? value));
    }).join('') + '</div>';
  } else {
    controls = `<form><input type="text" maxlength="180" aria-label="${esc(title)}" spellcheck="false"
      autocomplete="off" autocorrect="off" autocapitalize="off">${button('vz-send', w.check, 'at-mint')}</form>`;
    actions['vz-send'] = () => submit(root.querySelector('input').value.trim().normalize('NFC').replace(/[’‘]/gu, "'"));
  }
  const sketch = q.art ? `<div class="vz-art" hidden>${q.art}</div>` : '';
  const root = panel(title, body + sketch + controls + button('vz-hint', '💡 ' + w.hint, 'at-link'), actions, back);
  const form = root.querySelector('form');
  if (form) form.onsubmit = e => { e.preventDefault(); actions['vz-send'](); };
  return root;
}
