import { audio } from '../audio.js';
import { activeProfile, persistNow } from '../state.js';
import { render } from '../screens/core.js';
import { button, fitting, say as s } from '../atlas/paper.js';
import { colours, east, kits, tabs, west } from '../town/plan.js';
import { wishes } from '../town/wish-lines.js';
import { prizeText } from '../atlas/seedprize.js';
import { label as nameOf } from '../town/names.js';
import { character } from './rings.js';
import { nextNumber, numberOf, partied, touching, view } from './deals.js';
import { cells, move, put } from './isle.js';
import { chart } from './small.js';
import { island, piece, redraw, seat, table } from './paper.js';
import { cost, readSea, saveIsle, swap } from './save.js';
import './build.css';

// The building table for one island: land, roads and rivers, houses, water and green on one sheet. Everything
// can be tried for free. Only a first plan costs bananas, once, and only when the child saves.
const styled = ['wind', 'home', 'shop', 'flat', 'tree', 'wood', 'garden', 'spa', 'pool'];
const groups = [
  [() => s('Land', 'Land'), ['land', 'road', 'stream']],
  ...[1, 0, 2, 3].map(t => [() => s(...tabs[t]), kits.filter(k => k.tab === t && k.id !== 'road').map(k => k.id)]),
];
const title = id => ({ land: s('Gras', 'Grass'), stream: s('Rivier', 'River'), beacon: s('Vuurtoren', 'Lighthouse'), patch: s('Mijn tuin', 'My garden'),
  sign: s('Wegwijzer', 'Signpost') })[id] || nameOf(id);
const paintOf = id => kits.find(k => k.id === id)?.paint ?? 0;
const text = land => JSON.stringify(land);
const icon = (id, sign, name, more = '') => `<button type="button" id="sb-${id}" aria-label="${name}" title="${name}" ${more}>${sign}</button>`;
const pressed = yes => `aria-pressed="${yes}"`;

function enter(a) {
  a.previous = a.p.sea;
  a.sea = readSea(a.p);
  a.saved = a.sea.isles[a.n]?.land || Array(cells).fill(null);
  a.no = numberOf(a.sea.isles[a.n]) ?? nextNumber(a.p, a.sea);
  Object.assign(a, { land: a.saved, history: [], selected: null, raised: null, moving: false, page: null, note: '' });
}

function hint(a) {
  if (a.note) return a.note;
  if (a.moving) return s('Tik op een leeg vakje om te verhuizen.', 'Tap a free plot to move here.');
  if (a.selected != null) return title(a.land[a.selected].id);
  if (!a.land.some(Boolean)) return s('Tik op de mist. Daar komt jouw land.', 'Tap the mist. Your land will grow there.');
  return title(a.brush) + ' · ' + s('Tik waar het moet komen.', 'Tap where it should go.');
}

function drawer(a) {
  const { plans } = a, nav = groups.map(([name], i) => icon('tab-' + i, fitting(name()), name(), pressed(i === a.tab))).join('');
  const picks = groups[a.tab][1].map(id => {
    const price = kits.find(k => k.id === id)?.price, owed = price && plans.includes(id);
    return `<button type="button" id="sb-pick-${id}" ${pressed(id === a.brush)}>${piece({ id, paint: paintOf(id), style: 0, sides: 'gggggg' })}
      <b>${fitting(title(id))}</b><small>${!price ? fitting(s('Gratis', 'Free')) : owed ? '🍌 ' + price : '✓'}</small></button>`;
  }).join('');
  return `<nav>${nav}</nav><div class="sb-picks">${picks}</div>`;
}

const tints = [['Koraal', 'Coral'], ['Zee', 'Sea'], ['Zon', 'Sun'], ['Blauw', 'Blue'], ['Roze', 'Pink'], ['Gras', 'Grass']];
function dressing(a) {
  const cell = a.land[a.selected], kit = kits.some(k => k.id === cell.id && k.id !== 'road');
  const paints = kit ? colours.map((c, i) => icon('tint-' + i, `<i style="background:${c}">${cell.paint === i ? '✓' : ''}</i>`, s(...tints[i]), pressed(cell.paint === i))).join('') : '';
  return `<div class="sb-paints">${paints}</div><div class="sb-tools">${styled.includes(cell.id) ? button('sb-style', fitting(s('Stijl', 'Style') + ' ↻')) : ''}
    ${button('sb-move', fitting(a.moving ? s('Stop', 'Stop') : s('Verhuis', 'Move')))}${button('sb-erase', fitting(s('Wis', 'Remove')))}${button('sb-close', fitting(s('Klaar', 'Done')), 'sb-yellow')}</div>`;
}

function footer(a) {
  const { total, plans } = a.dirty ? a.quote : { total: 0 }, short = total - a.p.bananas;
  const save = !total ? s('Bewaar', 'Save') : short > 0 ? s('Nog ', 'Need ') + '🍌\u00a0' + short
    : (plans.length > 1 ? s('Koop plannen', 'Buy plans') : s('Koop plan', 'Buy plan')) + ' · 🍌\u00a0' + total;
  return `<footer>${icon('undo', '↶', s('Stap terug', 'Undo'), a.history.length ? '' : 'disabled')}
    ${a.sea.shelf.length && !a.dirty ? button('sb-shelf', s('Op de plank', 'On the shelf') + ' · ' + a.sea.shelf.length) : ''}
    <button type="button" id="sb-save" class="sb-yellow" ${a.dirty && short <= 0 ? '' : 'disabled'}>${save}</button></footer>`;
}

const pages = {
  wishes: a => `<h2>🎉 ${s('Buurtwensen', 'Neighbourhood wishes')}</h2>
    ${partied(a.p, a.no) ? `<p>${s('Hier was al feest!', 'This island has had its party!')}</p>` : `<p>${s('Komen alle drie de wensen uit? Dan is het feest!', 'Do all three wishes come true? Then it is party time!')}</p>`}
    <ul class="sb-wishes">${a.wishes.map(([met, text]) => `<li>${met ? '✅' : '⬜'} ${text}</li>`).join('')}</ul>
    ${button('sb-close', s('Verder bouwen', 'Keep building'), 'sb-yellow')}`,
  party: a => `<h2>🎉 ${s('Feest op je eiland!', 'A party on your island!')}</h2><p role="status">${prizeText(a.prize, false)}</p>
    ${button('sb-close', s('Verder bouwen', 'Keep building'), 'sb-yellow')}`,
  leave: () => `<h2>${s('Je bouwplan staat nog klaar.', 'Your plans are still here.')}</h2>
    ${button('sb-close', s('Terug naar mijn plan', 'Back to my plans'), 'sb-yellow')}${button('sb-discard', s('Zonder bewaren', 'Discard changes'))}`,
  shelf: a => `<h2>${s('Op de plank', 'On the shelf')}</h2><p>${s('Kies wat hier komt. Wat er nu staat, gaat op de plank.', 'Pick what comes here. What is here now goes on the shelf.')}</p>
    <div class="sb-shelf">${a.sea.shelf.map((isle, k) => icon('take-' + k, chart(isle.land), s('Zet op dit eiland', 'Put on this island') + ' ' + (k + 1))).join('')}</div>
    ${button('sb-close', s('Terug', 'Back'), 'sb-yellow')}`,
};

const label = (a, i) => 'ABCDE'[i % 5] + (Math.floor(i / 5) + 1) + ' · ' + (a.land[i] ? title(a.land[i].id) : s('Mist', 'Mist'));
const board = a => island(a.land, { flags: [west(a.no), east(a.no)] }) + a.land.map((cell, i) => {
  const [x, y] = seat(i);
  return `<button type="button" class="sb-cell" id="sb-cell-${i}" style="left:${x / table.w * 100}%;top:${y / table.h * 100}%"
    aria-label="${label(a, i)}" ${pressed(a.selected === i)}></button>`;
}).join('');
function lay(a, box) {
  if (a.shown !== a.no) box.innerHTML = board(a);
  a.art = redraw(box.firstElementChild, a.shown === a.no && a.art, a.land, { selected: a.selected, raised: a.raised, free: a.selected == null || a.moving });
  a.shown = a.no;
  a.land.forEach((_, i) => {
    const b = box.children[i + 1];
    b.setAttribute('aria-label', label(a, i));
    b.setAttribute('aria-pressed', a.selected === i);
  });
}
const fill = (box, html) => { if (box.drawn !== html) box.innerHTML = box.drawn = html; };

function update(a) {
  const { root } = a, get = q => root.querySelector(q), before = document.activeElement?.id;
  a.dirty = text(a.land) !== text(a.saved);
  a.quote = cost(a.p, a.land);
  a.plans = kits.filter(k => k.price && cost(a.p, [{ id: k.id }]).total).map(k => k.id);
  a.wishes = wishes({ ...view({ land: a.land, no: a.no }), near: touching });
  const page = get('.sb-page');
  page.hidden = !a.page;
  get('.sb-work').hidden = !!a.page;
  if (a.page) {
    page.innerHTML = pages[a.page](a);
    return get('#sb-close').focus({ preventScroll: true });
  }
  page.innerHTML = '';
  get('#sb-wallet').textContent = '🍌 ' + a.p.bananas;
  get('#sb-wishes').textContent = '🎉 ' + (partied(a.p, a.no) ? '✓' : a.wishes.filter(([met]) => met).length + '/3');
  lay(a, get('.sb-board'));
  get('.sb-hint').textContent = hint(a);
  fill(get('.sb-drawer'), (a.selected == null ? drawer(a) : dressing(a)) + footer(a));
  if (before?.startsWith('sb-')) get('#' + before)?.focus({ preventScroll: true });
  if (!root.contains(document.activeElement)) root.focus({ preventScroll: true });
}

function change(a, land, raised = null) {
  if (text(land) === text(a.land)) return;
  a.history = [...a.history.slice(-99), a.land];
  a.land = land;
  a.raised = raised;
  audio.variation('timber');
}

function touch(a, i) {
  const cell = a.land[i];
  if (a.moving) {
    if (cell) return void (a.note = s('Hier staat al iets. Kies een vrij vakje.', 'Already taken. Pick an empty plot.'));
    change(a, move(a.land, a.selected, i), i);
    a.selected = i;
    a.moving = false;
  } else if (a.selected != null) a.selected = cell && a.selected !== i ? i : null;
  else if (!cell || cell.id === 'land' && a.brush !== 'land') change(a, put(a.land, i, { id: a.brush, paint: paintOf(a.brush) }), i);
  else a.selected = i;
}

function store(a) {
  let prize = null;
  if (!saveIsle(a.p, a.previous, a.n, a.land, a.quote.total, gift => { prize = gift; return persistNow(); })) {
    a.note = s('Niet bewaard. Je bananen zijn veilig.', 'Could not save. You kept your bananas.');
    return;
  }
  enter(a);
  a.g.refreshHudCounts?.();
  a.note = s('Bewaard! Je eiland is gegroeid.', 'Saved! Your island has grown.');
  audio.sfx(prize ? 'chest' : 'sparkle');
  if (prize) Object.assign(a, { page: 'party', prize });
}

function act(a, id) {
  const { p, root } = a, [what, rest] = id.split(/-(.*)/), n = Number(rest);
  if (!root.isConnected) return;
  // A sibling or another tab may have replaced this explorer. Never write a draft into another save.
  if (a.g.profile !== p || activeProfile() !== p || p.sea !== a.previous) return a.back();
  a.note = '';
  a.raised = null;
  const cell = a.land[a.selected], dress = more => change(a, a.land.with(a.selected, { ...cell, ...more }), a.selected);
  if (what === 'back') {
    if (a.page) a.page = null;
    else if (a.selected != null) a.selected = null;
    else if (a.dirty) a.page = 'leave';
    else return a.back();
    a.moving = false;
  } else if (what === 'discard') return a.back();
  else if (what === 'close') Object.assign(a, a.page ? { page: null } : { selected: null, moving: false });
  else if (what === 'cell') touch(a, n);
  else if (what === 'tab') Object.assign(a, { tab: n, brush: groups[n][1][0] });
  else if (what === 'pick') a.brush = rest;
  else if (what === 'tint') dress({ paint: n });
  else if (what === 'style') dress({ style: (cell.style + 1) % 3 });
  else if (what === 'move') a.moving = !a.moving;
  else if (what === 'erase') {
    change(a, a.land.with(a.selected, null));
    Object.assign(a, { selected: null, moving: false });
  } else if (what === 'undo' && a.history.length) Object.assign(a, { land: a.history.pop(), selected: null, moving: false });
  else if (what === 'save') store(a);
  else if (what === 'shelf' || what === 'wishes') a.page = what;
  else if (what === 'take') {
    const done = swap(p, a.previous, a.n, n, persistNow);
    if (done) enter(a);
    else Object.assign(a, { page: null, note: s('Niet bewaard. Je bananen zijn veilig.', 'Could not save. You kept your bananas.') });
  }
  update(a);
}

// `n` is which of the five islands, `isle` its number in the sea, which decides only how the water around it looks.
export function build(g, n, isle, back, brush = 'land') {
  const p = g.profile;
  if (!p || p !== activeProfile()) return;
  const root = render(`<section class="sb-page" hidden></section><section class="sb-work" data-green="${character(isle).green}">
    <header>${icon('back', '‹', s('Terug', 'Back'))}<h2>${s('Eiland', 'Island')} ${n + 1}</h2>${icon('wishes', '', s('Buurtwensen', 'Neighbourhood wishes'))}<b id="sb-wallet"></b></header>
    <div class="sb-board"></div><p class="sb-hint" role="status"></p><div class="sb-drawer"></div></section>`, 'sb-screen', 'town');
  const a = { g, p, n, back, root, tab: 0, brush };
  enter(a);
  update(a);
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
    const i = Number(e.target.id?.split('sb-cell-')[1]), d = { ArrowUp: -5, ArrowDown: 5, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d || !Number.isInteger(i)) return;
    e.preventDefault();
    if (Math.abs(d) === 5 || Math.floor((i + d) / 5) === Math.floor(i / 5)) root.querySelector('#sb-cell-' + (i + d))?.focus();
  };
}
