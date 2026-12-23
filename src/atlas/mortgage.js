import { audio } from '../audio.js';
import { t } from '../i18n.js';
import { activeProfile } from '../state.js';
import { closeScreen } from '../screens/core.js';
import { button, choices, sheet, tip } from './paper.js';
import { prizeText, saveGardenPrize } from './seedprize.js';
import { canBuyHome, cottage as c, finishHome, homePlan } from './credit.js';
import { chapters, loft } from './kite-cases.js';
import { kiteShop } from './kites.js';

const line = key => t('home.' + key);
const pick = (key, label = line(key), cls = 'at-mint') => button('home-' + key, label, cls);
const badge = text => `<div class="at-purse">${text}</div>`;
const hint = () => pick('hint', '💡 ' + t('hud.hint'), '');
const second = homePlan(true, false)[1];
const split = `${second.paid} = ${second.paid - second.fee} + ${second.fee}`;

function scene(equity, slow) {
  return `<svg viewBox="0 0 240 78" aria-hidden="true" class="at-bike">
    <rect width="240" height="78" rx="14" fill="${slow ? '#a7c7da' : '#9eeaff'}"/>
    <path d="M0 50Q40 0 110 50T240 35V70H0Z" fill="#6abe68"/>
    <path d="M0 52Q110 67 240 50V74H0Z" fill="#a5da4f"/>
    <path d="M71 65V29L120 7L169 29V65Z" fill="#ffe2a1"/>
    <path d="M65 31L120 6L175 31" fill="none" stroke="#bf4937" stroke-width="9" stroke-linecap="round"/>
    <path d="M110 65V50A10 10 0 0 1 130 50V65" fill="#93513d"/>
    ${[0,1,2,3,4,5].map(i => `<rect x="${[78,94,133,149,103,124][i]}" y="${[40,40,40,40,22,22][i]}"
      width="13" height="13" rx="2" fill="${equity >= 4 * (i + 1) ? '#ffda35' : '#346884'}" stroke="#79442d"/>`).join('')}
    <g font-size="23"><text x="12" y="27">${slow ? '🌧️' : '☀️'}</text>
    <text x="32" y="63">🌴</text><text x="177" y="64">🐒${equity === c.price ? '🔑' : '🌻'}</text></g></svg>`;
}

function plans() {
  return badge(line('value') + ' ' + c.price + ' · ' + t('bike.saved') + ' ' + c.deposit) +
    `<p>${line('secure')}</p>
    ${pick('borrow', line('borrow') + `<small>${t('loan.down')} ${c.deposit} · ${t('loan.borrow')} ${c.borrowed}<br>
    ${t('loan.interest')} ${c.interest} · ${t('loan.repay')} ${c.total}<br>
    ${t('loan.monthly')} · ${c.payments.join(' + ')}<br>
    ${t('loan.cost')} · ${c.deposit} + ${c.total} = ${c.cost}</small>`)}
    ${pick('save', line('save') + '<small>' + t('loan.cost') + ' ' + c.price + '</small>')}`;
}

function month(r) {
  const bill = badge(t('bike.month') + ' ' + r.month + '/' + c.months) +
    `<div>${t('loan.start')} ${r.opening} · ${t('bike.pay')} +${r.income} · ${t('bike.food')} −${r.food}</div>
    <b>${r.opening} + ${r.income} − ${r.food} = ${r.opening + r.income - r.food}</b>`;
  if (r.missing) return bill + `<b>${t('loan.due')} ${r.due} · ${line('debt')} ${r.debt}</b>
    <p class="at-receipt" role="status">${t('loan.stop')} ${r.missing}<br>${line('secure')}</p>
    ${pick('save')}`;
  return bill + (r.paid ? `<b>${t('loan.due')} · ${split}</b>${line('split')}` :
    r.purchase ? '<b>🏡 −' + r.purchase + '</b>' : '🎯 ' + c.price) +
    `<b>${t('bike.cash')} 🪙 ${r.cash}</b>` +
    (r.owned ? `<div class="at-receipt">${line('value')} − ${line('debt')} = ${line('equity')}
    <br><b>${c.price} − ${r.debt} = ${r.equity}</b></div>` : '') +
    (r.month < c.months ? pick('next', t('loan.next')) : pick('compare', t('loan.compare')));
}

function compare(game) {
  const result = [false,true].map(borrow => {
    const rows = homePlan(borrow, game.slow), end = rows.at(-1);
    const when = borrow ? '' : ' · 🔑 ' + t('bike.month') + ' ' + rows.find(r => r.purchase).month;
    return `<div><b>${line(borrow ? 'borrow' : 'save')}${when}</b><br>
      ${end.missing ? '⛔ ' + t('bike.month') + ' 1 · ' + t('loan.stop') + ' ' + end.missing :
      `${t('loan.cost')} ${borrow ? c.cost : c.price} · ${t('bike.cash')} (${t('bike.month')} ${end.month}) ${end.cash}`}</div>`;
  }).join('');
  if (game.step === 'equity') return result + badge('☀️ ' + t('loan.regular') + ' · ' + t('bike.month') + ' 2') + `<h3>${line('ask')}</h3>
    <b>${t('loan.down')} ${c.deposit} · ${split}</b>${line('split')}${choices(second.equity, 2)}${hint()}`;
  const proof = badge(line('equity') + ' · ' + c.price + ' − ' + second.debt + ' = ' + second.equity);
  if (game.step === 'risk') return proof + `<h3>${line('risk')}</h3>` + pick('save') + pick('borrow') + hint();
  return `<div class="at-receipt" role="status">✓ ${line('why')}<p>${prizeText(game.prize)}</p></div>`
    + result + pick('loft', '🏠 ' + t('loft.title') + ' ›') + pick('exit', t('garden.visit'), 'at-gold');
}

export function mortgage(g, back) {
  const p = g.profile;
  const current = () => g.profile === p && activeProfile() === p && canBuyHome(p);
  const exit = () => current() ? back() : closeScreen();
  if (!current()) return exit();
  const game = { step: 'menu', helped: false };
  function draw() {
    const { step, borrow, slow, index } = game;
    const r = homePlan(borrow, slow)?.[index];
    const body = step === 'menu' ? `<h3>${line('goal')}</h3>` + pick('regular', '☀️ ' + t('loan.regular')) +
      pick('slow', '🌧️ ' + line('slow')) : step === 'plans' ? plans() : step === 'month' ? month(r) : compare(game);
    const root = sheet(line('title'), `<div class="at-card">
      ${scene(step === 'equity' ? second.equity : r?.equity ?? 0, slow && step !== 'equity')}
      <b>${t('quay.coins')}</b>${body}
      ${step === 'menu' ? '' : pick('reset', '↶ ' + t('bike.again'), '')}</div>`, id => {
      if (!current()) return closeScreen();
      const key = id.slice(5);
      if (key === 'loft') return kiteShop(g, back, chapters.findIndex(([lesson]) => lesson === loft));
      if (key === 'exit') return exit();
      if (key === 'reset') return mortgage(g, back);
      if (step === 'menu') Object.assign(game, { slow: key === 'slow', step: 'plans' });
      else if (step === 'plans' || key === 'save' && step === 'month') {
        Object.assign(game, { borrow: key === 'borrow', step: 'month', index: 0 });
      } else if (key === 'next') game.index++;
      else if (key === 'compare') game.step = 'equity';
      else if (id === 'answer-' + second.equity) Object.assign(game, { equity: second.equity, step: 'risk' });
      else if (key === 'save') {
        if (!finishHome(p, game, key, saveGardenPrize)) return tip(t('garden.reward_error'));
        g.refreshHudCounts();
        audio.sfx('chest');
      } else {
        game.helped = true;
        if (key !== 'hint') audio.sfx('boop');
        return tip(step === 'risk' ? line('why') : line('equity') + ' · 8 + 4 + 4 = ?');
      }
      draw();
    }, exit, 'at-orders', 'yard');
    root.onkeydown = e => {
      if (e.key === 'Escape' && !e.repeat && root.isConnected) { e.preventDefault(); exit(); }
    };
  }
  draw();
}
