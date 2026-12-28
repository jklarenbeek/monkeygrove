// The memory walk as a path along its places: a yellow stone has its number already, the place
// where the explorer stands has a question mark, and the stones after it are still empty.
import { LOCI_EMOJI } from '../memory/data.js';
import { box, land, sky, tree } from '../atlas/ride-art.js';

export function walkArt(step, places, here = places.length) {
  const gap = 240 / places.length, at = places.map((id, i) => [gap * (i + .5), i % 2 ? 45 : 53, id]);
  const path = at.map(([x, y]) => `${x} ${y + 13}`).join('L');
  return `<svg viewBox="0 0 240 84" aria-hidden="true" class="walk-art">${sky(false)}${land(false)}${box('#83cc58', 0, 69, 240, 15)}${places.length > 1 && places.length < 6 ? tree(at[0][0] + gap / 2 - 8, 46) + tree(at.at(-1)[0] - gap / 2 - 8, 45, '#3f9a63') : ''}
    <path d="M-6 66L${path}L246 62" fill="none" stroke="#d9b777" stroke-width="13" stroke-linejoin="round"/><path d="M-6 66L${path}L246 62" fill="none" stroke="#f1dba4" stroke-width="8" stroke-linejoin="round"/>
    ${at.map(([x, y, id], i) => `<text x="${x}" y="${y - 6}" font-size="${i === here ? 28 : 22}" text-anchor="middle">${LOCI_EMOJI[id] || '🧠'}</text>
    <rect x="${x - 14}" y="${y + 3}" width="28" height="20" rx="6" fill="${i < here ? '#ffd95e' : i === here ? '#fff' : '#efe3c4'}" stroke="${i === here ? '#e2483a' : '#b98d3f'}" stroke-width="${i === here ? 2.5 : 1.5}"/>
    ${i > here ? '' : `<text x="${x}" y="${y + 18}" font-size="14" font-weight="900" text-anchor="middle" fill="#4a3b2a">${i < here ? step * (i + 1) : '?'}</text>`}`).join('')}</svg>`;
}
