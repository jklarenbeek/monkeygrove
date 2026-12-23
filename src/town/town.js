import { render } from '../screens/core.js';
import { say as s } from '../atlas/paper.js';
import { audio } from '../audio.js';
import { activeProfile, persistNow } from '../state.js';
import { limit, colours, kit, kits, encode, lot, readTown, price, openWishes, saveDistrict, survey, roadHint, neighbours } from './plan.js';
import { chooseDistrict } from './life.js';
import { paintBay } from './bay.js';
import {
  btn, icon, bay, face, name, catalogue, tip, footer, editing, districts, requests, leave, wishes, award,
} from './panels.js';
import './town.css';

function open(g, back) {
  const p = g.profile, town = readTown(p.town);
  const root = g.builder = render(`<section class="bt-place">
    <header>${icon('back', '‹', s('Terug', 'Back'))}
      ${btn('map', '')}<strong id="bt-wallet"></strong></header>
    <div class="bt-board"></div>
  </section>
  <section class="bt-desk">
    <button id="bt-wishes" type="button">${face(p.avatar.creature)}
      <span role="status"></span><b></b></button>
    <div class="bt-options"></div>
  </section>
  <section class="bt-page" hidden></section>`, 'bt-screen', 'town');
  return { p, root, g, back, town, previous: p.town, mode: 'play' };
}

function enter(a, index) {
  a.prize = null;
  a.dirty = false;
  a.index = index;
  a.tiles = a.town.districts[index];
  a.openWishes = openWishes(a.town, index);
  a.origins = new WeakMap();
  a.tiles.forEach((t, i) => { if (t) a.origins.set(t, i); });
  a.selected = a.raised = null;
  a.mode = 'play';
  a.moving = false;
  a.brush = 'road';
  a.tab = 0;
  a.history = [];
  a.note = '';
}

function update(a) {
  const { root, tiles, index, mode } = a;
  const get = selector => root.querySelector(selector);
  const before = document.activeElement?.id;
  const page = get('.bt-page');
  const changed = root.dataset.mode !== mode;
  root.dataset.mode = mode;
  page.hidden = mode === 'play';
  if (!page.hidden) {
    // Drop the hidden Done button before focusing the panel's return button.
    get('.bt-options').replaceChildren();
    page.innerHTML = { districts, requests, leave, award }[mode](a);
    root.scrollTop = 0;
    return get('#bt-close').focus({ preventScroll: true });
  }
  page.innerHTML = '';
  if (changed) root.scrollTop = 0;
  a.info = survey(tiles, index);
  a.hints = !a.info.route && a.brush === 'road' ? roadHint(tiles, index) : [];
  a.dirty = encode(tiles) !== encode(a.town.districts[index]);
  a.quote = price(a.town, tiles);
  const done = wishes(a).filter(([ok]) => ok).length;
  if (a.lastCount < 3 && done === 3 && a.dirty) a.note = s('Alle wensen klaar! Tik hier voor het feest.', 'All wishes met! Tap here to party.');
  a.lastCount = done;
  get('#bt-map').innerHTML = `<span>${bay()} · </span>${index + 1} ▾<small>🍌 ${Number(a.p.bananas)}</small>`;
  get('#bt-map').ariaLabel = bay() + ' · ' + (index + 1) + ' · ' + s('Mijn wijken', 'Districts');
  get('#bt-wallet').textContent = '🍌 ' + a.p.bananas;
  get('.bt-board').innerHTML = paintBay(tiles, index, a.info, a.selected, a.hints || [], a.raised, a.guest);
  get('#bt-wishes span').textContent = tip(a);
  get('#bt-wishes b').textContent = done === 3 ? '🎉 ›' : '★ ' + done + '/3 ›';
  get('#bt-wishes').classList.toggle('bt-ready', done === 3);
  get('.bt-options').innerHTML = (a.selected == null ? catalogue(a) : editing(a)) + footer(a);
  if (before?.startsWith('bt-')) get('#' + before)?.focus({ preventScroll: true });
  if (changed && !root.contains(document.activeElement)) root.focus({ preventScroll: true });
}

function edit(a, changes, at = null) {
  const next = Object.assign([...a.tiles], changes);
  if (encode(a.tiles) === encode(next)) return;
  if (a.history.length >= 100) a.history.shift();
  for (const i of Object.keys(changes)) {
    if (next[i] && a.tiles[i] && a.origins.has(a.tiles[i])) a.origins.set(next[i], a.origins.get(a.tiles[i]));
  }
  a.history.push(a.tiles);
  a.tiles = next;
  a.raised = at;
  if (!a.info.route && survey(next, a.index).route) {
    audio.sfx('streak');
    a.note = a.index === a.town.districts.length - 1 && a.index + 1 < limit ?
      s('De bus rijdt! Bewaar voor een nieuwe wijk.', 'Bus running! Save to open a new district.') :
      s('Allebei de vlaggen verbonden!', 'Both flags connected!');
  } else audio.variation('timber');
}

function touch(a, i) {
  if (a.moving) {
    if (a.tiles[i]) {
      a.note = s('Hier staat al iets. Kies een vrij vakje.', 'Already taken. Pick an empty plot.');
      return;
    }
    edit(a, { [i]: a.tiles[a.selected], [a.selected]: null }, i);
    a.selected = i;
    a.moving = false;
  } else if (a.tiles[i]) {
    a.selected = a.selected === i ? null : i;
  } else if (a.selected != null) {
    a.selected = null;
  } else {
    edit(a, { [i]: lot(a.brush) }, i);
  }
}

function checkout(a) {
  const { p, index, town, tiles, quote } = a;
  if (!a.dirty) {
    if (town.districts[index + 1]) return enter(a, index + 1);
    a.mode = 'districts';
    return;
  }
  let prize;
  const commit = reward => { prize = reward; return persistNow(); };
  if (!saveDistrict(p, a.previous, index, tiles, quote.total, commit, a.origins)) {
    a.note = s('Niet bewaard. Je bananen zijn veilig.', 'Could not save. You kept your bananas.');
    return;
  }
  a.previous = p.town;
  a.town = readTown(p.town);
  a.g.refreshHudCounts();
  const selected = a.selected;
  enter(a, index);
  a.selected = selected;
  if (prize) {
    a.prize = prize;
    a.mode = 'award';
  }
  const next = a.town.districts.length > town.districts.length;
  a.note = next ? s('Wandel naar je buren of neem de bus naar ', 'Walk to your neighbours or ride to ') + name(index + 1) + '!' :
    selected == null ? s('Bewaard! Tik op je bouwwerk voor Lichtbaai.', 'Saved! Tap your build for the coast.') :
      s('Bewaard! Zet je tegel in Lichtbaai.', 'Saved! Place your tile on the coast.');
  audio.sfx(next ? 'chest' : 'sparkle');
}

function surprise(a) {
  const changes = {};
  a.tiles.forEach((t, i) => {
    if (t && t.id !== 'road') changes[i] = { ...t, paint: (t.paint + 1 + Math.floor(Math.random() * 5)) % colours.length };
  });
  edit(a, changes);
  a.note = s('Nieuwe kleuren! ↶ draait ze terug.', 'Surprise colours! ↶ brings them back.');
}

function tools(a, id, n) {
  const i = a.selected, t = a.tiles[i];
  if (id === 'undo' && a.history.length) {
    a.tiles = a.history.pop();
    a.selected = null;
    a.moving = false;
  } else if (id === 'dice') surprise(a);
  else if (id === 'move') a.moving = !a.moving;
  else if (id === 'erase') {
    edit(a, { [i]: null });
    a.selected = null;
    a.moving = false;
  } else if (id.startsWith('tint-')) edit(a, { [i]: { ...t, paint: n } }, i);
  else if (id === 'cycle' || id.startsWith('style-')) {
    edit(a, { [i]: { ...t, style: id === 'cycle' ? (t.style + 1) % 3 : n } }, i);
  }
}

function party(a) {
  if (!wishes(a).every(([yes]) => yes)) return;
  a.mode = 'play';
  a.guest = face(a.p.avatar.creature);
  a.note = name(a.index) + s(' viert feest!', ' is celebrating!');
  audio.sfx('chest');
  audio.comboTone(8);
  const shapes = Array.from({ length: 42 }, (_, i) =>
    `<i style="left:${i * 43 % 99}%;--lag:${i * 39}ms;background:${colours[i % colours.length]}"></i>`);
  a.root.querySelector('.bt-place').insertAdjacentHTML('beforeend',
    `<div class="bt-party" aria-hidden="true">${shapes.join('')}</div>`);
}

// A sibling or a different browser tab may have replaced the active save.
// The old scene must never persist that explorer's draft to the new slot.
function changedPlayer(root) {
  root.dataset.mode = 'changed';
  const page = root.querySelector('.bt-page');
  page.hidden = false;
  page.innerHTML = `<p>${s('Het spel is ergens anders veranderd. Je hebt niets betaald.',
    'The game changed elsewhere. You were not charged.')}</p>
    ${btn('reload', s('Spel opnieuw openen', 'Reopen game'), 'class="bt-yellow"')}`;
  root.querySelector('#bt-reload').focus();
}

// Rebuild the covered hub once on exit. Drafts never change the real streets.
// Walking into an earlier saved district also chooses it for the next visit.
function leaveTown(a, walk, seed) {
  const { p, g, index } = a;
  if (walk && index !== a.town.current) {
    if (!chooseDistrict(p, a.previous, index, persistNow)) {
      a.note = s('Niet bewaard. Open de wijk opnieuw.', 'Could not save. Reopen this district.');
      return update(a);
    }
  }
  if (g.hub && p.town && g.place.district?.source !== p.town) {
    g.lastHubEntry = { x: g.player.x, z: g.player.z, type: 'landing' };
    g.hub.buildHub();
  }
  if (seed) return g.atlas.openGarden(g, seed);
  if (walk) return g.atlas.walk(g);
  return a.back();
}

function act(a, id) {
  const { g, root, p } = a;
  if (!root.isConnected) return;
  if (id === 'reload') return window.location.reload();
  if (g.profile !== p || activeProfile() !== p) return changedPlayer(root);
  const n = Number(id.split('-')[1]);
  a.note = '';
  a.raised = null;
  a.guest = null;
  root.querySelector('.bt-party')?.remove();
  if (id === 'plant' && a.mode === 'award' && a.prize?.seed != null && a.previous === p.town) return leaveTown(a, false, a.prize.seed + 1);
  if (id === 'back' && (a.selected != null || a.mode !== 'play')) id = 'close';
  if (id === 'discard' && a.destination === 'map') {
    enter(a, a.index);
    a.mode = 'districts';
    return update(a);
  }
  if (id === 'back' && !a.dirty || id === 'discard') return leaveTown(a, false);
  if ((id === 'link' || id === 'coast') && !a.dirty) {
    if (a.index !== a.town.current && !chooseDistrict(p, a.previous, a.index, persistNow)) {
      a.note = s('Niet bewaard. Open de wijk opnieuw.', 'Could not save. Reopen this district.');
      a.mode = 'play';
      return update(a);
    }
    const ref = id === 'coast' ? undefined : a.mode === 'districts' ? 'district' : a.selected;
    if (a.toCoast) return a.toCoast(ref);
    return g.atlas.openCoast(g, root, () => build(g, a.back, ref), false, ref);
  }
  if (id === 'walk' && !a.dirty && p.town) return leaveTown(a, true);
  if (id === 'back' || id === 'map' && a.dirty) {
    a.mode = 'leave';
    a.destination = id;
  } else if (id === 'map') a.mode = 'districts';
  else if (id === 'close') {
    if (a.mode === 'play') {
      a.selected = null;
      a.moving = false;
    }
    a.mode = 'play';
  } else if (id === 'party') party(a);
  else if (id === 'wishes') a.mode = 'requests';
  else if (id === 'save') checkout(a);
  else if (id.startsWith('visit-')) enter(a, n);
  else if (id.startsWith('lot-')) touch(a, n);
  else if (id.startsWith('tab-') || id.startsWith('pick-')) {
    const k = id.startsWith('tab-') ? kits.find(k => k.tab === n) : kit(id.slice(5));
    a.tab = k.tab;
    a.brush = k.id;
    if (k.price && !a.town.plans.includes(k.id)) a.note =
      s('Probeer gratis. Koop één keer voor alle wijken.', 'Try free. Buy once for all districts.');
  } else tools(a, id, n);
  update(a);
}

export function build(g, back, ref, toCoast) {
  if (!g.profile || g.profile !== activeProfile()) return;
  const a = open(g, back);
  enter(a, a.town.current);
  a.toCoast = toCoast;
  if (Number.isInteger(ref) && a.tiles[ref]) a.selected = ref;
  update(a);
  const root = a.root;
  root.onclick = e => {
    const b = e.target.closest('button');
    if (!b || b.disabled || !root.contains(b)) return;
    audio.sfx('click');
    act(a, b.id.slice(3));
  };
  root.onkeydown = e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      return act(a, 'back');
    }
    const i = Number(e.target.id?.split('bt-lot-')[1]);
    const d = { ArrowUp: -5, ArrowDown: 5, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d || !Number.isInteger(i)) return;
    e.preventDefault();
    if (neighbours(i).includes(i + d)) root.querySelector('#bt-lot-' + (i + d)).focus();
  };
}
