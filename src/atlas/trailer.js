import { audio } from '../audio.js';
import { t } from '../i18n.js';
import { activeProfile } from '../state.js';
import { closeScreen } from '../screens/core.js';
import { button, choices, sheet, tip } from './paper.js';
import { picture } from './bike.js';
import { prizeText, saveGardenPrize } from './seedprize.js';
import { canCompare, finishTrailer, offers, trailerPlan } from './credit.js';

const line = key => t('loan.' + key);
const pick = (key, label = line(key), cls = 'at-mint') => button('loan-' + key, label, cls);
const hint = () => pick('hint', '💡 ' + t('hud.hint'), '');
const rewind = () => pick('reset', '↶ ' + t('bike.again'), '');
const routeNames = ['cash','save','short','long'];
const badge = text => `<div class="at-purse">${text}</div>`;
const cash = amount => t('bike.cash') + ' 🪙 ' + amount;

function menu(plan) {
  return `<h3>${line('goal')}</h3>${badge(t('bike.saved') + ' ' + plan.saved + ' · ' + line('price') + ' ' + plan.price)}
    ${pick('cash')}${pick('save')}
    <b>${line('down')} ${offers.short.deposit} · ${line('borrow')} ${offers.short.borrowed}</b>
    ${Object.entries(offers).map(([key, o]) => pick(key, line(key) +
      `<small>${o.payments.join(' + ')} = ${o.total} · ${line('interest')} ${o.interest}</small>`)).join('')}`;
}

function agreement({ route, saved, upfront, terms: o }) {
  return badge(line(route)) + (o ? `
    <b>${line('price')} ${o.price} − ${line('down')} ${upfront} = ${line('borrow')} ${o.borrowed}</b>
    <div>${line('meaning')}</div>
    <b>${line('interest')} +${o.interest} · ${line('repay')} ${o.total}</b>
    <b>${line('monthly')} · ${o.payments.join(' + ')}</b>
    <b>${line('cost')} · ${upfront} + ${o.total} = ${o.cost}</b>` : '') +
    `<b>${cash(saved - upfront)}</b><p>${line('try')}</p>
    ${pick('regular', '☀️ ' + line('regular') + '<small>🥖 +10 · 🍲 −4</small>')}
    ${pick('storm', '⛈️ ' + line('storm') + '<small>🥖 +6 · 🍲 −4 · 🔧 −10</small>')}${rewind()}`;
}

function formula(r) {
  return r.missing ? `${r.repair + r.due} − ${r.available}` :
    `${r.available} − ${r.repair + r.due + r.purchase}`;
}

function month(game, plan, r) {
  const { month, opening, earnings, extra, food, repair, available, purchase, due, missing } = r;
  const first = game.step === 'count';
  const bill = `${badge(t('bike.month') + ' ' + month + '/5 · ' + line(plan.route))}
    <b>${line('start')} · 🪙 ${opening}</b>
    <div>🥖 ${t('bike.pay')} +${earnings} · 🍲 ${t('bike.food')} −${food}
    ${extra ? '<br>🚲 ' + line('extra') + ' +' + extra : ''}</div>
    <b>${opening} + ${earnings}${extra ? ' + ' + extra : ''} − ${food} = ${available}</b>
    ${repair ? '<b>🔧 ' + t('bike.storm') + ' −' + repair + '</b>' : ''}
    ${due ? '<b>' + line('due') + ' ' + due + '</b>' : ''}
    ${purchase ? '<b>🚲 ' + line('price') + ' −' + purchase + '</b>' : ''}`;
  if (first) return bill + `<h3>${missing ? line('missing') : t('bike.count')}</h3>
    ${choices(missing || r.cash, due)}${hint()}${rewind()}`;
  const left = plan.terms && due ? `<label>${line('balance')} · <b>${r.remaining + r.paid} − ${r.paid} = ${r.remaining}</b>
    <progress style="width:100%" value="${r.remaining}" max="${plan.terms.total}"></progress></label>` : '';
  if (missing) return bill + left + `<b role="status" class="at-receipt">${cash(r.cash)}<br>
    ${line('stop')} · ${formula(r)} = ${missing}</b>` + rewind();
  return bill + left + `<b class="at-receipt">${cash(r.cash)} · ${r.owned ? '✓ 🚲' : '🎯 ' + (plan.reserve + plan.price)}</b>`
    + (month < plan.rows.length ? pick('next') : pick('compare')) + rewind();
}

function compare(game, plan) {
  const ready = game.step === 'done';
  if (game.step === 'afford') return `${badge(line('why'))}
    <h3>${line('fits')}</h3>
    ${['long','short'].map(key => {
    const n = offers[key].payments[0];
    return pick('pay-' + n, line(key) + ' · 🪙 ' + n);
  }).join('')}${hint()}${rewind()}`;
  return `${badge(t('bike.month') + ' 5 · ' + (plan.storm ? '⛈️' : '☀️'))}
    ${ready ? `<div class="at-receipt" role="status">✓ ${line('fitsResult')}
      ${game.prize ? '<p>' + prizeText(game.prize) + '</p>' : ''}</div>` : ''}
    <b>${line('cost')} / ${t('bike.cash')}</b>
    ${routeNames.map(key => {
    const alt = trailerPlan(key, plan.storm), end = alt.rows.at(-1);
    const total = alt.terms?.cost ?? alt.price;
    return `<div>${key === plan.route ? '✓ ' : ''}${line(key)}<br>
      <b>${total} / ${end.missing ? '⛔ ' + t('bike.month') + ' 1 · ' + line('stop') + ' ' + end.missing : '🪙 ' + end.cash}</b>
      ${alt.terms ? '<br>' + line('interest') + ' ' + alt.terms.interest + ' · ' + alt.terms.payments.join(' + ') : ''}</div>`;
  }).join('')}
    ${ready ? button('loan-exit', t('garden.visit'), 'at-gold') :
    `<h3>${line('question')}</h3>${pick('higher')}${pick('longer')}${hint()}`}${rewind()}`;
}

export function trailer(g, back) {
  const p = g.profile;
  const current = () => p === g.profile && p === activeProfile() && canCompare(p);
  const exit = () => current() ? back() : closeScreen();
  if (!current()) return exit();
  const game = { step: 'menu', route: 'cash', storm: false, helped: false, index: 0 };
  function draw() {
    const plan = trailerPlan(game.route, game.storm), r = plan.rows[game.index];
    const { step } = game;
    const body = step === 'menu' ? menu(plan) : step === 'terms' ? agreement(plan)
      : ['count','month'].includes(step) ? month(game, plan, r) : compare(game, plan);
    const root = sheet(line('title'), `<div class="at-card">
      ${step === 'compare' ? '' : picture(true, !!r.repair && step !== 'menu' && step !== 'terms', step === 'menu' || r.owned)}
      <b>${t('quay.coins')}</b>${body}</div>`, id => {
      if (!current()) return closeScreen();
      const key = id.slice(5);
      if (key === 'exit') return exit();
      if (key === 'reset') return trailer(g, back);
      if (key === 'hint' || key === 'higher' || key === 'pay-7'
        || (step === 'count' && Number(id.slice(7)) !== (r.missing || r.cash))) {
        game.helped = true;
        if (key !== 'hint') audio.sfx('boop');
        return tip(step === 'compare' ? line('why') : step === 'afford' ? '4 ≤ 5 < 7' : '↻ ' + formula(r) + ' = ?');
      }
      if (step === 'menu') Object.assign(game, { route: key, step: 'terms' });
      else if (step === 'terms') Object.assign(game, { storm: key === 'storm', step: 'count' });
      else if (step === 'count') game.step = 'month';
      else if (key === 'next') game.index++;
      else if (key === 'compare') game.step = 'compare';
      else if (key === 'longer') Object.assign(game, { step: 'afford', reason: key });
      else if (key.startsWith('pay-')) {
        if (!finishTrailer(p, game, Number(key.slice(4)), saveGardenPrize)) return tip(t('garden.reward_error'));
        g.refreshHudCounts();
        audio.sfx('chest');
      }
      draw();
    }, exit, 'at-orders', 'yard');
    root.onkeydown = e => {
      if (e.key === 'Escape' && !e.repeat && root.isConnected) { e.preventDefault(); exit(); }
    };
  }
  draw();
}
