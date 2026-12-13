import { render, closeScreen } from '../screens/core.js';
import { say as s } from '../atlas/paper.js';
import { audio } from '../audio.js';
import { activeProfile, persistNow } from '../state.js';
import { readTown } from './plan.js';
import { label, name } from './names.js';
import { around, hexes, patterns, centre, chartFor, fits, turn, infill, shores, saveCoast, target, villageLots } from './hex.js';
import { ocean, tray, tally, title } from './hex-paper.js';
import './shore.css';
import { showMarket, tradeAction } from './market.js';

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
      get('.hx-stock').textContent = s('💧 +1 voor je tuin', '💧 +1 for your garden');
    }
  }
  const any = get('[data-slot=fit]');
  const help = any ? s('Gelijke randen passen. Tik op +.', 'Match edges. Tap + to build.') :
    s('Tik op een leeg vak voor hulp.', 'Tap an empty space for help.');
  get('.hx-hint').textContent = note || (state.moves.length === 16 ?
    s('Je kust is af! Tik op land om erheen te gaan.', 'Coast complete! Tap land to visit.') : title(a.id) + ' · ' + help);
  if (focus?.startsWith('hx-')) get('#' + focus)?.focus({ preventScroll: true });
}

function leave(a, visit) {
  const { g } = a;
  // A freshly painted district may have opened this coast directly from
  // the editor, before the editor had a chance to refresh the live island.
  const landChanged = a.changed || (a.p.town && a.p.town !== g.place.district?.source);
  if (landChanged || a.newRoute) {
    const { x, z } = g.player.x < 55 || !landChanged ? g.player :
      a.state.moves.length || a.state.lit ? { x: centre(7).x, z: centre(7).z + 1 } : { x: 54, z: 24 };
    g.lastHubEntry = { x, z, type: 'landing' };
    g.hub.buildHub();
  }
  if (visit == null || !g.place.district?.coast) return a.back();
  const { x, z } = centre(visit);
  closeScreen();
  g.player.stop();
  g.player.setPlace(g.place, x, z + 1);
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

function change(a, move) {
  const { p, state } = a;
  if (!saveCoast(p, a.previous, a.source, move, persistNow)) {
    return draw(a, s('Niet bewaard. Open de kaart opnieuw.', 'Save failed. Reopen the map.'));
  }
  a.source = p.coasts;
  a.previous = p.town;
  a.changed = true;
  a.state = chartFor(p, a.index);
  a.newest = move?.[0];
  const won = !state.lit && a.state.lit;
  a.gift = won;
  audio.sfx(won ? 'chest' : move ? 'pop' : 'boop');
  if (won) return draw(a, s('Het licht brandt! Tik op Wandel.', 'The beacon is lit! Tap Walk.'));
  draw(a);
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
  if (a.trading) return tradeAction(a, id, i => {
    if (i == null && a.direct) return leave(a);
    a.trading = a.direct = false;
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
  if (id === 'hx-trade') {
    a.trading = true;
    return showMarket(a);
  }
  if (id === 'hx-back') return leave(a);
  if (id === 'hx-walk') return leave(a, state.lit && state.swim ? state.river.at(-1) : 7);
  if (id === 'hx-undo') return change(a, null);
  if (id === 'hx-help') return hint(a);
  if (id.startsWith('hx-cell-')) {
    if (state.board[n]) {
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
      <div class="hx-tools"><button id="hx-undo" aria-label="${s('Stap terug', 'Undo')}">↶</button>
      <button id="hx-turn">↻ ${s('Draai', 'Turn')}</button>
      <button id="hx-walk">${s('Wandel', 'Walk')} ›</button></div>
    </section>`;
}

export function shore(g, back, trade = false) {
  const p = g.profile, town = readTown(p.town), index = town.current;
  g.player.stop();
  const root = g.builder = render(trade ? '' : editor(index), 'hx-screen');
  const homes = villageLots(town.districts[index]);
  const a = { root, p, g, back, index, homes, home: homes[0], state: chartFor(p, index), tiles: town.districts[index],
    source: p.coasts, previous: p.town, id: 0, rotation: 0 };
  a.direct = a.trading = trade;
  if (trade) showMarket(a);
  else draw(a);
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
