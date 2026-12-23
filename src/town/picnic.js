import { plantButton } from './prize.js';
import { t } from '../i18n.js';
import { audio } from '../audio.js';
import { button as btn, say } from '../atlas/paper.js';
import { saveGardenPrize, prizeText } from '../atlas/seedprize.js';
import { face } from './portrait.js';
import { bill, buy, deal, rescue } from './loaves.js';

const line = key => t('picnic.' + key);
export const picnicTitle = () => line('title');
const sellers = ['🐻', '🐰'];
const marks = { open: '⚓', lock: '⛵🚫', pact: '✉️', late: '⛵', oven: '🔥', club: '🔒' };
const choice = (id, icon, key = id) => btn('pk-' + id, icon + ' ' + line(key));
const friends = ['turtle', 'owl', 'monkey', 'bunny'];
const portraits = new Map();
function portrait(id) {
  if (!portraits.has(id)) portraits.set(id, face(id));
  return portraits.get(id);
}

function blanket(fed) {
  return '<div class="pk-cloth" aria-hidden="true">' + friends.map((id, i) =>
    `<span>${portrait(id)}<b class="${i === fed - 1 ? 'hx-pop' : ''}">${i < fed ? '🍞' : '🍽️'}</b></span>`).join('') + '</div>';
}

function booths({ stalls, cash }, rule) {
  return '<div class="pk-pair">' + stalls.map(({ owner, left, price }, i) => {
    if (rule === 'late' && i) return '<div class="pk-boat">⛵ 🐰</div>';
    return `<button id="pk-buy-${i}" ${!left || cash < price ? 'disabled' : ''}>
      ${sellers[owner]} · 🍞 = 🪙${price}<br>${'🍞'.repeat(left) || '—'}</button>`;
  }).join('') + '</div>';
}

function receipt(round) {
  const { receipts, fed, cash } = bill(round);
  return `<div class="pk-bill"><b>${marks[round.rule]} 🍞 ${fed}/4 · 🪙 ${cash}</b>
    ${receipts.map(({ sales, paid, gain }, i) =>
    `<span>${sellers[i]} ${sales} − ${paid} = ${gain}</span>`).join('')}</div>`;
}

function stories(flags) {
  return `<div class="pk-choices">
    ${choice('lock', flags.picnicLock ? '✓ 🔒' : '🔒', 'key')}
    ${choice('pact', flags.picnicPact ? '✓ ✉️' : '✉️', 'note')}
    ${choice('late', '⛵', 'boat')}
    ${choice('bake', flags.picnicOven ? '✓ 🔥' : '🔥', 'bake')}</div>`;
}

function decision(p, game, b) {
  const { round, before, done, prize, hint } = game;
  const { rule } = round;
  if (game.setup === 'access') return `<div class="pk-pair">${choice('club', '🔒', 'private')}${choice('share', '🤝')}</div>`;
  if (game.setup === 'price') return `<div class="hx-quest">${line('price')}</div>
    <div class="pk-pair">${btn('pk-low', '🐻 🍞 = 🪙1')}${btn('pk-keep', '🐻 🍞 = 🪙2')}</div>`;
  if (b.fed === 4) {
    if (rule === 'club') return choice('share', '🤝');
    if (!before || done) return `<div class="hx-quest" role="status">${done ? '🎉 ' : ''}${line(done && rule !== 'oven' ? 'restored' : 'fed')}
      ${prize ? '<b>' + prizeText(prize) + '</b>' : ''}</div>${plantButton(prize)}${stories(p.flags)}`;
    if (rule === 'oven') return `<div class="hx-quest">${line('what')}</div>
      <div class="pk-pair">${choice('fixed', '🤝', 'agreed')}${choice('tool', '🔥')}</div>`;
    return `<div class="hx-quest">${line('why')}</div>
      <div class="pk-pair">${choice('blocked', '🔑')}${choice('agreed', '🤝')}</div>`;
  }
  if (rule === 'late' && b.fed === 2) return choice('invite', '⛵');
  if (!b.stuck) return '<div class="hx-quest">' + line('tap') + '</div>';
  const fix = rule === 'lock' ? choice('unlock', '🔑') : choice('reject', '✋');
  const other = choice('switch', '↔️');
  return `<div class="hx-quest">${hint ? '' : '🪙2 &lt; 🪙4 · '}${line(hint || 'stuck')}</div>
    <div class="pk-pair">${rule === 'lock' ? other + fix : fix + other}</div>`;
}

export function drawPicnic({ root, picnic: game, p }, focus) {
  const { round, before, error, hint } = game;
  const b = bill(round), end = b.fed === 4, rule = round.rule;
  const clue = end && hint ? hint : before && rule === 'open' ? 'again' : rule;
  const icon = marks[end && hint ? before.rule : rule];
  root.innerHTML = `<section class="hx-land pk-board">
    <header>${btn('hx-back', '‹')}<h2>${portrait('mimi')}${picnicTitle()}</h2>${btn('pk-reset', '↻')}</header>
    ${blanket(b.fed)}
    <div class="fr-store" role="status">🍞 ${b.fed}/4 · ${line('coins')} 🪙 ${b.cash}</div>
    ${!end && !game.setup ? booths(b, rule) : ''}
    </section><section class="fr-shelf pk-panel">
    ${end && !hint && rule !== 'club' ? '' : `<div class="pk-tale">${icon} ${line(clue)}</div>`}
    ${game.done && before.rule === 'pact' ? `<div class="pk-tale">${line('both')}</div>` : ''}
    ${end || b.stuck ? `<div class="pk-paper">${line('sales')}
      <div class="pk-pair">${before ? receipt(before) : ''}${receipt(round)}</div></div>` : ''}
    ${error ? '<div role="alert" class="hx-quest">' + t('business.save_failed') + '</div>' : ''}
    ${decision(p, game, b)}</section>`;
  root.querySelector('#hx-back').ariaLabel = say('Terug', 'Back');
  root.querySelector('#pk-reset').ariaLabel = line('reset');
  root.scrollTop = 0;
  const target = root.querySelector('#' + focus + ':enabled') || root.querySelector('#hx-plant');
  (target || root).focus({ preventScroll: true });
  target?.scrollIntoView({ block: 'nearest' });
}

function oven(game, key) {
  if (key === 'club') game.round = deal('club');
  else if (key === 'share') {
    if (game.round.rule === 'club') game.before = game.round;
    game.round = deal('oven');
    game.setup = 'price';
    return;
  } else game.round = deal('oven', key === 'low' ? 1 : 2);
  delete game.setup;
}

export function picnicAction(a, id, leave) {
  if (id === 'hx-back') {
    delete a.picnic;
    return leave();
  }
  if (id === 'fr-picnic' || id === 'pk-reset') a.picnic = { round: deal() };
  const g = a.picnic, r = g.round, b = bill(r), key = id.slice(3);
  const lock = r.rule === 'lock';
  if (g.setup || (r.rule === 'club' && b.fed === 4)) {
    oven(g, key);
  } else if (id.startsWith('pk-buy-')) {
    if (!buy(r, Number(id.at(-1)))) return;
    audio.sfx('coin');
  } else if (b.fed === 4 && (!g.before || g.done)) {
    if (key === 'bake') a.picnic = { round: deal('oven'), setup: 'access', before: r };
    else if (['lock', 'pact', 'late'].includes(key)) a.picnic = { round: deal(key) };
  } else if (r.rule === 'late' && b.fed === 2 && key === 'invite') {
    r.rule = 'open';
    audio.sfx('sail');
  } else if (b.stuck) {
    if (key === 'switch') {
      g.hint = lock ? 'one' : 'both';
      g.helped = true;
    } else if (key === (lock ? 'unlock' : 'reject')) {
      g.before = r;
      g.round = deal();
      delete g.hint;
      audio.sfx('sail');
    }
  } else if (g.before && !g.done && b.fed === 4) {
    if (rescue(a.p, g, key, saveGardenPrize)) {
      a.g.refreshHudCounts();
      audio.sfx('chest');
    } else audio.sfx('boop');
  }
  drawPicnic(a, id);
}
