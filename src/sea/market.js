// First the screen itself, then what the stalls change about it (town/market.css).
import '../town/shore.css';
import { reducedMotion } from '../a11y.js';
import { readGrove } from '../atlas/grove.js';
import { render } from '../screens/core.js';
import { activeProfile } from '../state.js';
import { lift } from '../town/budget.js';
import { canopy, cargo, crane, drop, fruit } from '../town/cargo.js';
import { drawFares } from '../town/fares.js';
import { showMarket, tradeAction } from '../town/market.js';
import { drawPicnic } from '../town/picnic.js';
import { drawQuay } from '../town/quay.js';
import { island, seat, table } from './paper.js';

// The harbour market of the growing sea, with the picnic, the lift and the boat trips beside it. The stalls and
// their sums are those of the old coast. Only the picture is new: the islands the cart and the boat come from.
const at = (i, body) => `<g transform="translate(${seat(i)})">${body}</g>`;
function route(line, i, own, sent, raised) {
  const { path, load } = line, points = path.map(seat), stop = path.at(-1), ink = i ? '#075d90' : '#9a411c';
  if (path.length < 2) return '';
  const travel = i === sent && !reducedMotion();
  return `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><polyline points="${points.join(' ')}" stroke="${ink}" stroke-width="8"/>
    <polyline points="${points.join(' ')}" stroke="${i ? '#6be6ff' : '#ffff90'}" stroke-width="4" stroke-dasharray="3 7"/></g>
    ${own ? at(path[0], canopy + (raised ? `<g transform="translate(-13 -6)">${crane}</g>` : '')) : ''}
    ${at(stop, `<g transform="translate(0 -23)"><path fill="${ink}" d="M-5 11H5L0 22Z"/><circle r="14" fill="#ffffec" stroke="${ink}" stroke-width="2"/>${i ? drop : fruit}</g>`)}
    ${travel ? `<g class="fr-trip"><animateMotion path="M${points.toReversed().join(' L')}" begin="indefinite" dur="${Math.min(3.2, .9 + path.length * .32)}s" fill="freeze" calcMode="paced"/>${cargo[i]}</g>`
    : load ? at(stop, `<g transform="translate(0 10)">${cargo[i]}</g>`) : ''}`;
}
export function islands(a, lines, sent) {
  const { ways } = a.market, raised = lift(a.p), empty = Array(25).fill(null);
  const isles = [...new Set(ways.filter(way => way.path.length > 1).map(way => way.n))];
  const shown = isles.length ? isles : [ways[0].n];
  return `<svg aria-hidden="true" viewBox="0 -20 ${table.w * shown.length} ${table.h + (a.who == null && !a.paid ? 20 + 74 * shown.length : 30)}">${shown.map((n, k) => {
    const here = lines.map((line, i) => (ways[i].n === n ? route(line, i, !i || ways[0].n !== n, sent, raised) : '')).join('');
    return `<g transform="translate(${k * table.w} 0)">${island(ways.find(way => way.n === n).land || empty, { free: false }).replace('<svg ', `<svg width="${table.w}" height="${table.h}" overflow="visible" `)}${here}</g>`;
  }).join('')}</svg>`;
}

function plant(a) {
  const { g, p } = a, game = a.fares || a.picnic || a.quay, prize = game ? game.prize : a.paid?.prize;
  if (prize?.seed == null) return;
  // The receipt and the cargo wait while the child plants. Coming back draws them again and pays nothing.
  g.atlas.openGarden(g, prize.seed + 1, () => {
    if (g.profile !== p || p !== activeProfile()) return a.back();
    const view = open({ ...a, paid: null, who: null });
    if (view.fares) drawFares(view);
    else if (view.picnic) drawPicnic(view, 'hx-plant');
    else if (view.quay) drawQuay(view, 'hx-plant');
    else showMarket(view);
  });
}

function act(a, id) {
  const { g, p, root } = a;
  if (!root.isConnected) return;
  if (g.profile !== p || p !== activeProfile()) return a.back();
  if (id === 'hx-plant') return plant(a);
  tradeAction(a, id, i => (i == null ? a.back() : a.make(i ? 'stream' : 'road')));
}

function open(a) {
  const root = a.root = render('', 'hx-screen', 'market');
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
    if (e.key !== 'Escape') return;
    e.preventDefault();
    act(a, 'hx-back');
  };
  return a;
}

// `make` opens the building table with a road or a river in hand, for a child who has none yet.
export function openMarket(g, back, make) {
  const p = g.profile;
  if (p && p === activeProfile()) showMarket(open({ g, p, back, make, port: islands, plot: readGrove(p.groveLand).plots.home }));
}
