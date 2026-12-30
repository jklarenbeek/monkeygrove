import { render, closeScreen } from '../screens/core.js';
import { t } from '../i18n.js';
import { say as s, button } from '../atlas/paper.js';
import { audio } from '../audio.js';
import { activeProfile, persistNow } from '../state.js';
import { estate, openTown } from '../atlas/estate.js';
import { readGrove } from '../atlas/grove.js';
import { collection, focusSite, siteAt } from './tiles.js';
import { verge } from './sites.js';
import { readTown } from './plan.js';
import { label, name } from './names.js';
import { around, crossing, hexes, patterns, centre, chartFor, fits, joins, turn, infill, shores, saveCoast, sitesFor, target, villageLots } from './hex.js';
import { ocean, tray, tally, title } from './hex-paper.js';
import './shore.css';
import { showMarket, tradeAction } from './market.js';
import { gardenButton } from './prize.js';
import { drawFares } from './fares.js';
import { drawPicnic } from './picnic.js';
import { drawQuay } from './quay.js';

function draw(a, note = '') {
  const { root, state } = a;
  const get = selector => root.querySelector(selector);
  const focus = document.activeElement?.id;
  get('.hx-sea').innerHTML = ocean(a);
  get('.hx-tray').innerHTML = tray(a);
  get('.hx-stock').innerHTML = tally(state);
  get('#hx-undo').disabled = !state.moves.length;
  get('#hx-turn').disabled = a.id === 3;
  get('#hx-walk').disabled = !state.moves.length && !state.lit;
  get('#hx-goal').textContent = s('Steek het licht aan voor de eendjes', 'Light the way for the ducklings');
  if (state.lit) {
    const swimming = state.swim;
    get('#hx-goal').textContent = swimming ? s('Zwemfeest!', 'Swim party!') : s('Zwemles voor de eendjes', 'Swimming lessons');
    get('.hx-stock').textContent = swimming ? s('Tik op het eendje in de rivier!', 'Tap the duckling in the river!') :
      s('Verleng de rivier vanaf je huis', 'Extend the river from home') + ' · ' + state.river.length + '/3';
    if (state.pond && !swimming) get('.hx-stock').textContent =
      s('Vul de kust voor een zwemvijver', 'Fill the coast for a duck pond') + ' · ' + (3 + state.moves.length) + '/19';
    if (a.gift) {
      get('#hx-goal').textContent = s('De eendjes zijn thuis!', 'The ducklings are home!');
      get('.hx-stock').textContent = s('Het licht brandt! Tik op Wandel.', 'The beacon is lit! Tap Walk.');
    }
  }
  const any = get('[data-slot=fit]');
  // Every + is allowed, also one where a river starts in the grass. Say so when a turn would connect it.
  const meets = n => hexes.some((_, i) => joins(state.board, i, a.id, n));
  const loose = !meets(a.rotation) && [0, 1, 2, 3, 4, 5].some(meets);
  const help = loose ? s('Zit nog nergens aan vast. Draai verder.', 'Not joined up yet. Turn it again.') : any ? s('Gelijke randen passen. Tik op +.', 'Match edges. Tap + to build.') :
    s('Tik op een leeg vak voor hulp.', 'Tap an empty space for help.');
  get('.hx-hint').textContent = note || (state.moves.length === 16 ?
    s('Je kust is af! Tik op land om erheen te gaan.', 'Coast complete! Tap land to visit.') : title(a.id) + ' · ' + help);
  if (focus?.startsWith('hx-')) get('#' + focus)?.focus({ preventScroll: true });
}

function leave(a, visit, seed) {
  const { g } = a;
  // A freshly painted district may have opened this coast directly from
  // the editor, before the editor had a chance to refresh the live island.
  const d = g.place.district;
  const landChanged = a.changed || a.p.town !== d?.source || a.p.coasts !== d?.coasts;
  // A fresh harvest or a new cart only changes the scenery. Keep the
  // explorer on the same footstep when they return from those screens.
  if (landChanged || a.newRoute || d && (d.freight !== a.p.freight || d.garden !== a.p.groveLand)) {
    const { x, z } = g.player.x < crossing.x || !landChanged ? g.player :
      a.state.moves.length || a.state.lit ? { x: centre(7).x, z: centre(7).z + 1 } : { x: crossing.x - 1, z: crossing.z };
    g.lastHubEntry = { x, z, type: 'landing' };
    g.hub.buildHub();
  }
  if (seed) return g.atlas.openGarden(g, seed);
  if (visit == null || !g.place.district?.coast) return a.back();
  const { x, z } = centre(visit);
  closeScreen();
  g.player.stop();
  const offset = a.state.links.some(([i]) => i === visit) ? verge(a.state.board[visit]) : { x: 0, z: 0 };
  g.player.setPlace(g.place, x + offset.x, z + offset.z + 1);
  g.avatar.respawnPet();
  g.world.resetCamera();
  audio.sfx('swoosh');
}

// Help never buys or places a piece. The child still decides where it goes.
function hint(a, goal) {
  const { board, stock } = a.state;
  const open = hexes.map((_, i) => i).filter(i => !board[i] && around[i].some(j => board[j]));
  if (!open.length) return draw(a);
  const required = k => a.state.lit ? k === 'w' : stock[k] < target[k];
  const end = a.state.river.at(-1);
  const reach = a.state.lit && a.state.river.length < 3 ?
    around[end].find((j, k) => board[end][k] === 'w' && open.includes(j)) : undefined;
  const i = goal ?? reach ?? open.find(j => shores(board, j).some(required)) ?? open[0];
  if (!open.includes(i)) return draw(a, s('Bouw eerst tegen het land aan.', 'Start next to land.'));
  if (infill(board, i)) return draw(a, s('Een lastig gat! Tik op de ster.', 'Tight gap! Tap the star.'));
  const order = [a.id, ...patterns.keys()];
  for (const id of order) {
    for (let n = 0; n < 6; n++) {
      const rotation = (a.rotation + n) % 6;
      if (!fits(board, i, turn(patterns[id], rotation))) continue;
      a.id = id;
      a.rotation = rotation;
      return draw(a, title(id) + s(' past nu. Tik op +.', ' fits now. Tap +.'));
    }
  }
}

function panel(a, ref, placing = false, note = '') {
  a.ref = ref;
  a.placing = placing;
  a.sites = placing ? sitesFor(a.state, a.tiles[ref]?.id === 'road') : null;
  a.book = false;
  a.root.scrollTop = 0;
  a.root.innerHTML = ref != null ? focusSite(a, note) : editor(a.index);
  if (ref == null) draw(a, note);
  a.root.focus({ preventScroll: true });
}

function pick(a, ref) {
  if (ref !== 'district' && ref !== 'garden' && !a.tiles[ref]) return panel(a);
  panel(a, ref, siteAt(a, ref) == null);
}

function change(a, move, site) {
  const { p, root } = a;
  let prize;
  const commit = reward => { prize = reward; return persistNow(); };
  if (!saveCoast(p, a.previous, a.source, move, commit, site)) {
    const error = s('Niet bewaard. Open de kaart opnieuw.', 'Save failed. Reopen the map.');
    if (site) panel(a, a.ref, a.placing, error);
    else draw(a, error);
    if (prize) {
      a.retry = { move, site };
      root.querySelector('.hx-hint').innerHTML = button('hx-retry', t('garden.reward_error') + ' ' + t('result.retry'));
      root.querySelector('#hx-retry').focus();
    }
    return;
  }
  a.source = p.coasts;
  a.previous = p.town;
  a.changed = true;
  a.state = chartFor(p, a.index, a.tiles);
  a.newest = site?.cell ?? move?.[0];
  a.gift = prize;
  audio.sfx(prize ? 'chest' : move ? 'pop' : 'boop');
  if (site) {
    if (site.ref == null) return panel(a, null, false, s('Van de kaart gehaald. Je land blijft.', 'Off the map. Your land stays.'));
    panel(a, site.ref, false, s('Gelukt! Wandel erheen.', 'Placed! Take a walk.'));
  } else draw(a);
  if (prize) {
    const hint = root.querySelector('.hx-hint');
    hint.innerHTML = (site ? s('De eendjes zijn thuis!', 'The ducklings are home!') : '') + gardenButton(prize);
    hint.querySelector('button')?.focus();
  }
}

function tileAction(a, id, n) {
  const { g, p, root, ref, back } = a;
  if (id === 'hx-designs') {
    a.book = true;
    root.innerHTML = collection(a);
    root.scrollTop = 0;
    return root.querySelector('#hx-back').focus({ preventScroll: true });
  }
  if (id === 'hx-back' || id === 'hx-cancel') {
    if (a.book && ref != null || id === 'hx-cancel' && siteAt(a, ref) != null) return pick(a, ref);
    return panel(a);
  }
  if (id.startsWith('hx-pick-')) return pick(a, Number.isInteger(n) ? n : id.slice(8));
  if (id === 'hx-edit' || id === 'hx-build') {
    // Reopen against the current profile, even after moving a building,
    // changing district or selling a harvest. No stack of editors.
    const resume = next => {
      if (p === g.profile && p === activeProfile() && g.mode === 'hub') shore(g, back, false, next);
    };
    if (id === 'hx-edit' && ref === 'garden') return estate(g, 'home', resume, resume);
    return openTown(root, g, p, resume, id === 'hx-build' ? null : ref, resume);
  }
  const cell = siteAt(a, ref);
  if (id === 'hx-visit' || !a.placing && n === cell) return leave(a, cell);
  if (id === 'hx-move') return panel(a, ref, true);
  if (id === 'hx-unlink') return change(a, undefined, { cell, ref: null });
  if (id.startsWith('hx-cell-') && a.sites?.has(n)) {
    return change(a, a.sites.get(n).move, { cell: n, ref });
  }
}

// Keep the receipt and cargo while the child plants. Redrawing the completed
// lesson must never submit the winning answer or reopen a new scenario.
function plantLesson(a) {
  const { g, p, fares, picnic, quay } = a;
  const seed = (fares || picnic || quay).prize?.seed;
  if (seed == null) return;
  g.atlas.openGarden(g, seed + 1, () => {
    if (g.mode !== 'hub' || g.profile !== p || p !== activeProfile()) return closeScreen();
    if (p.town !== a.previous || p.coasts !== a.source) return a.back();
    const root = g.builder = render('', 'hx-screen', 'market');
    // Keep old event handlers bound to their detached screen.
    const view = { ...a, root, plot: readGrove(p.groveLand).plots.home };
    bind(view);
    if (fares) drawFares(view);
    else if (picnic) drawPicnic(view, 'hx-plant');
    else drawQuay(view, 'hx-plant');
  });
}

function act(a, id) {
  if (!a.root.isConnected) return;
  const { p, g, state } = a;
  if (id === 'hx-reload') return window.location.reload();
  if (g.mode !== 'hub') return closeScreen();
  if (g.profile !== p || p !== activeProfile()) {
    a.root.innerHTML = `<section class="hx-quest">${s('Het spel is ergens anders veranderd.', 'The game changed elsewhere.')}
      <button id="hx-reload">${s('Spel opnieuw openen', 'Reopen game')}</button></section>`;
    return a.root.querySelector('#hx-reload').focus();
  }
  if (p.town !== a.previous || p.coasts !== a.source) return a.back();
  if (id === 'hx-plant' && (a.fares || a.picnic || a.quay)) return plantLesson(a);
  const prize = a.trading ? a.paid?.prize : a.gift;
  if (id === 'hx-plant' && prize?.seed != null) return leave(a, null, prize.seed + 1);
  const retry = a.retry;
  a.retry = null;
  if (id === 'hx-retry' && retry) return change(a, retry.move, retry.site);
  if (a.trading) return tradeAction(a, id, i => {
    if (i == null && a.direct) return leave(a);
    a.trading = a.direct = false;
    audio.overlay('coast');
    a.root.innerHTML = editor(a.index);
    if (i == null) {
      draw(a);
      return a.root.querySelector('#hx-trade').focus({ preventScroll: true });
    }
    // Point out the matching exit. Only the child's next tap lays land.
    const dest = i ? 5 : 10;
    a.id = i;
    a.rotation = 0;
    hint(a, dest);
    const cell = a.root.querySelector('#hx-cell-' + dest);
    cell.classList.add('hx-aim');
    cell.focus({ preventScroll: true });
    a.root.querySelector('.hx-hint').textContent = s('Tik op de ring en dan op Handel.', 'Tap the ring, then Trade.');
  });
  const n = Number(id.split('-')[2]);
  a.newest = null;
  a.gift = false;
  if (id === 'hx-designs' || a.book || a.ref != null) return tileAction(a, id, n);
  if (id === 'hx-trade') {
    a.trading = true;
    audio.overlay('market');
    return showMarket(a);
  }
  if (id === 'hx-back') return leave(a);
  if (id === 'hx-walk') return leave(a, state.lit && state.swim ? state.river.at(-1) : 7);
  if (id === 'hx-undo') return change(a, null);
  if (id === 'hx-help') return hint(a);
  if (id.startsWith('hx-cell-')) {
    if (state.board[n]) {
      const ref = state.links.find(([j]) => j === n)?.[1];
      if (ref != null) return pick(a, ref);
      if (state.lit || state.moves.length) return leave(a, n);
      return draw(a, s('Leg eerst een stuk land bij de +.', 'Place some land at + first.'));
    }
    const sides = turn(patterns[a.id], a.rotation);
    if (fits(state.board, n, sides)) {
      const move = [n, a.id, a.rotation];
      if (a.id === 2 && a.home != null) move.push(a.home);
      return change(a, move);
    }
    if (infill(state.board, n)) return change(a, [n, patterns.length, 0]);
    return hint(a, n);
  }
  if (id === 'hx-turn') a.rotation = (a.rotation + 1) % 6;
  audio.sfx('click');
  if (id.startsWith('hx-piece-')) {
    if (a.id !== n) a.rotation = 0;
    else if (n === 2 && a.homes.length > 1) a.home = a.homes[(a.homes.indexOf(a.home) + 1) % a.homes.length];
    a.id = n;
    if (n === 2 && a.homes.length > 1) return draw(a, label(a.tiles[a.home].id) +
      s(' · Tik nog eens op Dorp om te wisselen.', ' · Tap Village again to switch.'));
  }
  draw(a);
}

function editor(index) {
  return `<section class="hx-land">
    <header><button id="hx-back" aria-label="${s('Terug', 'Back')}">‹</button>
    <div><h2>${s('Lichtbaai', 'Lantern Coast')}</h2><small>${name(index)}</small></div>
    <button id="hx-trade">${s('Handel', 'Trade')}</button>
    <button id="hx-help" aria-label="${s('Help mij', 'Help me')}">?</button></header>
    <div class="hx-sea"></div></section>
    <section class="hx-shelf">
      <div class="hx-quest"><strong id="hx-goal"></strong><div class="hx-stock"></div></div>
      <div class="hx-hint" role="status"></div><div class="hx-tray"></div>
      <div class="hx-tools"><button id="hx-undo" aria-label="${s('Laatste stuk land weghalen', 'Undo last land tile')}">↶</button>
      <button id="hx-turn">↻ ${s('Draai', 'Turn')}</button>
      <button id="hx-designs">${s('Mijn tegels', 'My tiles')}</button>
      <button id="hx-walk">${s('Wandel', 'Walk')} ›</button></div>
    </section>`;
}

export function shore(g, back, trade = false, ref) {
  const p = g.profile, town = readTown(p.town), index = town.current;
  g.player.stop();
  const root = g.builder = render(trade ? '' : editor(index), 'hx-screen', trade ? 'market' : 'coast');
  const homes = villageLots(town.districts[index]);
  const a = { root, p, g, back, index, homes, home: homes[0], state: chartFor(p, index, town.districts[index]), tiles: town.districts[index],
    plot: readGrove(p.groveLand).plots.home, source: p.coasts, previous: p.town, id: 0, rotation: 0 };
  a.direct = a.trading = trade;
  if (trade) showMarket(a);
  else if (ref != null) pick(a, ref);
  else draw(a);
  bind(a);
}

function bind(a) {
  const { root } = a;
  let touched = false;
  root.onpointerdown = () => { touched = true; };
  root.onpointercancel = () => { touched = false; };
  root.onclick = e => {
    if (e.pointerType === 'touch' && e.detail && !touched) return;
    touched = false;
    const b = e.target.closest('button');
    if (b && !b.disabled && root.contains(b)) act(a, b.id);
  };
  root.onkeydown = e => {
    if (e.key === 'Escape') { e.preventDefault(); act(a, 'hx-back'); }
  };
}
