import { audio } from '../audio.js';
import { t } from '../i18n.js';
import { persistNow } from '../state.js';
import { button } from './paper.js';
import { lessonSheet } from './lesson.js';
import { prizeText, saveGardenPrize } from './seedprize.js';
import { voice, readCase, stopReading } from './read-case.js';
import { rainy } from './kite-cases.js';
import { budget } from './rainy-plan.js';
import { shelter } from './market-art.js';

const line = key => t('rainy.' + key);
const icons = { lunch:'🥪', bus:'🚌', kite:'🪁', drum:'🥁', book:'📘', spare:'☔' };

function pockets(b, reveal, locked) {
  return [b.need, b.goal, 'spare'].map((name, i) => {
    const n = b.amounts[i], label = line(name), id = i ? 'goal' : 'need';
    const adjust = (action, symbol, limit) => locked || i === 2 ? '' :
      `<button id="kt-${id + action}" aria-label="${label} ${symbol} 1" aria-disabled="${limit}">${symbol}</button>`;
    const low = reveal && n < b.prices[i];
    const price = i < 2 || reveal ? ' / ' + b.prices[i] : '';
    const dots = Array.from({ length:n }, () => '<i></i>').join('');
    return `<div class="rain-pocket${low ? ' rain-low' : ''}">
      ${adjust('Down','−',!n)}
      <div><b>${low ? '⚠ ' : icons[name] + ' '}${label} · ${n}${price}</b>
      <span aria-hidden="true">${dots}</span></div>
      ${adjust('Up','+',!b.spare)}</div>`;
  }).join('');
}

function gifts(b) {
  const choose = name => `<button id="kt-${name}" aria-pressed="${name === b.goal}">
    ${name === b.goal ? '✓ ' : ''}${icons[name]} ${line(name)} · ${name === 'kite' ? 4 : 5}</button>`;
  return '<div class="at-list">' + choose('kite') + choose('drum') + '</div>';
}

function controls(locked) {
  if (locked) return button('kt-next', line('next') + ' ›', 'at-mint');
  return `${button('kt-check', line('check'), 'at-gold')}
    <div class="at-list">${button('kt-hint', '💡 ' + t('hud.hint'))}
    ${voice() ? button('kt-read', t('stage.listen')) : ''}</div>`;
}

export function rainyDay(g, game, current, exit, again, advance) {
  const p = g.profile;
  let key = rainy.cases[game.index][0];
  const saved = game.replay ? null : p.flags.rainy?.[key];
  let b = budget(key, saved?.plan), checked = !!saved?.first, locked = false;
  function show(focus, scroll = 0) {
    const trip = key === 'trip', done = trip && locked;
    const outcome = checked ? `<p class="at-receipt">${trip ? '🎒 ' : '🚲 '}${line(trip ? 'zip' : 'flat')}
      ${locked ? '✅ ' + line('fits') + ' · ' + b.spare + ' − ' + b.prices[2] + ' = ' + (b.spare - b.prices[2])
        : b.fits ? '' : '↩ ' + line('short')}</p>` : '';
    const end = done ? `<p class="at-receipt" role="status">${line('end')}
      ${game.prize ? '<br>' + prizeText(game.prize) : ''}</p>
      ${button('kt-exit', t('garden.visit'), 'at-mint')}
      ${button('kt-again', t('picnic.reset'))}
      ${advance ? button('kt-sell', advance.label + ' ›') : ''}` : '';
    const root = lessonSheet({ g, game, current, draw: show, exit }, line('title'), `<div class="at-card">
      ${shelter(key, b.spare)}
      <div class="at-purse">${t('quay.coins')} · ${b.total} 🪙</div>
      <div id="kt-story" role="status">
        ${checked ? '' : '<h3>' + line(key) + '</h3>'}
        ${outcome}
        ${game.hint ? '<p>💡 ' + line(key + 'Hint') + '</p>' : ''}
      </div>
      ${game.error ? '<b role="alert">' + t('business.save_failed') + '</b>' : ''}
      ${trip || locked ? '' : gifts(b)}
      <div class="rain-pots" aria-live="polite">${pockets(b, checked, locked)}</div>
      ${end || controls(locked)}</div>`, id => {
      stopReading(game);
      if (!current()) return exit();
      if (id === 'kt-exit') return exit();
      if (id === 'kt-again') return again();
      if (id === 'kt-sell') return advance.open();
      if (id === 'kt-next') {
        key = 'trip';
        b = budget(key);
        checked = locked = false;
      } else if (id === 'kt-read') return readCase(game, root, '.at-purse,#kt-story,.rain-pocket b,.at-list button[aria-pressed]');
      else if (id === 'kt-check' || id === 'kt-hint') {
        game.plan = b.plan;
        const pick = id === 'kt-hint' ? 'hint' : b.fits ? 'fits' : 'short';
        if (rainy.answer(p, game, key, pick, persistNow, saveGardenPrize)) {
          if (game.prize) g.refreshHudCounts();
          if (pick !== 'hint') {
            checked = true;
            locked = b.fits;
            audio.sfx(locked ? 'chest' : 'boop');
          }
        }
      } else {
        const plan = { ...b.plan };
        if (id === 'kt-drum' || id === 'kt-kite') plan.drum = id === 'kt-drum';
        else {
          const field = id.startsWith('kt-need') ? 'now' : 'later', add = id.endsWith('Up');
          if (add ? !b.spare : !plan[field]) return;
          plan[field] += add ? 1 : -1;
        }
        b = budget(key, plan);
        return show(id, root.scrollTop);
      }
      show();
    }, 'at-orders rain-shop');
    if (focus) {
      root.scrollTop = scroll;
      root.querySelector('#' + focus).focus({ preventScroll: true });
    }
  }
  show();
}
