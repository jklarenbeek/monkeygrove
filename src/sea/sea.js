import { explorerName } from '../i18n.js';
import { button, say as s, sheet } from '../atlas/paper.js';
import { closeScreen, esc } from '../screens/core.js';
import { dressUp, head, within } from '../screens/figures.js';
import { activeProfile, persistNow, profiles } from '../state.js';
import { build } from './build.js';
import { sea, spots } from './chart.js';
import { openMarket } from './market.js';
import { mains, ownOf, seating, seats } from './rings.js';
import { readSea } from './save.js';
import { chart } from './small.js';
import './sea.css';

// The growing sea: everybody who plays on this device has a seat with five islands. The rest is mist, with
// a few friends from the story on seats that nobody has taken yet.
const friends = ['🐱', '🦊', '🐢', '🦉', '🐰'];

// A seat is given once and then stays, also when another explorer leaves.
export function settle(all, persist = persistNow) {
  const taken = seating(all), fresh = [...taken].filter(([p, seat]) => p.sea?.seat !== seat), before = fresh.map(([p]) => [p, p.sea]);
  if (!fresh.length) return taken;
  for (const [p, seat] of fresh) p.sea = { ...p.sea, seat };
  try {
    if (persist()) return taken;
  } catch { /* Without storage the same seats are worked out again next time. */ }
  for (const [p, old] of before) {
    if (old) p.sea = old;
    else delete p.sea;
  }
  return taken;
}

export const five = seat => [seat, ...ownOf(seat)];
const badge = (art, mine) => `<g transform="translate(0 -17)"><circle r="10.5" fill="${mine ? '#f74056' : '#fffbe9'}" stroke="#fff" stroke-width="1.6"/>${art}</g>`;

function picture(taken, me) {
  const isles = new Map(), faces = new Map();
  for (const [p, seat] of taken) {
    readSea(p).isles.forEach((isle, n) => { if (isle?.land.some(Boolean)) isles.set(five(seat)[n], isle.land); });
    faces.set(seat, badge(within(p, 0, 0, 18), p === me));
  }
  const free = seats.filter(seat => !faces.has(seat));
  friends.forEach((face, i) => {
    const seat = free[i * 2];
    if (seat !== undefined) faces.set(seat, badge(head(face).replace('class="figure"', 'x="-8" y="-8" width="16" height="16"')));
  });
  return sea({ isles, faces, label: s('Vier grote eilanden met jullie eigen eilanden eromheen.', 'Four big islands with your own islands around them.') });
}

function harbour(taken, seat, me) {
  const p = [...taken].find(([, taking]) => taking === seat)?.[0];
  if (!p) return `<p class="at-card">${s('Hier is nog plek voor iemand die ook meedoet.', 'There is room here for someone else to join.')}</p>`;
  const mine = p === me, { isles } = readSea(p);
  const cards = isles.map((isle, n) => {
    const label = s('Eiland', 'Island') + ' ' + (n + 1), art = isle?.land.some(Boolean) ? chart(isle.land) : '<span class="sea-mist">+</span>';
    if (isle?.land.some(Boolean)) return `<button type="button" id="walk-${n}">${art}<b>${label}</b></button>`;
    return mine ? `<button type="button" id="isle-${n}">${art}<b>${label}</b></button>` : `<div class="sea-look"><span class="sea-mist"></span><b>${label}</b></div>`;
  }).join('');
  return `<h3>${mine ? s('Kies een eiland en ga bouwen!', 'Pick an island and start building!') : s('Eilanden van {0}', 'Islands of {0}').replace('{0}', () => esc(explorerName(p)))}</h3>
    <div class="sea-five">${cards}</div>${mine && isles.some(isle => isle?.land.some(Boolean)) ? button('market', '🍓 ' + s('Havenmarkt', 'Harbour market'), 'at-mint at-wide') : ''}`;
}

// The market, and the building table for a child who has no road or river to load from yet.
export function openHarbour(g, back = closeScreen) {
  const p = g.profile, home = settle(profiles()).get(p) ?? seats[0], first = Math.max(0, readSea(p).isles.findIndex(isle => isle?.land.some(Boolean)));
  const trade = () => openMarket(g, back, brush => build(g, first, five(home)[first], trade, brush));
  trade();
}

export function openSea(g, back = closeScreen, at) {
  const p = g.profile;
  if (!p || p !== activeProfile()) return;
  const taken = settle(profiles()), home = taken.get(p);
  let seat = at ?? home ?? seats[0];
  const root = sheet(s('De groeiende zee', 'The growing sea'), `<div class="at-sea sea-map">${picture(taken, p)}</div><div class="sea-harbour"></div>`, id => {
    if (g.profile !== p || activeProfile() !== p) return back();
    const [what, n] = [id.slice(0, 5), Number(id.slice(5))];
    if (what === 'walk-') {
      const owner = [...taken].find(([, place]) => place === seat)[0].id;
      closeScreen();
      return g.switchTo('isle', { n, owner });
    }
    if (id === 'market') return openHarbour(g, () => openSea(g, back));
    if (what === 'isle-') build(g, n, five(home)[n], () => openSea(g, back));
  }, back, 'sea-screen', 'coast');
  const show = () => {
    root.querySelector('.sea-harbour').innerHTML = harbour(taken, seat, p);
    const group = five(seat);
    for (const isle of root.querySelectorAll('[data-isle]')) isle.classList.toggle('sea-here', group.includes(Number(isle.dataset.isle)));
  };
  show();
  // The small islands are smaller than a finger, so a tap goes to the seat whose island is nearest.
  root.querySelector('.sea-map svg').onclick = e => {
    const box = e.currentTarget.getBoundingClientRect(), x = (e.clientX - box.left) / box.width * 400, y = (e.clientY - box.top) / box.height * 400;
    const [near] = [...spots].sort(([, a], [, b]) => Math.hypot(a.at[0] - x, a.at[1] - y) - Math.hypot(b.at[0] - x, b.at[1] - y))[0];
    if (mains.includes(near)) return;
    seat = seats.find(one => five(one).includes(near));
    show();
  };
  dressUp(g, [...taken.keys()], () => root.isConnected).then(changed => {
    if (!changed) return;
    for (const [who, place] of taken) root.querySelector(`[data-isle="${place}"] image, [data-isle="${place}"] svg`)?.replaceWith(shape(within(who, 0, 0, 18)));
  });
}
function shape(art) {
  const holder = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  holder.innerHTML = art;
  return holder;
}
