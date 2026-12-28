// The scenes above the money games of the garden: a picnic for the apples, the herb stall, and
// a rainy day with a jar in which the coins lie that were kept.
import { stand } from '../screens/figures.js';
import { bloom, box, cloud, drops, land, sky, tree } from './ride-art.js';

const scene = art => `<svg viewBox="0 0 240 84" aria-hidden="true" class="at-scene">${art}</svg>`;
const says = (what, x, y, size = 24) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle">${what}</text>`;

// The friends who come to eat, in a row. `basket` puts a closed one on the grass, if there is room.
export const lawn = (friends, basket) => {
  const step = friends.length > 2 ? 33 : 46, left = 120 - step * (friends.length - 1) / 2;
  return scene(sky(false) + land(false) + tree(12, 60) + tree(210, 58, '#3f9a63') + friends.map((id, i) => stand(id, left + i * step - 18, 79, 36)).join('')
    + bloom(34, 78, '#ff8fb0') + bloom(200, 80, '#fff') + (basket && friends.length < 3 ? box('#c57734', 176, 62, 26, 16) + box('#924821', 173, 58, 32, 6) + '<path d="M180 58q9-22 18 0" fill="none" stroke="#924821" stroke-width="3"/>' : ''));
};

const awning = [...Array(12)].map((_, i) => box(i % 2 ? '#fff3d4' : '#4fae7a', i * 20, 0, 20, 13) + `<path fill="${i % 2 ? '#fff3d4' : '#4fae7a'}" d="M${i * 20} 13h20q0 8-10 8t-10-8z"/>`).join('') + box('#2f7d57', 0, 0, 240, 3);
const bunch = (x, c) => box('#8a5a35', x + 4, 18, 2, 6) + `<path fill="${c}" d="M${x + 5} 23l7 13-4 5-3-3-3 3-4-5z"/>`;
const pot = (x, c) => box('#fffaf0', x, 47, 13, 15) + box(c, x + 2, 52, 9, 10) + box('#cb7837', x - 1, 44, 15, 4);
const tag = (x, y, turn) => `<g transform="translate(${x} ${y}) rotate(${turn})">${box('#fffaf0', 0, 0, 22, 12)}${box('#cf8f4c', 4, 5, 13, 2)}<circle cx="2.500" cy="6" r="1.500" fill="#a85830"/></g>`;
const wind = '<path d="M112 34h30q8 0 8-6t-7-5M122 44h52q9 0 9-7t-8-6M108 53h34" fill="none" stroke="#8fc7dc" stroke-width="3" stroke-linecap="round"/>';
const GOODS = {
  label: () => wind + tag(150, 52, -16) + tag(186, 26, 14) + tag(196, 50, -6), custom: () => says('📖', 116, 60) + says('🍃', 146, 58, 18) + stand('piglet', 160, 65, 27) + stand('kitten', 180, 65, 27) + stand('duckling', 200, 65, 20),
  study: () => says('🧪', 116, 60) + says('🧐', 148, 60) + says('🫖', 184, 60, 28), share: () => says('🌳', 116, 60, 28) + says('🛶', 150, 61) + says('💬', 184, 46),
  wild: () => says('🌿', 116, 60, 28) + says('🔍', 150, 58) + says('🌱', 184, 61, 22),
};
// Mimi behind her counter, and next to her what the question is about.
export const stall = (key, jar) => scene(box('#ffe9c8', 0, 0, 240, 84) + box('#f4d3a2', 0, 40, 240, 26) + awning + ['#3f9e4d', '#8fbf4f', '#b58ad0'].map((c, i) => bunch(8 + i * 15, c)).join('') + bunch(218, '#3f9e4d')
  + pot(8, '#6cc46a') + pot(26, '#e8a13c') + (GOODS[key] ? GOODS[key]() : jar) + stand('mimi', 52, 70, 44) + box('#a85830', 0, 66, 240, 18) + box('#c9783f', 0, 63, 240, 5) + box('#8c4722', 0, 74, 240, 2));

const coin = (x, y) => `<circle cx="${x}" cy="${y}" r="4.500" fill="#ffcd30" stroke="#bc7105" stroke-width="1.500"/>`;
const jar = coins => '<path d="M176 30h34v6q6 3 6 10v22q0 8-8 8h-30q-8 0-8-8V46q0-7 6-10z" fill="#e8fbffcc" stroke="#3b7f93" stroke-width="2.500"/>'
  + Array.from({ length: coins }, (_, i) => coin(178.500 + 10 * (i % 4) - (Math.floor(i / 4) % 2 ? 1.500 : 0), 69.500 - 9 * Math.floor(i / 4))).join('') + box('#cb7837', 173, 25, 40, 7) + '<path d="M181 40v22" stroke="#fff" stroke-width="3" stroke-linecap="round"/>';
const umbrella = '<path d="M74 26v34" stroke="#7d5540" stroke-width="3"/><path fill="#e2483a" d="M32 30Q36 6 74 4Q112 6 116 30z"/><path fill="#fff3d4" d="M59 30Q61 8 74 4Q87 8 89 30z"/>' + box('#7d5540', 72.500, 0, 3, 6);
const bus = box('#ffd23f', 114, 36, 40, 26) + box('#e9a62c', 114, 54, 40, 4) + [117, 129, 141].map(x => box('#bfe8f7', x, 40, 10, 10)).join('') + [124, 144].map(x => `<circle cx="${x}" cy="63" r="5" fill="#27455c"/><circle cx="${x}" cy="63" r="2" fill="#fff"/>`).join('');
export const shelter = (key, spare) => scene(sky(true) + land(true) + cloud(120, 2, '#5f7d95') + drops + (key === 'trip' ? bus : tree(128, 58)) + umbrella + stand('mimi', 36, 78, 40) + stand('turtle', 78, 78, 32) + `<g transform="translate(-14 0)">${jar(spare)}</g>`);
