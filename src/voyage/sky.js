import { aside, heroes } from './sky-art.js';

// Small paper theatres: the sign of the story, its sky, and what stands on both sides (sky-art.js).
const scenes = [
  ['🧥', '#6a4389', '#ec9b69', 'moon', 'needle'],
  ['🌫️', '#245582', '#9ad9da', 'boat', 'whale'],
  ['🌳', '#164f57', '#f8ca77', 'frog', 'umbrella'],
  ['📖', '#494c9f', '#ddb1e2', 'feather', 'balloon'],
  ['🚂', '#724866', '#ffbc64', 'case', 'clock'],
  ['🪸', '#174e83', '#6bd6c3', 'shell', 'bubbles'],
  ['🐉', '#3d437f', '#83d7fe', 'flake', 'lantern'],
  ['🗺️', '#43296b', '#fc9897', 'butterfly', 'star'],
  // The pages beside the eight books: writing, mixed practice and the next step.
  ['🪶', '#3b3a78', '#f0a878', 'scroll', 'candle'],
  ['🎒', '#1f4f82', '#f3c27a', 'book', 'square'],
  ['🌱', '#23566b', '#a5dfa0', 'star', 'tube'],
  ['📐', '#2b4a8f', '#f7b08c', 'beads', 'die'],
];
export const stage = i => `<div class="vz-sky vz-stage">${sky(i)}</div>`;
// The middle of a theatre, for a card that opens it: only the thing itself.
export const peep = i => sky(i, true);
export const icon = i => scenes[i][0];
export function sky(i = 7, close = false) {
  const [, top, bottom, left, right] = scenes[i];
  const stars = Array.from({ length: 28 }, (_, j) =>
    `<circle cx="${(j * 83 + i * 31) % 360}" cy="${(j * j + i * 5) % 75}" r="${j % 4 === 1 ? 1.6 : .8}" fill="#ffefc0"/>`).join('');
  return `<svg class="vz-theatre" viewBox="${close ? '70 0 220 112" preserveAspectRatio="xMidYMax' : '0 0 360 125" preserveAspectRatio="xMidYMid'} slice" aria-hidden="true">
    <defs><linearGradient id="vz-dusk${i}" x2="0%" y2="100%"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>
    <path fill="url(#vz-dusk${i})" d="M0 0h360v125H0z"/>${stars}
    <circle cx="${i % 2 ? 88 : 273}" cy="43" r="22" fill="#ffe9ad"/>
    <path fill="#292a57" opacity=".53" d="M0 87L53 44l35 34 36-15 58 26 54-22 52 16 37-41 35 41v42H0z"/>
    <path fill="#143657" d="M0 89Q70 80 114 99Q178 70 245 95Q320 81 360 95V125H0z"/>
    <path fill="none" stroke="#fddc97" stroke-dasharray="3 5" stroke-width="2" d="M14 110Q201 91 344 110"/>
    ${close ? '' : aside(left, 62) + aside(right, 298)}
    <g class="vz-orbit">${heroes[i]()}</g></svg>`;
}
