import { character } from '../i18n.js';
import { earnings, friend, goods, hint, partners, project, task, village } from './order-lines.js';
import { invitation } from './outings.js';
import { activeProfile, persistNow } from '../state.js';
import { say as s, button as btn, sheet, tip } from '../atlas/paper.js';
import { closeScreen } from '../screens/core.js';
import { hideBubble } from '../hud.js';
import { audio } from '../audio.js';
import { t } from '../i18n.js';
import { villages } from '../villages/atlas.js';
import { openTown } from '../atlas/estate.js';
import { reducedMotion } from '../a11y.js';
import { name, label, effect } from './names.js';
import { chooseDistrict, contract, earned, settle, working, pier } from './life.js';

const done = (p, d, who) => !!(earned(p, d.index) & (1 << who));
function status(g, who) {
  const { place, profile: p } = g, d = place.district;
  if (done(p, d, who)) return s('Bekijk mijn ', 'Visit my ') + project(who) + ' · ' + village(who);
  if (!contract(d, who).ready) return hint(d, who);
  return s('Samen verkopen', 'Sell together') + ' ' + goods[who];
}

function move(g, cell) {
  closeScreen();
  g.player.stop();
  g.player.setPlace(g.place, cell.x, cell.z);
  g.avatar.respawnPet();
  g.world.resetCamera();
}

export function walk(g) {
  if (g.mode !== 'hub' || !g.place.district || g.profile !== activeProfile()) return;
  move(g, pier);
  audio.sfx('swoosh');
}

function serve(g, d, who, answer, button) {
  const p = g.profile, order = contract(d, who);
  if (order.profit !== answer) {
    audio.sfx('boop');
    return tip(s('Samen', 'Together') + ` · ${order.count} × ${order.unit} = ${order.total}. ` +
      s('Voor jou', 'For you') + ` · ${order.total} − ${order.cost} = ?`);
  }
  let prize;
  const commit = reward => { prize = reward; return persistNow(); };
  if (!settle(p, d.source, who, answer, commit)) {
    button.parentElement.replaceChildren(button);
    button.parentElement.classList.remove('at-answers');
    button.textContent = t('result.retry');
    button.focus();
    return tip(t('garden.reward_error'));
  }
  g.place.deliver();
  g.refreshHudCounts();
  audio.sfx('chest');
  return orders(g, { who, paid: prize });
}

function receipt(p, d, who, paid) {
  return `${earnings(p, d, who, paid)}
    ${btn('go-village', goods[who] + ' ' + village(who) + ' · ' + project(who), 'at-gold')}`;
}

function activities(g, d, who, paid) {
  if (done(g.profile, d, who)) return receipt(g.profile, d, who, paid);
  if (!contract(d, who).ready) return `<p>${hint(d, who)}</p>${btn('improve', s('Verder bouwen', 'Keep building'), 'at-gold')}`;
  return task(d, who, (g.profile.curriculum?.groep || 1) <= 3);
}

function intro(g, i) {
  if (i == null) return s('Kies een buur en verdien samen bananen!', 'Choose a neighbour and earn bananas together!');
  const { tiles, info } = g.place.district;
  const { id } = tiles[i];
  if (id === 'wood' && !info.connected.has(i)) return '🌳 ' + effect(id, info) + ' · ' +
    s('Zet me naast een weg naar de blauwe vlag.', 'Put me by a road to the blue flag.');
  if (!info.connected.has(i)) return s('Mijn bezoekers komen via de weg vanaf de brug.', 'Visitors follow the road from the bridge.');
  if (!working(tiles, info, i) && info.used > info.power) return '⚡ ' + info.used + ' / ' + info.power + ' · ' +
    s('Zet Energie langs de weg.', 'Add Power by the road.');
  if (id === 'garden') return s('Een extra aardbei per oogst aan de kust. Er passen er 4 in de kar.',
    'One extra berry per harvest on the coast. The cart holds 4.');
  if (id === 'fountain') return s('Een extra emmer per keer aan de kust. De boot kan er 4 mee.',
    'One extra bucket at the coast. The boat carries up to 4.');
  if (id === 'shop') return s('IJsjes verkocht', 'Ice creams sold') + ' · ' + (info.sales.get(i) || 0) + '/2';
  const names = g.place.residents.flatMap((v, j) => v.away && v.stop?.i === i ? [character(partners[j])] : []);
  return effect(id, info) + (names.length ? ' ' + s('Op bezoek', 'Visiting') + ' · ' + names.join(', ') : '');
}

function bus(d) {
  if (!d.info.route || !d.source.districts[d.index + 1]) return '';
  return btn('next-bus', '🚌 ' + s('Naar ', 'To ') + name(d.index + 1), 'at-mint');
}

function overview(g, i) {
  const guest = invitation(g.place.district, i, g.place.routine);
  const play = guest ? btn('invite', guest.action + friend(guest.who), 'at-gold') : '';
  return `<p>${intro(g, i)}</p>${play}<div class="at-seeds">${partners.map((_, j) =>
    btn('order-' + j, `<b>${friend(j)}</b><small>${status(g, j)}</small>`, contract(g.place.district, j).ready ? 'at-mint' : ''),
  ).join('')}</div><div class="at-list">${btn('improve', s('Bouwen', 'Build'))}${bus(g.place.district)}</div>`;
}

export function orders(g, { who, i, paid } = {}) {
  const p = g.profile, place = g.place, d = place.district;
  if (!d || g.mode !== 'hub') return;
  // Another tab can replace the save while this street is still visible.
  // Never run an order against a different explorer or an old plan.
  const current = () => p === activeProfile() && p.town === d.source;
  const changed = () => sheet(i == null ? name(d.index) : label(d.tiles[i].id),
    `<p class="at-card" role="alert">${s('Het spel is ergens anders veranderd.', 'The game changed elsewhere.')}</p>
     ${btn('town-reload', t('ui.reload_game'), 'at-mint')}`,
    key => { if (key === 'town-reload') location.reload(); }, closeScreen);
  if (!current()) return changed();
  g.player.stop();
  hideBubble();
  const back = () => orders(g, { i });
  const title = who != null ? friend(who) + ' · ' + goods[who] :
    i == null ? name(d.index) : label(d.tiles[i].id);
  const body = who == null ? overview(g, i) : activities(g, d, who, paid);
  const root = sheet(title, `<div class="at-card">${body}</div>
    ${btn('to-market', '🍓 ' + s('Handelen met de buren', 'Trade with neighbours'), 'at-mint')}
    ${btn('walk-back', s('Verder lopen', 'Keep walking'), 'at-link')}`, (key, button) => {
    if (g.mode !== 'hub' || g.place !== place || g.profile !== p) return closeScreen();
    if (!current()) return changed();
    if (key === 'next-bus' && d.info.route) {
      if (!chooseDistrict(p, d.source, d.index + 1, persistNow)) {
        return tip(s('De bus wacht. Open de wijk opnieuw.', 'Reopen your district to try again.'));
      }
      g.lastHubEntry = { ...pier, type: 'landing' };
      g.hub.buildHub();
      return walk(g);
    }
    if (key === 'invite') {
      const guest = invitation(d, i, place.routine);
      if (!guest) return back();
      place.residents[guest.who].invite(guest.stop);
      closeScreen();
      return audio.sfx('swoosh');
    }
    if (key === 'order-plant' && paid?.seed != null) return g.atlas.openGarden(g, paid.seed + 1);
    if (key === 'to-market') return g.atlas.openCoast(g, root, back, true);
    if (key === 'improve') return openTown(root, g, p, closeScreen, who == null ? i : undefined);
    if (key === 'walk-back') return closeScreen();
    if (key === 'go-village' && who != null) return move(g, { x: villages[who].x + 1, z: villages[who].z + 1 });
    const n = Number(key.split('-')[1]);
    if (key.startsWith('order-')) return orders(g, { who: n, i });
    if (key.startsWith('answer-') && who != null) serve(g, d, who, n, button);
  }, who == null ? closeScreen : back, 'at-orders');
  if (paid && !reducedMotion()) root.querySelector('#order-prize')?.animate?.([
    { transform: 'scale(.94)' }, { transform: 'scale(1)' },
  ], { duration: 230 });
}

export function townPrompt(mark, d) {
  if (mark.kind === 'bus') return { icon: '🚌', label: s('Bushalte', 'Bus stop') };
  if (mark.kind === 'orders') return { icon: '✉️', label: s('Buren', 'Neighbours') };
  if (mark.kind === 'partner') return { icon: '💬', label: character(partners[mark.who]) };
  if (mark.kind === 'premises') return { icon: '🔎', label: label(d.tiles[mark.i].id) };
}

export function guestAt(place, x, z) {
  if (!place.district) return;
  const who = place.residents.findIndex(r => r.away && r.x === x && r.z === z);
  if (who >= 0) return { x, z, kind: 'partner', who };
}
