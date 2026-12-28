// The figures of the island as pictures for a card: the same models, drawn once and kept.
import { CHARS, FURS, HATS, MONKEY_HAT_Y, getCreature } from '../models.js';
import { voxelSvg } from '../voxelsvg.js';
import { sparks } from './chest-art.js';

const pictures = new Map();
// Drawn straight into the page: as image files, eight figures made a slow device wait a third
// of a second longer, because the browser opens a document for each of them.
export function drawn(key, model) {
  if (!pictures.has(key)) pictures.set(key, voxelSvg(model(), { turn: .23, tw: 22, th: 6, vh: 10, front: .97 }).replace('class="mg-dev-voxel"', 'class="figure" aria-hidden="true"'));
  return pictures.get(key);
}
export const shown = (art, name = 'figure-box') => ['span', { class: name, innerHTML: art }];

export const picture = id => drawn(id, () => getCreature(id)?.full);

// Who speaks: the head of a friend, for wherever a text names one with an emoji. The number is
// the lowest layer that still belongs to the head.
const HEADS = { '🐵': ['monkey', 5], '🐒': ['mimi', 5], '🐰': ['bunny', 5], '🐥': ['duckling', 4], '🐱': ['kitten', 4],
  '🐷': ['piglet', 4], '🦊': ['redpanda', 4], '🐢': ['turtle', 0], '🦉': ['owl', 2], '🐉': ['dragon', 3], '🦀': ['crabKing', 0] };
export const head = emoji => {
  const [id, chin] = HEADS[emoji] || [];
  return id ? drawn('head:' + id, () => {
    const { layers, palette } = id === 'crabKing' ? CHARS.crabKing : getCreature(id).full;
    return { palette, layers: layers.slice(chin) };
  }) : '';
};

// Inside a line of text, as tall as the letters around it.
export const friend = emoji => `<span class="face" aria-hidden="true">${head(emoji) || emoji}</span>`;

// The explorer inside a drawing (SVG), in a square with its middle on x, y.
export const within = (p, x, y, size) => {
  const place = `x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}"`, painted = explorer(p).match(/^<img .*src="([^"]+)"/);
  return painted ? `<image ${place} href="${painted[1]}"/>` : explorer(p).replace('class="figure"', place);
};

// Standing in a drawing (SVG): feet on y, from x to the right.
export const stand = (id, x, y, size) => picture(id).replace('class="figure"', `x="${x}" y="${y - size}" width="${size}" height="${size}"`)
  .replace('xMidYMid', 'xMidYMax');

// The head of the monkey in this fur, wearing this hat: what a child would get from the shop.
// Mimi can be dyed too, but wears no hats.
export const tryOn = (fur, hat, who = 'monkey') => drawn(`try:${who}:${fur}:${hat}`, () => {
  const { layers, palette } = getCreature(who).full, worn = HATS.find(h => h.id === hat)?.model;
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

// An explorer as they look today: their own animal, fur and hat.
export const portrait = ({ creature, fur, hat } = {}) => creature === 'mimi' ? tryOn(fur, null, 'mimi')
  : creature && creature !== 'monkey' && picture(creature) || tryOn(fur, hat);

// The same explorer in everything from the dressing room. The figure in the game paints that
// (dress/mirror.js), so it takes a moment: `dressUp` asks for it, and until then, or without
// it, `explorer` gives the animal. A picture stays good for as long as the profile looks the same.
const dressed = new Map(), looks = ({ id, avatar, groveLand }) => JSON.stringify([id, avatar, groveLand]);
export const explorer = p => dressed.get(looks(p)) || portrait(p.avatar);
export async function dressUp(game, everybody, wanted = () => true) {
  const missing = everybody.filter(p => !dressed.has(looks(p)));
  if (!missing.length) return false;
  const atlas = game.atlas || await import('../atlas/map.js').catch(() => null);
  if (!atlas || !wanted()) return false;
  return new Promise(done => atlas.portraits(game, missing, atlas, (p, image) => {
    if (p) dressed.set(looks(p), `<img class="figure" alt="" src="${image}">`);
    else done(wanted());
  }));
}

// Three pieces of a trail, each in its own colour, as they fly behind a child.
export const trailArt = ({ art, colors }) => `<svg class="figure" aria-hidden="true" viewBox="0 0 100 100" shape-rendering="crispEdges">${
  [[4, 36, 52], [52, 6, 42], [60, 60, 32]].map(([x, y, size], i) => {
    const s = size / art[0].length, runs = art.flatMap((row, r) => [...row.matchAll(/#+/g)].map(({ 0: run, index }) =>
      `M${(x + index * s).toFixed(1)} ${(y + r * s).toFixed(1)}h${(run.length * s).toFixed(1)}v${s.toFixed(1)}h-${(run.length * s).toFixed(1)}z`));
    return `<path fill="#${colors[i].toString(16).padStart(6, '0')}" d="${runs.join('')}"/>`;
  }).join('')}</svg>`;

// A friend who cheers in the light of the treasure chest, for the end of a song or a day in the shop.
export const cheer = id => ['div', { class: 'chest-spot opened cheer', 'aria-hidden': 'true' },
  ['span', { class: 'chest-light' }], shown(picture(id), 'cheer-friend'), ['span', { class: 'chest-sparks', innerHTML: sparks }]];
