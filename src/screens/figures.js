// The figures of the island as pictures for a card: the same models, drawn once and kept.
import { FURS, HATS, MONKEY_HAT_Y, getCreature } from '../models.js';
import { voxelSvg } from '../voxelsvg.js';
import { sparks } from './chest-art.js';

const pictures = new Map();
// As an image a page full of figures stays light. The thin line in its own colour closes the seams.
function drawn(key, model) {
  if (!pictures.has(key)) {
    const svg = voxelSvg(model(), { turn: .23, tw: 22, th: 6, vh: 10, front: .97 });
    pictures.set(key, svg && 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" stroke-width=".7"')
      .replace(/fill="(#\w+)"/g, 'fill="$1" stroke="$1"')));
  }
  return pictures.get(key);
}

export const picture = id => drawn(id, () => getCreature(id)?.full);

// The head of the monkey in this fur, wearing this hat: what a child would get from the shop.
export const tryOn = (fur, hat) => drawn(`try:${fur}:${hat}`, () => {
  const { layers, palette } = getCreature('monkey').full, worn = HATS.find(h => h.id === hat)?.model;
  const all = { ...palette, ...FURS.find(f => f.id === fur)?.palette }, chin = 5;
  const deep = Math.max(...layers.map(rows => rows.length)), wide = layers[0][0].length;
  const head = layers.slice(chin).map(rows => rows.map(row => [...row]));
  // A hat has letters of its own, so a colour gets a sign the monkey does not use.
  worn?.layers.forEach((rows, y) => rows.forEach((row, z) => [...row].forEach((c, x) => {
    if (!worn.palette[c]) return;
    const up = MONKEY_HAT_Y - chin + y, back = z + ((deep - worn.layers[0].length) >> 1);
    head[up] ||= [];
    while (head[up].length <= back) head[up].push(Array(wide).fill('.'));
    head[up][back][x + ((wide - row.length) >> 1)] = '^' + c;
    all['^' + c] = worn.palette[c];
  })));
  return { palette: all, layers: head };
});

// A friend who cheers in the light of the treasure chest, for the end of a song or a day in the shop.
export const cheer = id => ['div', { class: 'chest-spot opened cheer', 'aria-hidden': 'true' },
  ['span', { class: 'chest-light' }], ['img', { src: picture(id), alt: '' }], ['span', { class: 'chest-sparks', innerHTML: sparks }]];
