import { t } from '../i18n.js';
import { activeProfile, persistNow } from '../state.js';
import { closeScreen } from '../screens/core.js';
import { money } from '../screens/business-labels.js';
import { loadActivity } from '../scenes/load.js';
import { audio } from '../audio.js';
import { readGrove, crops, builds, routes, bill, transact } from './grove.js';
import { plants, seedCount, plantShape, flowers, spareStars, star, mint } from './garden.js';
import { block } from '../town/voxel.js';
import { plantName } from './seedprize.js';
import { bike } from './bike.js';
import { kiteShop } from './kites.js';
import { chapters, unlocked } from './kite-cases.js';
import { canBuyHome, canCompare } from './credit.js';
import { mortgage } from './mortgage.js';
import { trailer } from './trailer.js';
import { home } from './terrain.js';
import { plotScene } from './plot-scene.js';
import { tradeTotals } from '../town/freight.js';
import { say as s, button as btn, choices, sheet, tip } from './paper.js';

const label = id => id === 'home' ? s('Thuis', 'Home') : t('world.' + id);
const price = n => n ? '🍌 ' + n : s('Gratis', 'Free');
const shortfall = n => s(`Nog 🍌${n} nodig`, 'Need 🍌{0} more', n);

function pay(g, id, action, index, solution) {
  const p = g.profile;
  const { groveLand, bananas } = p;
  const quest = p.flags?.firstQuest;
  const plot = p.flags?.questPlot;
  if (activeProfile() !== p || !transact(p, id, action, index, solution)) return false;
  if (action === 'water' && quest === 'garden' && plot === id) {
    delete p.flags.firstQuest;
    delete p.flags.questPlot;
  }
  if (!persistNow()) {
    Object.assign(p, { groveLand, bananas });
    if (quest) p.flags.firstQuest = quest;
    if (plot) p.flags.questPlot = plot;
    tip(s('Niet bewaard. Open je tuin opnieuw.', 'Save failed. Reopen your garden.'));
    return null;
  }
  g.refreshHudCounts();
  audio.sfx('sparkle');
  return true;
}

function returnTo(g, id, back) {
  const r = routes.find(row => row.id === id);
  const target = r ? { x: r.x, z: r.z + r.dir } : { x: home.x - 1, z: home.z };
  g.lastHubEntry = { ...target, type: 'landing' };
  g.hub.buildHub();
  back();
}

function seeds(cash) {
  return crops.map((c, i) => btn('plant-' + i,
    `<b>${c.icon} ${s(...c.name)}</b><small>${c.count} × 🍌${c.price}</small><strong>${price(c.cost)}</strong>`,
    cash < c.cost ? 'at-dim' : '')).join('');
}

function tending(plot, book) {
  const c = crops[plot.crop - 1];
  if (!c) return `<p>${s('Kies zaad. Wat levert de oogst op?', 'Choose seeds. What will your crop earn?')}</p>
    <div class="at-seeds">${seeds(book.cash)}</div>`;
  if (!plot.watered) return `<p>${c.icon} ${s(...c.name)} · ${s('Twee druppels per plant. Hoeveel voor', 'Two drops per plant. How many for')} ${c.count}?</p>
    <div class="at-sprouts">${('🌱 ').repeat(c.count)}</div>
    ${choices(c.count * 2, plot.harvests)}
    ${book.water ? btn('water-1', '💧 ' + s('Gebruik 1 gieter', 'Use 1 watering can') + ' (' + book.water + ')') : ''}`;
  const all = bill(plot, 0), half = bill(plot, 1);
  const proceeds = offer => `${c.count - offer.gift} × 🍌${c.price} = 🍌${offer.income}`;
  return `<div class="at-sprouts">${(c.icon + ' ').repeat(c.count)}</div>
    <p>${c.count} × 🍌${c.price} · ${s('Zaad kostte', 'Seeds cost')} 🍌${c.cost}</p>
    <div class="at-list">${btn('trade-0', `${s('Alles verkopen', 'Sell all')}<small>${proceeds(all)}</small>`, 'at-gold')}
    ${btn('trade-1', `${s('Helft voor het dorp', 'Give half to the village')}<small>${proceeds(half)}<br>🎁 ${half.gift} ${c.icon}</small>`, 'at-mint')}</div>`;
}

function savings({ goal }, cash, construction) {
  const h = builds[goal];
  if (!h) return '';
  const missing = h.price - cash;
  const status = missing > 0 ? shortfall(missing) : '✓ 🔨 ' + s('Bouwen', 'Build');
  return `<label>🎯 <b>${h.icon} ${s(...h.name)} · 🍌${Math.min(cash, h.price)} / ${h.price}</b>
    <progress style="width:100%;accent-color:#087356" value="${Math.min(cash, h.price)}" max="${h.price}"></progress>
    ${status}</label>${construction ? btn('goal-' + goal, '🎯 ' + s('Wis', 'Remove')) : ''}`;
}

// One of the things to do on the plot: a large picture and its name.
const card = (key, icon, title, cls = 'at-mint') => btn(key, `<i aria-hidden="true">${icon.trim()}</i><span>${title}</span>`, cls);

function shopStreet(profile) {
  const tills = ['bakery', 'pizzeria'].map(id =>
    `<small>${t('business.zone.' + id)} · ${t('business.balance')} ${money(profile.business?.[id]?.shopCoins)}</small>`);
  return card('stall-shops', '🏪', s('Winkels', 'Shops') + tills.join(''));
}

function buildings(plot, cash) {
  return builds.map((h, i) => {
    const owned = plot.owned & (1 << i);
    const missing = owned ? 0 : Math.max(0, h.price - cash);
    const name = `<b>${h.icon} ${s(...h.name)}</b>`;
    if (missing) return plot.goal === i ? '' : btn('goal-' + i,
      `${name} ${price(h.price)} <small>${shortfall(missing)}</small> 🎯 ${t('garden.goal')}`);
    const verb = plot.house === i ? s('Opbergen', 'Store') : owned ? s('Plaats', 'Place') : `🔨 🍌${cash} − ${h.price} = 🍌${cash - h.price}`;
    return btn('build-' + i, `${name} <strong>${verb}</strong>`, plot.goal === i ? 'at-gold' : '');
  }).join('');
}

function checkout(g, id, share, back) {
  const p = g.profile, plot = p.groveLand.plots[id];
  const c = crops[plot.crop - 1], { gift, profit, income } = bill(plot, share);
  const sold = c.count - gift;
  sheet(s('Naar de markt', 'Market day'), `<div class="at-card">
    <div class="at-sprouts">${(c.icon + ' ').repeat(sold)}</div>
    <p>${s('Je verkoopt', 'You sell')} ${sold} × 🍌${c.price}.</p>
    ${gift ? `<p>🏘️ ${gift} ${s('voor het dorp. Elke twee geven een bloem langs de weg.', 'for the village. Each pair grows a roadside flower.')}</p>` : ''}
    <p>${s('De zaden kostten', 'The seeds cost')} 🍌${c.cost}.</p>
    <h3>${s('Wat is je winst?', 'What is your profit?')}</h3>
    ${choices(profit, plot.harvests + share)}</div>`, key => {
    if (p !== g.profile || p !== activeProfile()) return closeScreen();
    if (Number(key.split('-')[1]) !== profit) {
      return tip(s('Eerst de verkoop. Haal de kosten eraf.', 'Start with sales. Take away the costs.') + ' ' + income + ' − ' + c.cost);
    }
    if (!pay(g, id, 'sell', share, profit)) return;
    back(s('Ontvangen', 'Received') + ' 🍌' + income + ' · ' + s('Winst', 'Profit') + ' 🍌' + profit
      + (gift ? ' · ' + gift + ' 🎁' : ''));
  }, () => back(), '', 'market');
}

export async function openTown(root, g, p, back, ref, toCoast) {
  const mod = await loadActivity(import('../town/town.js'), () =>
    root.isConnected && g.profile === p && activeProfile() === p);
  mod?.build(g, back, ref, toCoast);
}

const plantIcons = flowers.map(plant => {
  let art = block(10, 10, 0, 40, 40, 3, '#845235');
  plantShape(plant, (x, z, y, w, d, h, c) => { art += block(30 + x * 4, 30 + z * 4, 3 + y * 4, w * 4, d * 4, h * 4, c); });
  return `<svg viewBox="0 -23 50 76" aria-hidden="true">${art}</svg>`;
});

export function flowerGarden(g, back, view = () => returnTo(g, 'home', closeScreen), initial = 1) {
  const p = g.profile;
  let selected = initial;
  function show(focus, message = '', scroll = null) {
    const book = readGrove(p.groveLand), plot = book.plots.home, size = plot.gardenSize;
    const spare = spareStars(book);
    if (selected === star && !spare) selected = null;
    const cells = Array.from({ length: size * size }, (_, i) => {
      const cell = Math.floor(i / size) * 5 + i % size, n = plot.flowers[cell];
      const name = n ? plantName(n - 1) : t('garden.empty');
      return `<button id="flower-${cell}" aria-label="${name} · ${Math.floor(i / size) + 1}, ${i % size + 1}" title="${name}">${n ? plantIcons[n - 1] : '·'}</button>`;
    }).join('');
    const seeds = plants.map((plant, i) => {
      const known = book.seedTypes & (1 << i), name = plantName(i);
      return `<button id="seed-${i + 1}" ${known ? `aria-pressed="${selected === i + 1}"` : 'disabled'} class="${selected === i + 1 ? 'at-gold' : ''}"><b>${known ? plant.icon : '🔒'}</b><small>${name}</small></button>`;
    }).join('');
    const root = sheet('🌷 ' + t('garden.design'), `<div class="at-card at-flower-card">
      <p>${t('garden.instructions')}</p>
      <p>🌱 ${t('garden.collection')} · ${seedCount(book.seedTypes)} / ${plants.length}</p>
      <div class="at-flower-seeds">${seeds}</div>
      ${book.peppermint ? `<button id="seed-${mint}" aria-pressed="${selected === mint}" class="${selected === mint ? 'at-gold' : ''}">🌿 ${plantName(mint - 1)}</button>` : ''}
      ${book.starSeeds ? `<button id="seed-${star}" aria-pressed="${selected === star}" class="${selected === star ? 'at-gold' : ''}" ${spare ? '' : 'disabled'}>🌟 ${plantName(star - 1)} × ${spare}</button>
        <small>${t('garden.star_move')}</small>` : ''}
      <button id="seed-0" aria-pressed="${selected === 0}" class="${selected === 0 ? 'at-gold' : ''}">↶ ${t('garden.clear')}</button>
      <div class="at-flower-grid" style="--garden-size:${size}">${cells}</div>
      ${message ? `<p role="status">${message}</p>` : ''}
      <p>${t('garden.unlock')}</p></div>
      ${view ? btn('garden-view', '🏝️ ' + s('Bekijk mijn plek', 'See my plot'), 'at-mint at-wide') : ''}`, key => {
      if (p !== g.profile || p !== activeProfile()) return closeScreen();
      if (key === 'garden-view') return view();
      const [action, value] = key.split('-'), index = Number(value);
      if (action === 'seed') { selected = index; return show('flower-0'); }
      if (action === 'flower' && selected != null && pay(g, 'home', 'flower', index, selected)) show(key, selected ? `🌱 ${plantName(selected - 1)}` : t('garden.empty'), root.scrollTop);
    }, back, 'flower-garden', 'yard');
    if (scroll != null) root.scrollTop = scroll;
    if (focus) root.querySelector('#' + focus)?.focus({ preventScroll: scroll != null });
  }
  show();
}

export function estate(g, first, back, toCoast) {
  const p = g.profile;
  let id = first, construction = false;
  const exit = () => toCoast ? toCoast() : returnTo(g, id, back);
  function show(message = '') {
    const b = readGrove(p.groveLand), plot = b.plots[id];
    const freight = tradeTotals(p);
    const tabs = ['home', ...routes.filter(r => b.plots[r.id].flags).map(r => r.id)];
    const menu = tabs.length > 1 && tabs.map(key => btn('lot-' + key, label(key), key === id ? 'at-mint' : '')).join('');
    const root = sheet(s('Mijn tuin', 'My garden') + ` <span class="at-cash">🍌 ${p.bananas}</span>`, `${menu ? `<div class="at-list at-tabs">${menu}</div>` : ''}
      <div class="at-card at-own">${plotScene(plot, id === 'home')}
        ${id === 'home' ? btn('flower-garden', '🌷 ' + t('garden.design') + ` › <small>🌱 ${seedCount(b.seedTypes)} / ${plants.length}</small>`, 'at-mint at-wide') : ''}
        <div class="at-list">${btn('garden', '🌱 ' + s('Kweken', 'Grow'), construction ? '' : 'at-gold')}
          ${btn('design', '🔨 ' + s('Bouwen', 'Build'), construction ? 'at-gold' : '')}</div>
        ${message ? `<p role="status" class="at-receipt">${message}</p>` : ''}
        ${savings(plot, p.bananas, construction)}
        ${construction ? `${btn('town-ferry', '⛴️ ' + s('Naar Bouwbaai', 'Ferry to Build Bay'), 'at-mint at-wide')}<p>${s('Een keer kopen. Wissel zo vaak je wilt.', 'Buy once. Swap as often as you like.')}</p>
          <div class="at-seeds">${buildings(plot, p.bananas)}</div>` : tending(plot, { ...b, cash: p.bananas })}
      </div>
      <div class="at-list at-cards">
        ${plot.watered && !p.flags.firstQuest ? card('garden-story', '🎬', t('quest.reward'), 'at-gold') : ''}
        ${card('view', '🏝️', s('Bekijk mijn plek', 'See my plot'), 'at-gold')}
        ${id === 'home' ? card('coast-garden', '🏮', s('Mijn tuin in Lichtbaai', 'My garden on the coast'), 'at-gold') : ''}
        ${plot.owned & 4 ? shopStreet(p) : ''}
        ${chapters.map(([, prefix, icon, key], i) => unlocked(p, i) ? card(key, icon, t(prefix + 'title')) : '').join('')}
        ${card('bike', '🚲', t('bike.title'))}
        ${canCompare(p) ? card('trailer', '🥖', t('loan.title')) : ''}
        ${canBuyHome(p) ? card('mortgage', '🏡', t('home.title')) : ''}
      </div>
      <details class="at-card"><summary>${s('Mijn kasboek', 'Garden accounts')}</summary>
        <p>${s('Verkocht', 'Sales')} 🍌${b.sales} · ${s('Zaad', 'Seeds')} 🍌${b.costs}</p>
        <p>${s('Saldo uit de tuin', 'Garden balance')} 🍌${b.sales - b.costs} · ${s('Gedeeld', 'Shared')} 🎁${b.shared}</p>
        ${freight ? `<p class="at-market-account">${s('Havenmarkt', 'Harbour market')} · ${s('Jij', 'You')} 🍌${freight.income} · ${s('Buren', 'Neighbours')} 🍌${freight.shared}</p>` : ''}
        <p>${s('Je bloemen groeien op het pad tussen de dorpen. Elke kamer geeft een gieter.', 'Your flowers grow on the path between villages. Each chamber gives a watering can.')}</p>
      </details>`, key => {
      if (p !== g.profile || p !== activeProfile()) return closeScreen();
      const [action, value] = key.split('-'), i = Number(value);
      if (key === 'garden-story') {
        closeScreen();
        return g.playCutscene('homecoming', () => { g.gardenAfterHub = p; g.startHub(); });
      }
      if (key === 'stall-shops') return g.switchTo('villages', { shops: true });
      if (key === 'bike') return bike(g, () => show());
      const chapter = chapters.findIndex(row => row[3] === key);
      if (chapter >= 0) return kiteShop(g, () => show(), chapter);
      if (key === 'trailer') return trailer(g, () => show());
      if (key === 'mortgage') return mortgage(g, () => show());
      if (key === 'town-ferry') return openTown(root, g, p, () => show());
      if (key === 'flower-garden') return flowerGarden(g, () => show(), toCoast ? () => toCoast('garden') : () => returnTo(g, 'home', closeScreen));
      if (key === 'coast-garden') {
        if (toCoast) return toCoast('garden');
        return g.atlas.openCoast(g, root, () => show(), false, 'garden');
      }
      if (key === 'view') return returnTo(g, id, closeScreen);
      if (action === 'lot') { id = value; return show(); }
      if (key === 'garden' || key === 'design') { construction = key === 'design'; return show(); }
      if (action === 'trade') return checkout(g, id, i, show);
      const wasQuest = p.flags?.firstQuest === 'garden' && p.flags.questPlot === id, oldSeeds = readGrove(p.groveLand).seedTypes;
      if (action === 'answer') {
        const result = pay(g, id, 'water', 0, i);
        if (result === null) return;
        if (!result) return tip('💧 ' + crops[plot.crop - 1].count + ' × 2');
      } else {
        const result = pay(g, id, action, i);
        if (result === null) return;
        if (!result) return tip(s('Nog te weinig bananen. Tulpen zijn gratis!', 'You need more bananas. Tulips are free!'));
      }
      const newSeed = plants.findIndex((_, i) => (p.groveLand.seedTypes & (1 << i)) && !(oldSeeds & (1 << i)));
      show([wasQuest && !p.flags.firstQuest && '✨ ' + t('quest.complete'), newSeed >= 0 && '🌱 ' + t('garden.new_seed', { plant: plantName(newSeed) })].filter(Boolean).join(' · '));
    }, exit, '', 'yard');
  }
  show();
}
