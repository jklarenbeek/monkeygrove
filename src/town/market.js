import { plantName, prizeText } from '../atlas/seedprize.js';
import { character, t } from '../i18n.js';
import { audio } from '../audio.js';
import { persistNow, todayString } from '../state.js';
import { say as s, button, choices } from '../atlas/paper.js';
import { villages } from '../villages/atlas.js';
import { partners } from './visitors.js';
import { face } from './portrait.js';
import { capacity, daily, market, exchange } from './freight.js';
import { port } from './port.js';
import { picnicAction, picnicTitle } from './picnic.js';
import { quayAction } from './quay.js';
import { fareAction } from './fares.js';
import './market.css';

const icons = ['🍓','💧'];
const stock = amounts => amounts.map((n,i) => n ? icons[i] + ' ' + n : '').filter(Boolean).join(' + ');
const portraits = [];
function neighbour(who) {
  portraits[who] ??= face(villages[who].friend);
  return `<span aria-hidden="true">${portraits[who]}</span>${character(partners[who])}`;
}

function source(line, i) {
  let label, sub, cls = '';
  if (line.path.length === 1) {
    label = i ? s('Bouw rivier', 'Build river') : s('Bouw weg', 'Build road');
    sub = i ? s('Voor bronwater', 'For spring water') : s('Voor aardbeien', 'For strawberries');
  } else if (line.ship) {
    label = i ? s('Vaar naar de markt', 'Sail to market') : s('Rijd naar de markt', 'Drive to market');
    sub = icons[i] + ' ' + line.ship;
    cls = 'fr-gold';
  } else if (line.pick) {
    label = i ? s('Pomp water', 'Pump water') : s('Pluk aardbeien', 'Pick berries');
    const extra = i ? s(' met fontein', ' with fountain') : s(' met tuin', ' with garden');
    sub = '+' + line.pick + ' ' + icons[i] + (line.lifted ? ' 🏗️' : line.bonus ? extra :
      i ? s(' voor de boot', ' for the boat') : s(' voor de kar', ' for the cart'));
  } else {
    label = s('Kist vol', 'Crate full') + ' ' + icons[i];
    sub = s('Kies een buur', 'Pick a friend');
    cls = 'fr-full';
  }
  return button('fr-load-' + i, label + '<small>' + sub + '</small>', cls);
}

function stalls({ offers, lines }) {
  return `<div class="fr-pair">${lines.map(source).join('')}</div>
    <div class="fr-neighbours">${offers.map((offer, i) => button('fr-friend-' + i,
    neighbour(i) + `<small>${offer.open ? stock(offer.need) : s('Morgen', 'Tomorrow')}</small>`,
    !offer.open ? 'fr-full' : offer.ready ? 'fr-green' : '')).join('')}</div>`;
}

function product(who, frozen) {
  return [s('bakjes aardbeien', 'berry baskets'),s('emmers water', 'buckets of water'),
    frozen ? s('waterijsjes', 'ice lollies') : s('glazen limonade', 'drinks')][who];
}

function story(a, hint) {
  const who = a.who, offer = a.market.offers[who];
  const { count, unit, total, share, net, frozen, need, sold } = offer;
  const item = product(who, frozen), grade = a.p.curriculum?.groep || 1;
  const line = s(`Ik verkoop ${count} ${item} voor ${unit} bananen per stuk.`,
    'I sell {0} {1} for {2} bananas each.', count, item, unit);
  const question = s('Ik houd 1 banaan. Hoeveel krijg jij?', 'I keep 1 banana. How many do you get?');
  const ratio = s(`5 ${item} kosten samen ${5*unit} bananen. Ik verkoop er ${count}.`,
    '5 {0} cost {1} bananas in total. I sell {2}.', item, 5*unit, count);
  const unitHint = grade >= 6 ? `${5*unit} ÷ 5 = ${unit} · ` : '';
  const help = grade < 4 ? `<div class="fr-count">${'🍌'.repeat(net)}<del>🍌</del></div>` :
    hint ? `<p role="status">${unitHint}${count} × ${unit} = ${total} 🍌 · ${total} − ${share} = ?</p>` : '';
  const intro = grade < 4 ? s(`Samen krijgen we ${total} bananen.`, 'We earn {0} bananas together.', total) : grade >= 6 ? ratio : line;
  return `<div class="fr-bill"><b>${neighbour(who)}</b><div>
    <small>${stock(need)} · ${s('Bestelling', 'Order')} ${sold + 1}/${daily}</small>
    <p>${intro} ${question}</p></div></div>${help}
    ${choices(net, who + sold + count)}${button('fr-back', s('Terug naar de markt', 'Back to market'))}`;
}

export function gardenButton(prize) {
  if (prize.seed == null) return prizeText(prize, false);
  return button('hx-plant', `🌱 ${plantName(prize.seed)}${prize.water ? ' · 💧 +1' : ''}
    <span>${t('result.plant')} ›</span>`, 'fr-green');
}

function receipt({ who, offer, prize }, book) {
  const note = [s('De wandelaars hebben hun fruit!', 'The hikers have their fruit!'),
    s('Mijn bloemen bloeien! Hier is een gieter voor je tuin.', 'My flowers are blooming! Have a watering can for your garden.'),
    offer.frozen ? s('IJsjes uit je eigen fabriek!', 'Ice lollies from your own factory!') :
      s('Limonade! Met een werkende ijssalon maken we ijsjes.', 'Lemonade! With a working ice shop we can make ice lollies.')][who];
  return `<div class="fr-bill" role="status"><b>${neighbour(who)}</b><div>
    <strong>${s('Voor jou', 'Your share')} · <span>${offer.total} − ${offer.share} = ${offer.net} 🍌</span></strong>
    <p>${note}</p></div></div><div class="fr-totals">${s('Alle handel', 'All trades')} · <span>${s('Jij', 'You')} 🍌 ${book.income}</span> · <span>${s('Buren', 'Neighbours')} 🍌 ${book.shared}</span></div>
    ${gardenButton(prize)}
    ${button('fr-back', s('Verder handelen', 'Keep trading'), 'fr-gold')}`;
}

function tip({ lines, offers }) {
  if (!offers.some(o => o.open)) return s('Alles verkocht! Morgen nieuwe bestellingen.', 'Sold out! More orders tomorrow.');
  if (offers.some(o => o.ready)) return s('Kies een buur om te verkopen!', 'Choose a friend to sell with!');
  if (lines.some(l => l.ship)) return s('De lading staat klaar. Breng die naar de markt!', 'Cargo ready. Take it to market!');
  if (lines.every(l => l.path.length < 2)) return s('Begin met een weg of rivier bij het dorp.', 'Start a road or river by the village.');
  return s('Een langere route brengt meer mee!', 'Longer routes carry more!');
}

export function showMarket(a, { note, sent, hint, paid, focus } = {}) {
  const root = a.root;
  a.market = market(a.p);
  if (!a.market) {
    root.innerHTML = `<section class="hx-quest">${s('Je kisten zijn niet leesbaar.', 'Cannot read your crates.')}
      ${button('hx-back', s('Terug', 'Back'))}</section>`;
    return;
  }
  a.paid = paid;
  a.retrySale = false;
  const { book, lines } = a.market, selecting = a.who != null;
  const panel = paid ? receipt(paid, book) : selecting ? story(a, hint) : stalls(a.market);
  root.innerHTML = `<section class="hx-land">
    <header><button id="hx-back" aria-label="${s('Terug', 'Back')}">‹</button>
    <h2>${s('Havenmarkt', 'Harbour market')}</h2><strong class="fr-wallet">🍌 ${a.p.bananas}</strong></header>
    <div class="fr-map">${port(a, lines, sent)}
      ${!selecting && !paid ? `<div class="fr-stories">${button('fr-picnic', '🧺 ' + picnicTitle(), 'fr-gold')}
      ${button('fr-quay', '🏗️ ' + t('quay.title'))}
      ${button('fr-fares', '⛵ ' + t('fare.title'))}</div>` : ''}</div>
    <div class="fr-store"><span>${s('Voorraad', 'In store')}</span>${icons.map((icon,i) =>
    `<b>${icon} ${book.stock[i]}/${capacity}</b>`).join('')}</div></section>
    <section class="fr-shelf">${!selecting && !paid ? `<div class="fr-note" role="status">${note || tip(a.market)}</div>` : ''}${panel}</section>`;
  root.querySelector('animateMotion')?.beginElement?.();
  const target = focus ? root.querySelector('#' + focus) : null;
  (target || root).focus({ preventScroll: true });
}

function choose(a, who) {
  const { offers, book } = a.market, o = offers[who];
  if (!o.open) return showMarket(a, { note: character(partners[who]) + s(' is klaar. Tot morgen!', ' is done. See you tomorrow!') });
  if (!o.ready) {
    const missing = o.need.map((n,i) => Math.max(0, n - book.stock[i]));
    return showMarket(a, { focus: 'fr-load-' + missing.findIndex(Boolean),
      note: character(partners[who]) + s(' mist nog ', ' still needs ') + stock(missing) + ' · ' +
        o.unit + s(' 🍌 per stuk', ' 🍌 each') });
  }
  a.who = who;
  showMarket(a);
}

// All taps run through the coast's profile and touch guards.
export function tradeAction(a, id, leave) {
  const m = a.market;
  if (a.fares || id === 'fr-fares') return fareAction(a, id, () => showMarket(a, { focus: 'fr-fares' }));
  if (a.quay || id === 'fr-quay') return quayAction(a, id, () => showMarket(a, { focus: 'fr-quay' }));
  if (a.picnic || id === 'fr-picnic') return picnicAction(a, id, () => showMarket(a, { focus: 'fr-picnic' }));
  if (id === 'hx-back' || id === 'fr-back') {
    if (!a.paid && a.who == null) return leave();
    const who = a.paid?.who ?? a.who;
    a.who = null;
    return showMarket(a, { focus: 'fr-friend-' + who });
  }
  if (!m || a.paid) return;
  if (m.day !== todayString()) {
    a.who = null;
    return showMarket(a, { note: s('Een nieuwe marktdag!', 'A new market day!') });
  }
  const retry = a.retrySale && id === 'fr-retry';
  const i = retry ? m.offers[a.who].net : Number(id.split('-').at(-1));
  const fail = () => {
    a.who = null;
    showMarket(a, { note: s('Niet bewaard. Open de markt opnieuw.', 'Save failed. Reopen the market.') });
  };
  if (a.who != null && (retry || id.startsWith('answer-'))) {
    const who = a.who, offer = m.offers[who];
    if (i !== offer.net) {
      audio.sfx('boop');
      return showMarket(a, { hint: true, focus: id });
    }
    let prize;
    const commit = reward => { prize = reward; return persistNow(); };
    if (!exchange(a.p, m, 'sell', who, i, commit)) {
      if (!prize) return fail();
      // Keep the original quote. A changed day or stock must be checked again.
      a.retrySale = true;
      a.root.querySelector('.fr-shelf').innerHTML = `<p role="alert">${t('garden.reward_error')}</p>
        ${button('fr-retry', t('result.retry'), 'fr-gold')}
        ${button('fr-back', s('Terug naar de markt', 'Back to market'))}`;
      return a.root.querySelector('#fr-retry').focus();
    }
    a.g.refreshHudCounts();
    audio.sfx('chest');
    a.who = null;
    return showMarket(a, { paid: { who, offer, prize }, focus: prize.seed == null ? 'fr-back' : 'hx-plant' });
  }
  if (id.startsWith('fr-friend-')) return choose(a, i);
  if (!id.startsWith('fr-load-')) return;
  const line = m.lines[i];
  if (line.path.length < 2) return leave(i);
  if (!line.pick && !line.ship) return showMarket(a, {
    note: icons[i] + s(' is vol. Verkoop eerst aan een buur.', ' is full. Sell to a neighbour first.') });
  const action = line.ship ? 'ship' : 'pick';
  if (!exchange(a.p, m, action, i, null, persistNow)) return fail();
  audio.sfx(line.ship ? 'sail' : 'timber');
  if (line.ship && !(m.book.yards[m.index].sent & (1 << i))) a.newRoute = true;
  showMarket(a, { sent: line.ship ? i : undefined, focus: id,
    note: line.ship ? s('Bezorgd! ', 'Delivered! ') + tip(market(a.p)) :
      i ? s('De boot is vol. Vaar naar de markt!', 'Boat loaded. Sail to market!') :
        s('De kar is vol. Rijd naar de markt!', 'Cart loaded. Drive to market!') });
}
