import { tip, say as s, button, sheet } from '../atlas/paper.js';
import { audio } from '../audio.js';
import { t } from '../i18n.js';
import { closeScreen } from '../screens/core.js';
import { persistNow } from '../state.js';
import { contract } from '../town/life.js';
import { earnings, friend, goods, hint, partners, project, task } from '../town/order-lines.js';
import { current } from './current.js';
import { numberOf, served, view } from './deals.js';
import { readSea, serve } from './save.js';

// The orders of Tuk, Pip and Olli on one island: a bus stop, a flower stall and an ice cart. Each of them
// comes once to every island.
export function orders(visit, who, paid) {
  const { game: g, n } = visit, p = g.profile, isle = readSea(p).isles[n];
  if (!current(g, p) || !Number.isInteger(numberOf(isle))) return;
  g.player.stop();
  const d = view(isle), source = p.sea, done = i => served(p, d.index, i), order = contract(d, who);
  const body = done(who) ? earnings(p, d, who, paid) + `<p>${goods[who]} ${project(who)}</p>`
    : !order.ready ? `<p>${hint(d, who)}</p>${button('improve', s('Verder bouwen', 'Keep building'), 'at-gold')}`
      : task(d, who, (p.curriculum?.groep || 1) <= 3);
  const others = partners.map((_, i) => (i === who ? '' : button('order-' + i, `<b>${friend(i)}</b> ${done(i) ? '✓' : goods[i]}`,
    !done(i) && contract(d, i).ready ? 'at-mint' : ''))).join('');
  sheet(friend(who) + ' · ' + goods[who], `<div class="at-card">${body}</div><div class="at-list">${others}</div>
    ${button('walk-back', s('Verder lopen', 'Keep walking'), 'at-link')}`, (key, b) => {
    if (!current(g, p)) return;
    if (p.sea !== source) return closeScreen();
    if (key === 'walk-back') return closeScreen();
    if (key === 'improve') return visit.change();
    if (key === 'order-plant') {
      // A film may be waiting at home. The garden opens when it is over.
      g.gardenAfterHub = { profile: p, seed: paid.seed + 1 };
      return visit.leave(() => {});
    }
    if (key.startsWith('order-')) return orders(visit, Number(key.slice(6)));
    if (key.startsWith('answer-')) answer(visit, who, order, Number(key.slice(7)), b);
  }, closeScreen, 'at-orders');
}

function answer(visit, who, { count, unit, cost, total, profit }, given, b) {
  const { game: g, n } = visit, p = g.profile;
  if (given !== profit) {
    audio.sfx('boop');
    return tip(s('Samen', 'Together') + ` · ${count} × ${unit} = ${total}. ` + s('Voor jou', 'For you') + ` · ${total} − ${cost} = ?`);
  }
  let prize;
  if (!serve(p, p.sea, n, who, given, gift => { prize = gift; return persistNow(); })) {
    b.parentElement.classList.remove('at-answers');
    b.parentElement.replaceChildren(b);
    b.textContent = t('result.retry');
    b.focus();
    return tip(t('garden.reward_error'));
  }
  g.refreshHudCounts();
  audio.sfx('chest');
  g.place?.thank?.(who);
  orders(visit, who, prize);
}
