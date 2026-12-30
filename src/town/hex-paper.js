import { say as s } from '../atlas/paper.js';
import { around, hexes, patterns, fits, joins, turn, target, landmark, infill, shores } from './hex.js';
import { beacon, corners, landscape } from './hex-art.js';
import { design, siteModel, verge } from './sites.js';
import { label } from './names.js';
import { row, col } from './plan.js';
import { model, block } from './models.js';
import { seasonNow } from './wear.js';

const side = k => ({ g: s('Gras', 'Grass'), r: s('Weg', 'Road'), v: s('Dorp', 'Village'), w: s('Rivier', 'River') })[k];
export const title = i => [side('r'), side('w'), side('v'), s('Bos', 'Woods'), s('Bocht', 'Bend'), s('Brug', 'Bridge')][i];
const points = corners.map(([x, y]) => [x * 10, y * 10.392]).join(' ');
const slot = (cls, dy = 0) => `<polygon class="${cls}" transform="translate(0 ${dy})" points="${points}"/>`;
const mini = (art, scale) => `<g transform="scale(${scale}) translate(-24 -31)">${art}</g>`;

function paint(sides) {
  const layers = [];
  landscape(sides, (color, z, polygon) => {
    const pts = polygon.map(([x,y]) => [(x * 10).toFixed(2), (y * 10.392).toFixed(2)]);
    layers.push([z, `<polygon fill="${color}" points="${pts.join(' ')}"/>`]);
  }, seasonNow());
  return layers.sort(([a],[b]) => a - b).map(([,svg]) => svg).join('');
}

// A tiny scout on the water waits for the beacon.
const scout = `<g class="hx-duck"><ellipse cy="7" rx="14" ry="3" fill="#d2fffa" />
  <path fill="#f69728" d="M-9 4H7V7H-9ZM-12 -4H-4V0H-12Z"/>
  <path fill="#ffe238" d="M-9 -10H1V-2H8V-5H11V2H8V5H-8V-1H-9Z"/>
  <path fill="#fff794" d="M0 -1H8V2H0ZM-8 -10H0V-8H-8Z"/><path fill="#163448" d="M-7 -7H-4V-4H-7Z"/></g>`;

export function siteName(a, ref) {
  if (ref === 'garden') return s('Mijn tuin', 'My garden');
  if (ref === 'district') return s('Mijn wijk', 'My district');
  return label(a.tiles[ref].id) + ' · ' + 'ABCDE'[col(ref)] + (row(ref)+1);
}

export function preview(a, ref) {
  return `<svg aria-hidden="true" viewBox="-35 -41 70 84">
    ${slot('hx-earth', 5)}${slot('hx-sand', 3)}${paint('gggggg')}
    ${mini(siteModel(design(ref, a.tiles, a.plot)), .68)}</svg>`;
}

function land(a, i, ref) {
  const { board, lit } = a.state;
  let art = paint(board[i]);
  if (ref != null) {
    const { x, z } = verge(board[i]);
    const tile = design(ref, a.tiles, a.plot);
    return art + slot(ref === a.ref ? 'hx-here' : 'hx-owned') +
      `<g transform="translate(${x*8} ${z*8})">${mini(siteModel(tile), x || z ? .47 : .68)}</g>`;
  }
  const tile = landmark(a.tiles, board, i, a.state.moves);
  if (tile) art += mini(model(tile), .59);
  if (i === 7) art += (lit ? '<circle cy="-20" r="20" fill="#ffe451aa"/>' : '') + mini(beacon(lit, block), .5);
  return art;
}

function describe(edges) {
  const compass = s(['rechts', 'rechtsonder', 'linksonder', 'links', 'linksboven', 'rechtsboven'],
    ['right', 'lower right', 'lower left', 'left', 'upper left', 'upper right']);
  return edges.flatMap((e, k) => e ? [compass[k] + ' ' + side(e)] : []).join(', ');
}

const plus = '<circle r="13" fill="#fffabd" stroke="#fff" stroke-width="2"/><path d="M-6 0H6M0 -6V6" stroke="#0a615e" stroke-width="4" stroke-linecap="round"/>';
const joined = plus.replace('r="13" fill="#fffabd"', 'r="16" fill="#8ff0ac"');
const star = '<path fill="#fff493" stroke="#fff" d="M0 -15L4 -4L14 0L4 4L0 15L-4 4L-14 0L-4 -4Z"/>';

export function point(i) {
  const { q, r } = hexes[i];
  return [160 + 60*q + 30*r, 144 + 51.96*r];
}

export function ocean(a, freight = '') {
  const { board } = a.state;
  let shadows = '', cells = '', buttons = '', duck = '';
  const waves = Array.from({ length: 28 }, (_, j) =>
    `<path transform="translate(${(j*83+11)%300} ${(j*57+15)%275})" d="M0 0h8m3 0h4m-9 4h6"/>`).join('');
  const swimmer = a.state.swim ? a.state.river.at(-1) : 7;
  const shape = turn(patterns[a.id], a.rotation);
  hexes.forEach((_, i) => {
    const [x,y] = point(i);
    const g = body => `<g transform="translate(${x} ${y})">${body}</g>`;
    const ref = a.state.links.find(([j]) => j === i)?.[1];
    if (board[i]) {
      shadows += g(slot('hx-earth', 6) + slot('hx-sand', 3));
      const body = land(a, i, ref);
      cells += g(i === a.newest ? `<g class="hx-pop">${body}</g>` : body);
    }
    if (freight) return;
    if (!a.placing && a.state.lit && i === swimmer) duck = g(`<g transform="translate(12 13)">${scout}</g>`);
    const choose = a.ref != null;
    const available = a.placing && a.sites.get(i);
    const valid = choose ? !!available : fits(board, i, shape);
    const patch = !choose && !valid && infill(board, i);
    const near = around[i].some(j => board[j]);
    const cls = valid ? 'fit' : board[i] ? 'built' : patch ? 'patch' : near ? 'near' : 'far';
    if (!board[i]) {
      shadows += g(slot('hx-' + cls));
      if (valid || patch) cells += g(`<g opacity=".68">${paint(available?.sides || patch || shape)}</g>` + (!valid ? star : !choose && joins(board, i, a.id, a.rotation) ? joined : plus));
    }
    if (available && board[i]) cells += g(plus);
    const visit = s('Bezoek', 'Visit') + (ref != null ? ' ' + siteName(a, ref) : '');
    const action = valid ? s('Leg', 'Place') + ' ' + (choose ? siteName(a, a.ref) : title(a.id)) :
      board[i] ? visit : patch ? s('Passtuk', 'Fit gap') : s('Hulp', 'Hint');
    if (choose && !valid && (a.placing || ref !== a.ref)) return;
    const info = (a.state.lit && i === swimmer ? s('Eendjes', 'Ducklings') + ' · ' : '') + describe(board[i] ? [...board[i]] : shores(board, i));
    buttons += `<button type="button" class="hx-cell" data-slot="${cls}" id="hx-cell-${i}"
      style="left:${x/3.2}%;top:${y/2.94}%" aria-label="${action} · ${i+1} · ${info}"></button>`;
  });
  if (freight) {
    const coords = hexes.flatMap((_, i) => board[i] ? [point(i)] : []);
    const bounds = k => [Math.min(...coords.map(p => p[k])), Math.max(...coords.map(p => p[k]))];
    const [l,r] = bounds(0), [t,b] = bounds(1);
    return `<svg aria-hidden="true" viewBox="${l-40} ${t-51} ${r-l+80} ${b-t+100}">
      <g stroke="#ecffff69" stroke-width="2">${waves}</g>${shadows}${cells}${freight}</svg>`;
  }
  return `<svg aria-hidden="true" viewBox="0 0 320 294">
    <g stroke="#ecffff69" stroke-width="2">${waves}</g>
    ${shadows}${cells}${duck || (!a.placing ? '<g transform="translate(42 46)">' + scout + '</g>' : '')}</svg>${buttons}`;
}

export function tray(a) {
  return patterns.map((pattern, i) => {
    const active = a.id === i, piece = turn(pattern, active ? a.rotation : 0);
    const sample = i === 2 && a.home != null ? a.tiles[a.home] : landmark(a.tiles, [piece], 0);
    const symbol = sample ? mini(model(sample), .6) : '';
    return `<button type="button" id="hx-piece-${i}" aria-pressed="${active}"
      aria-label="${title(i)} · ${describe([...piece])}"><svg viewBox="-34 -38 68 76" aria-hidden="true">
      ${paint(piece)}${symbol}</svg></button>`;
  }).join('');
}

export function tally({ stock }) {
  return Object.entries(target).map(([k, n]) => `<span class="hx-${k}">${side(k)} <b>${stock[k] >= n ? '✓' : stock[k] + '/' + n}</b></span>`).join('');
}
