import { character } from '../i18n.js';
import { CHARS, getCreature } from '../models.js';
import { voxelSvg } from '../voxelsvg.js';

// A new passenger on the king's crown for each photo. The last is the
// graduation cap. Reuse the island meshes for the two rafts and guests.
const guests = ['duckling', 'turtle', 'piglet', 'bunny', 'kitten', 'owl', 'dragon', 'cap'];
const cap = {
  palette: { B: '#153c50', T: '#246581', Y: '#ffcb36' },
  layers: [
    ['.......', '..BBB..', '..BBB..', '..BBB..', '......Y'],
    ['.......', '..BBB..', '..BBB..', '..BBB..', '......Y'],
    Array(7).fill('TTTTTTT'),
    ['.......', '.......', '.......', '...YYYY', '......Y'],
  ],
};
// An open grin and raised claws for the photo booth. Leave the story model intact.
const host = { palette: { ...CHARS.crabKing.palette, R: '#fb5f40', r: '#ffa17b', G: '#ffcb28' },
  layers: CHARS.crabKing.layers.map(rows => rows.slice()) };
host.layers[2][5] = 'r.rrrEEErrr.r';
host.layers[3][5] = 'r.rRErrrERr.r';
host.layers[3][6] = 'r.r.......r.r';
host.layers[4][6] = 'r.r.......r.r';
const chick = getCreature('duckling').small;
const dot = { palette: { ...chick.palette, O: '#ff8238' }, layers: chick.layers.map(rows => rows.slice()) };
dot.layers[4][4] = '.......';
dot.layers[3][4] = '..OOO..';
const cache = new Map();
function actor(id) {
  if (cache.has(id)) return cache.get(id);
  const model = id === 'cap' ? cap : id === 'king' ? host : id === 'duckling' ? dot : getCreature(id).small;
  const svg = voxelSvg(model, { turn: .23, tw: 22, th: 6, vh: 10, front: .97 })
    .replace('mg-dev-voxel', 'sp-model').replaceAll(/fill="(#[0-9a-f]+)"/gi, 'fill="$1" stroke="$1" stroke-width=".45"');
  cache.set(id, svg);
  return svg;
}

export function king(guest) {
  return `<span class="sp-king" aria-hidden="true">${actor('king')}
    ${guest == null ? '' : `<span class="sp-guest${guest === 7 ? ' sp-cap' : ''}">${actor(guests[guest])}</span>`}</span>`;
}

// The seven surprise guests plus the explorer make a graduating class of eight.
export function classmates(player) {
  return [player, ...guests.slice(0, 7)].map((id, i) =>
    `<div class="sp-pal" style="--wait:${i * 82}ms;--spin:${i % 2 ? -1 : 1}">
      ${actor(getCreature(id).id)}${!i ? `<span class="sp-guest sp-cap">${actor('cap')}</span>` : ''}</div>`).join('');
}

export function raft(r, side) {
  const who = character(side ? 'Dot' : 'Mimi');
  const cells = Array.from({ length: 12 }, (_, i) =>
    r.holes.includes(i) ? '<i class="sp-hole"></i>' :
      `<i>${r.pads[i] ? `<b>${r.pads[i]}</b>` : ''}</i>`);
  return `<div class="sp-raft">
    <strong>${who} <span>–</span></strong>
    <div class="sp-deck" role="img">${cells.join('')}
      <span class="sp-piece">${actor(side ? 'duckling' : 'mimi')}</span>
    </div></div>`;
}

// Each spray block follows a different arc. The still photo and the
// character on the crown remain when animation is disabled.
export function spray() {
  const drops = Array.from({ length: 28 }, (_, i) => {
    const x = (i % 2 ? 1 : -1) * (26 + i * 19 % 89);
    return `<i style="--dx:${x}px;--dy:-${33 + i * 37 % 100}px;--lag:${i % 7 * 22}ms"></i>`;
  });
  return `<div class="sp-spray" aria-hidden="true">${drops.join('')}</div>`;
}

export const pennants = `<svg class="sp-flags" viewBox="0 0 360 44" preserveAspectRatio="none" aria-hidden="true">
  <path d="M-5 0Q180 56 365 0" fill="none" stroke="#174c65" stroke-width="2"/>
  ${Array.from({ length: 14 }, (_, i) => {
    const x = i * 26 + 10, y = 110 * (x / 360) * (1 - x / 360);
    return `<path transform="translate(${x} ${y}) rotate(${16 - i * 2.45})" d="M-9 0H9V7H6V12H3V16H-3V12H-6V7H-9Z"
      fill="${['#ffe260', '#fa6249', '#77f2b1', '#fff6db'][i % 4]}"/>`;
  }).join('')}</svg>`;
