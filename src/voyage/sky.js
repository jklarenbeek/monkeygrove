import { PROPS } from '../models.js';
import { drawn } from '../screens/figures.js';

// Small paper theatres. The stars are also the route map's coordinates.
const scenes = [
  ['🧥', '#6a4389', '#ec9b69', '🌙', '🪡'],
  ['🌫️', '#245582', '#9ad9da', '⛵', '🐳'],
  ['🌳', '#164f57', '#f8ca77', '🐸', '☂️'],
  ['📖', '#494c9f', '#ddb1e2', '🪶', '🎈'],
  ['🚂', '#724866', '#ffbc64', '🧳', '🕰️'],
  ['🪸', '#174e83', '#6bd6c3', '🐚', '🫧'],
  ['🐉', '#3d437f', '#83d7fe', '❄️', '🏮'],
  ['🗺️', '#43296b', '#fc9897', '🦋', '🌟'],
  // The pages beside the eight books: writing, mixed practice and the next step.
  ['🪶', '#3b3a78', '#f0a878', '📜', '🕯️'],
  ['🎒', '#1f4f82', '#f3c27a', '📖', '📐'],
  ['🌱', '#23566b', '#a5dfa0', '⭐', '🔭'],
  ['📐', '#2b4a8f', '#f7b08c', '🧮', '🎲'],
];
export const stage = i => `<div class="vz-sky vz-stage">${sky(i)}</div>`;
// The middle of a theatre, for a card that opens it.
export const peep = i => sky(i).replace('viewBox="0 0 360 125" preserveAspectRatio="xMidYMid', 'viewBox="70 0 220 112" preserveAspectRatio="xMidYMax');
export const icon = i => scenes[i][0];
// The fog has no shape of its own: the lighthouse of the coast sneezes a cloud.
const lighthouse = () => drawn('prop:lighthouse', () => PROPS.lighthouse).replace('class="figure"', 'x="128" y="4" width="104" height="104"') + '<text x="222" y="52" font-size="30" text-anchor="middle">💨</text>';
const glyph = (x, y, size, char) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle">${char}</text>`;

export function sky(i = 7) {
  const [hero, top, bottom, left, right] = scenes[i];
  const stars = Array.from({ length: 28 }, (_, j) =>
    `<circle cx="${(j * 83 + i * 31) % 360}" cy="${(j * j + i * 5) % 75}" r="${j % 4 === 1 ? 1.6 : .8}" fill="#ffefc0"/>`).join('');
  return `<svg class="vz-theatre" viewBox="0 0 360 125" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="vz-dusk${i}" x2="0%" y2="100%"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>
    <path fill="url(#vz-dusk${i})" d="M0 0h360v125H0z"/>${stars}
    <circle cx="${i % 2 ? 88 : 273}" cy="43" r="22" fill="#ffe9ad"/>
    <path fill="#292a57" opacity=".53" d="M0 87L53 44l35 34 36-15 58 26 54-22 52 16 37-41 35 41v42H0z"/>
    <path fill="#143657" d="M0 89Q70 80 114 99Q178 70 245 95Q320 81 360 95V125H0z"/>
    <path fill="none" stroke="#fddc97" stroke-dasharray="3 5" stroke-width="2" d="M14 110Q201 91 344 110"/>
    ${glyph(62, 103, 27, left)}${glyph(298, 103, 29, right)}
    <g class="vz-orbit">${i === 1 ? lighthouse() : glyph(180, 90, 68, hero)}</g></svg>`;
}
