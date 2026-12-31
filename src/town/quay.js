import { plantButton } from './prize.js';
import { audio } from '../audio.js';
import { t, character } from '../i18n.js';
import { persistNow } from '../state.js';
import { button, choices, say } from '../atlas/paper.js';
import { prizeText, saveGardenPrize } from '../atlas/seedprize.js';
import { budget, fundQuay, project, switchLift } from './budget.js';
import { market } from './freight.js';
import { crane } from './cargo.js';
import { face } from './portrait.js';

const line = key => t('quay.' + key);
const control = (key, label = key, cls = '') => button('q-' + key, line(label), cls);
const people = ['Tuk', 'Pip'];

function forecast(lines) {
  const amounts = lines.map(({ base, raised }, i) =>
    `<b>${i ? '💧' : '🍓'} ${base} → ${raised}</b>`).join('');
  return `<div class="fr-store">${amounts}</div>`;
}

function workers(plan, { fees, phase }) {
  return `<div class="q-note">${line(fees ? 'trips' : 'equal')}</div>
    <div class="q-paper">${line('earnings')}
    ${plan.homes.map(({ gross, trips, charge, rebate, paid, left }, i) =>
    `<div class="q-home"><span>${face(i ? 'bunny' : 'turtle')}${character(people[i])}</span>
      <div>${fees ? trips + ' × 2' : charge}${rebate ? ' − 2' : ''}${fees || rebate ? ' = ' + paid : ''} 🪙
      <strong>${gross} − ${paid} = ${!i && phase === 'home' ? '?' : left}</strong></div></div>`).join('')}</div>`;
}

function accounts(plan, game) {
  const { reserve, fund, cost, wages, parts, homes, left } = plan;
  const built = game.phase === 'built';
  return `<div class="q-paper">${line('pot')}
    <b>${reserve} + ${homes[0].paid} + ${homes[1].paid} = ${fund}</b>
    ${line('cost')}<b>${wages} + ${parts} = ${cost}</b>
    ${line('balance')}<b>${fund} − ${cost} = ${built ? left : '?'}</b></div>`;
}

function choose() {
  return `<div class="hx-quest">${line('visits')}<br>${line('choose')}</div>
    ${control('tax', 'equal', 'fr-gold')}${control('fee', 'trips', 'fr-green')}`;
}

function comparison(before, plan) {
  if (!before) return '';
  const amounts = plan.homes.map(({ left }, i) =>
    character(people[i]) + ' ' + before.homes[i].left + ' → ' + left);
  return `<div class="q-credit">${line('change')}<b>${amounts.join(' · ')}</b>
    ${line('balance')} <b>${before.left} → ${plan.left}</b></div>`;
}

function receipt(game, plan, lines) {
  const stopped = game.source.paused;
  return `<div class="q-note" role="status">${stopped ? '⏸ ' + line('paused') : '✅ ' + line('ready')}
    ${game.prize ? '<b>' + prizeText(game.prize) + '</b>' : ''}</div>
    ${plantButton(game.prize)}
    ${accounts(plan, game)}${comparison(game.before, plan)}
    <div class="fr-pair">${control('switch', stopped ? 'start' : 'stop')}${control('reset', 'compare')}</div>
    ${control('trade', lines.every(l => l.path.length < 2) ? 'road' : 'trade', 'fr-green')}`;
}

function question(game, plan) {
  const first = game.phase === 'home', row = plan.homes[0];
  const hint = first ? `${row.gross} − ${row.paid}` : `${plan.fund} − ${plan.cost}`;
  return `${first ? `<button id="q-credit" aria-pressed="${game.credit}">${game.credit ? '✓' : '＋'} ${line('credit')}</button>`
    : accounts(plan, game)}
    <div class="hx-quest" role="status">${line(first ? 'keep' : 'remain')}
      ${game.missed ? '<b>↻ ' + hint + ' = ?</b>' : ''}</div>
    ${choices(first ? row.left : plan.left, Number(game.fees) + Number(game.credit))}
    ${control('reset', 'compare')}`;
}

export function drawQuay({ root, quay: game, p, look }, focus) {
  const { phase, credit, fees } = game;
  const plan = budget(fees, credit), { lines } = market(p, undefined, look);
  const intro = phase === 'choose', built = phase === 'built';
  root.innerHTML = `<section class="hx-land pk-board q-board">
    <header>${button('hx-back', '‹')}<h2>${line('title')}</h2>${button('q-reset-plan', '↻')}</header>
    <div class="q-scene"><svg aria-hidden="true" viewBox="-35 -46 67 59">${crane}</svg>
    <div>${line('goal')}<strong>${line('coins')}</strong></div></div>
    ${intro || built ? forecast(lines) : ''}
    ${intro ? '<div class="q-note">' + line('limit') + '</div>' : workers(plan, game)}
    ${credit && phase !== 'home' && !intro ? '<div class="q-credit">✓ ' + line('credit') + '</div>' : ''}
    </section><section class="fr-shelf pk-panel q-actions">
    ${game.error ? '<div role="alert" class="hx-quest">' + t('business.save_failed') + '</div>' : ''}
    ${intro ? choose() : built ? receipt(game, plan, lines) : question(game, plan)}</section>`;
  root.querySelector('#hx-back').ariaLabel = say('Terug', 'Back');
  root.querySelector('#q-reset-plan').ariaLabel = t('picnic.reset');
  root.scrollTop = 0;
  const target = root.querySelector(focus ? '#' + focus : '#hx-plant');
  (target || root).focus({ preventScroll: true });
  target?.scrollIntoView({ block: 'nearest' });
}

export function quayAction(a, id, leave) {
  if (id === 'hx-back' || id === 'q-trade') {
    delete a.quay;
    return leave();
  }
  const source = project(a.p);
  if (id === 'fr-quay' || id === 'q-reset' || id === 'q-reset-plan') {
    const saved = id === 'fr-quay' && source;
    a.quay = { phase: saved ? 'built' : 'choose', source, helped: false,
      fees: !!saved && saved.fees, credit: !!saved && saved.credit };
    return drawQuay(a);
  }
  const game = a.quay;
  game.error = game.missed = false;
  if (game.phase === 'choose' && ['q-tax','q-fee'].includes(id)) {
    game.phase = 'home';
    game.fees = id === 'q-fee';
  } else if (game.phase === 'home' && id === 'q-credit') {
    game.credit = !game.credit;
  } else if (game.phase === 'built' && id === 'q-switch') {
    game.error = !switchLift(a.p, game, persistNow);
  } else if (['home','fund'].includes(game.phase) && id.startsWith('answer-')) {
    const plan = budget(game.fees, game.credit), first = game.phase === 'home';
    if (Number(id.slice(7)) !== (first ? plan.homes[0].left : plan.left)) {
      game.missed = game.helped = true;
      audio.sfx('boop');
    } else if (first) {
      game.phase = 'fund';
      audio.sfx('coin');
    } else if (fundQuay(a.p, game, Number(id.slice(7)), saveGardenPrize, persistNow)) {
      a.g.refreshHudCounts();
      audio.sfx('chest');
    } else game.error = true;
  }
  drawQuay(a, game.missed || game.error || id === 'q-switch' ? id : null);
}
