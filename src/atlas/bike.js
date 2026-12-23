import { audio } from '../audio.js';
import { t } from '../i18n.js';
import { activeProfile } from '../state.js';
import { closeScreen } from '../screens/core.js';
import { sheet, button, choices, tip } from './paper.js';
import { prizeText, saveGardenPrize } from './seedprize.js';
import { deliveryPlan, finishRide } from './deliveries.js';

const line = key => t('bike.' + key);
const pick = (key, icon, detail = '') => button('bike-' + key,
  icon + ' ' + line(key) + (detail ? '<small>' + detail + '</small>' : ''), 'at-mint');

export function picture(owned, rain, trailer = false) {
  return `<svg viewBox="0 0 240 78" aria-hidden="true" class="at-bike">
    <rect width="240" height="78" rx="14" fill="${rain ? '#92b8d5' : '#9eeaff'}"/>
    <path d="M0 48Q40 0 98 50T240 39V64H0" fill="#6abe68"/>
    <path d="M0 52Q48 62 76 48T240 47V69H0" fill="#97d750"/>
    <path d="M0 58H240V72H0" fill="#ffca70"/>
    <ellipse cx="124" cy="66" rx="66" ry="5" fill="#87472055"/>
    <g fill="white" stroke="#173f5a" stroke-width="4">
    <circle cx="91" cy="51" r="15"/><circle cx="155" cy="51" r="15"/>
    <path d="M91 51L108 29L120 51H91M120 51L146 30H108L106 25H99M155 51L145 21H137"
      fill="none" stroke="#c63d28" stroke-linejoin="round"/>
    <path d="M67 18H96L93 31H70Z" fill="#ffb135"/></g>
    <g font-size="24"><text x="68" y="24">🥖</text><text x="100" y="26">🐒</text>
    <text x="195" y="32">${rain ? '⛈️' : owned ? '⭐' : '☀️'}</text>
    ${trailer ? `<path d="M56 48H91" stroke="#173f5a" stroke-width="4"/>
      <text x="9" y="43">🥖🥖</text>
      <path d="M9 35H64L60 54H13Z" stroke="#753828" stroke-width="3" fill="#ffb135"/>
      <path d="M11 41H62" stroke="#fff1a7" stroke-width="4"/>
      <circle cx="35" cy="58" r="8" fill="white" stroke="#173f5a" stroke-width="4"/>`
    : '<text x="15" y="55">🌻</text>'}</g></svg>`;
}

const ask = (label, amount, salt) => `<b>${line(label)}</b>${choices(amount, salt)}
  ${button('bike-hint', '💡 ' + t('hud.hint'))}`;

function saving(b, reserve) {
  const total = b.available + b.surplus;
  return `<div class="at-purse">🛡️ ${line('reserve')} · ${b.reserve}</div>` +
    (reserve ? `<b>🪙 ${b.first} − ${b.reserve} = ?</b>${ask('jar', b.available, 1)}` :
      `<h3>🚲 ${b.available} / ${b.price}</h3>
      <progress style="width:100%" value="${b.available}" max="${b.price}" aria-label="${line('title')}"></progress>
      <b>${line('month')} 2 · 🥖 +${b.income} 🍲 −${b.food}</b>
      <b>${b.available} + ${b.surplus} = ${total}</b>
      ${pick('now', '🚲', total + ' − ' + b.price + ' = ' + (total - b.price) + ' · 🛡️ ' + b.reserve)}`);
}

function story(game, b) {
  const { step, wait, storm, quiet, prize } = game;
  if (step === 'start') return `<h3>${line('goal')}</h3>
    <div class="at-purse">🪙 ${line('saved')} ${b.saved}</div>
    <p>🥖 ${line('pay')} +${b.income}<br>🍲 ${line('food')} −${b.food}</p>
    ${ask('count', b.first, 0)}`;
  if (step === 'plan') return `<h3>${line('cash')} 🪙 ${b.first}</h3>
    <p>${line('month')} 1 · ${b.income} − ${b.food} = +${b.surplus}</p>
    ${pick('now', '🚲', b.first + ' − ' + b.price + ' = ' + (b.first - b.price))}
    ${pick('wait', '🛡️')}`;
  if (step === 'reserve' || step === 'saved') return saving(b, step === 'reserve');
  const receipt = `<div class="at-purse">✓ 🚲 ${line('owned')} · ${line('month')} ${b.months}</div>
    <b>${line('purchase')} · ${b.first}${wait ? ' + ' + b.surplus : ''} − ${b.price} = ${b.cash}</b>`;
  if (step === 'weather') return receipt + `<p>${line('test')}</p>
    ${pick('storm', '⛈️', '−4')}${pick('sun', '☀️')}`;
  const paid = storm ? `<b>⛈️ ${line('storm')} · ${b.cash} − ${b.repair} = ${b.cash - b.repair}</b>` : '';
  if (b.short) return receipt + `<p role="status">⛈️ ${line('short')}</p>
    <b>🪙 ${b.repair} − ${b.cash} = ${b.short}</b>${pick('rewind', '↶')}`;
  if (step === 'orders') return receipt + paid + `<p>${line('expect')}</p>
    <b>🔧 ${line('upkeep')} −${b.upkeep}<br>${line('expected')} · 3 × 2 − ${b.upkeep} = ${b.forecast}</b>
    ${pick('busy', '🥖🥖🥖')}${pick('quiet', '🧺')}`;
  const work = `<p>${line(quiet ? 'quiet' : 'busy')} · ${b.orders} × 2 = ${b.extra}<br>
    🔧 ${line('upkeep')} −${b.upkeep}</p>`;
  if (step === 'work') return receipt + paid + work + ask('count', b.left, b.orders);
  return receipt + paid + work + `<div class="at-receipt" role="status">
    ${line('expected')} +${b.forecast} · ${line(quiet ? 'loss' : 'gain')} ${b.result > 0 ? '+' : ''}${b.result}<br>
    ${line('cash')} 🪙 ${b.left} · ✓ 🚲${prize ? '<p>' + prizeText(prize) + '</p>' : ''}</div>
    ${pick(quiet ? 'busy' : 'quiet', '↔')}${pick('again', '↻')}${button('bike-back', t('garden.visit'), 'at-gold')}`;
}

export function bike(g, back) {
  const p = g.profile, game = { step: 'start', helped: false };
  const current = () => g.profile === p && activeProfile() === p;
  const exit = () => current() ? back() : closeScreen();
  function draw() {
    const b = deliveryPlan(game.wait, game.storm, game.quiet);
    const start = game.step === 'start', reserve = game.step === 'reserve';
    const art = picture(['weather','orders','work','done'].includes(game.step), game.storm);
    const root = sheet(line('title'), `<div class="at-card">${art}<b>${t('quay.coins')}</b>
      ${story(game, b)}</div>`, id => {
      if (!current()) return closeScreen();
      if (id === 'bike-back') return exit();
      if (id === 'bike-again') return bike(g, back);
      if (id === 'bike-rewind') {
        game.step = 'plan';
        delete game.storm;
      } else if (game.step === 'plan') {
        game.wait = id === 'bike-wait';
        game.step = game.wait ? 'reserve' : 'weather';
      } else if (game.step === 'saved') {
        game.step = 'weather';
      } else if (game.step === 'weather') {
        game.storm = id === 'bike-storm';
        game.step = 'orders';
      } else if (game.step === 'orders' || game.step === 'done') {
        delete game.prize;
        game.quiet = id === 'bike-quiet';
        game.step = 'work';
      } else if (id.startsWith('answer-') || id === 'bike-hint') {
        const answer = id === 'bike-hint' ? null : Number(id.slice(7));
        if (answer !== (start ? b.first : reserve ? b.available : b.left)) {
          game.helped = true;
          if (id !== 'bike-hint') audio.sfx('boop');
          return tip('↻ ' + (start ? `${b.saved} + ${b.income} − ${b.food}`
            : reserve ? '🪙 '.repeat(b.available) + '🛡️ '.repeat(b.reserve)
            : `${b.cash - b.repair} + ${b.extra} − ${b.upkeep}`) + ' = ?');
        }
        if (start) game.step = 'plan';
        else if (reserve) game.step = 'saved';
        else {
          if (!finishRide(p, game, answer, saveGardenPrize)) return tip(t('garden.reward_error'));
          g.refreshHudCounts();
          audio.sfx('chest');
        }
      }
      draw();
    }, exit, 'at-orders', 'yard');
    root.onkeydown = e => {
      if (e.key === 'Escape' && !e.repeat && root.isConnected) {
        e.preventDefault();
        exit();
      }
    };
  }
  draw();
}
