// Banyan Gem Tree overlay: the 10×10 times-table mosaic, the 8×8 hexagram grid it
// secretly IS (the 64 = the I Ching = the 64 codons of DNA), the Tree of Learning
// (10 nodes + 22 paths folded from the same 64 — docs/story/TREE_OF_LEARNING.md),
// plus a per-world skill progress list, all read from the mastery report.
import { open, heading, button, closeButton, rich } from '../ui.js';
import { WORLD_EMOJI } from './core.js';
import { wonderText } from './result.js';
import { gemTree } from './gem-art.js';
import { GEMS, gemOf } from '../gemtree.js';
import { t } from '../i18n.js';
import { audio } from '../audio.js';
import { LOCI_EMOJI, formatFact } from '../memory/data.js';
import { YIJING_KINGWEN_SEQUENCE } from '../yijing/yijing.js';
import { NODES, NODE_IDS, PATHS, CHAPTER_REGIONS } from '../story/tree.js';
import { CHAPTERS } from '../story/constants.js';

const line = (value, bit) => ['span', { class: 'hx-line ' + ((value >> bit) & 1 ? 'yang' : 'yin') }];

// The 64 as an 8×8 grid, in King Wen order, lighting up in step with the times-table
// gems — the live reveal that the Gem Tree is the same 64 as the Book of Changes.
// Each glyph has six lines from a 6-bit value (bit 0 = bottom line).
function hexGrid({ gems }) {
  const litCount = Math.round(64 * Math.min(1, gems.lit.length / (gems.total || 100)));
  return YIJING_KINGWEN_SEQUENCE.map((v, k) =>
    ['div', { class: k < litCount ? 'hx lit' : 'hx' }, [5, 4, 3, 2, 1, 0].map(bit => line(v, bit))]);
}

const HEX_STYLE = `
  #hex-grid { display:grid; grid-template-columns:repeat(8,1fr); gap:5px; max-width:340px; margin:0 auto; }
  .hx { display:flex; flex-direction:column; gap:2px; align-items:center; padding:5px 3px; border-radius:7px; background:rgba(0,0,0,.05); opacity:.42; transition:opacity .3s, background .3s; }
  .hx.lit { opacity:1; background:rgba(244,201,93,.18); }
  .hx-line { height:3px; border-radius:2px; }
  .hx-line.yang { width:22px; background:#c9c3b8; }
  .hx.lit .hx-line.yang { background:#f4c95d; }
  .hx-line.yin { width:22px; background:linear-gradient(90deg,#c9c3b8 0 40%, transparent 40% 60%, #c9c3b8 60% 100%); }
  .hx.lit .hx-line.yin { background:linear-gradient(90deg,#f4c95d 0 40%, transparent 40% 60%, #f4c95d 60% 100%); }`;

// ---------------------------------------------------------------------------
// The Tree of Learning (src/story/tree.js drawn live). Node positions follow the
// classic three-pillar layout: middle = the number-sense spine, right = building
// up (×), left = breaking down (÷). Child-safe names only (t('tree.node.*')).
const TREE_POS = {
  integration: [105, 22],
  proportion: [172, 58],
  precision: [38, 58],
  growth: [172, 120],
  sharing: [38, 120],
  balance: [105, 150],
  fluency: [172, 196],
  procedure: [38, 196],
  foundation: [105, 228],
  whole: [105, 272],
};

// How far along a path is: 'gold' = every skill on it mastered, 'growing' = the
// child has begun walking it, 'sleep' = not yet started, 'dream' = curriculum the
// shipped worlds don't host yet (planned paths — buds still waiting to open).
function pathState(p, skillMap) {
  const ss = p.skills.map((id) => skillMap[id]).filter(Boolean);
  if (p.planned || !ss.length) return 'dream';
  if (ss.every((s) => s.mastered)) return 'gold';
  if (ss.some((s) => s.n > 0)) return 'growing';
  return 'sleep';
}

// Which nodes are lit: each chapter illuminates its Tree region as its story line
// is drawn (docs/story/TREE_OF_LEARNING.md §4). The Whole — the island the child
// can touch — is lit from the very first day.
function litNodeSet(story) {
  const lit = new Set(['whole']);
  const lines = story?.lines || [];
  const chapterLine = {};
  for (const c of CHAPTERS) chapterLine[c.key] = c.lineIndex;
  for (const [key, region] of Object.entries(CHAPTER_REGIONS)) {
    const li = chapterLine[key];
    if (li != null && lines[li]) for (const n of region.nodes) lit.add(n);
  }
  return lit;
}

const PATH_STYLE = {
  gold: 'stroke:#f4c95d;stroke-width:4',
  growing: 'stroke:#7ccf7c;stroke-width:3',
  sleep: 'stroke:#c9c3b8;stroke-width:2;opacity:.55',
  dream: 'stroke:#c9c3b8;stroke-width:2;stroke-dasharray:3 4;opacity:.45',
};

function treeSvg(litNodes, stateByPath) {
  return ['svg', { id: 'learning-tree', viewBox: '0 0 210 298', style: 'max-width:340px;width:100%;display:block;margin:0 auto' },
    PATHS.map((p) => {
      const [[x1, y1], [x2, y2]] = p.nodes.map(n => TREE_POS[NODE_IDS[n]]);
      return ['line', { x1, y1, x2, y2, style: PATH_STYLE[stateByPath[p.index]] + ';stroke-linecap:round' }];
    }),
    NODES.map(({ id }) => {
      const [x, y] = TREE_POS[id], lit = litNodes.has(id);
      return [
        ['circle', { cx: x, cy: y, r: 9, style: `${lit ? 'fill:#f4c95d;stroke:#d9a93f' : 'fill:#efe9dd;stroke:#c9c3b8'};stroke-width:2` }],
        lit && ['circle', { cx: x, cy: y, r: 3.4, style: 'fill:#fff6dd' }],
        ['text', { x, y: y + 19, 'text-anchor': 'middle', style: `font-size:8px;font-weight:700;fill:currentColor;opacity:${lit ? '.95' : '.55'}` },
          t('tree.node.' + id)],
      ];
    })];
}

const legendRow = (sample, key) => ['div', { style: 'display:flex;align-items:center;gap:8px;margin:3px 0' },
  ['span', { style: `display:inline-block;width:26px;height:0;border-top:${sample};border-radius:2px;flex:none` }],
  ['span', {}, t('tree.legend.' + key)]];

function treeCard(report, story) {
  const skillMap = {};
  for (const info of Object.values(report.worlds)) {
    for (const s of info.skills || []) skillMap[s.id] = s;
  }
  const litNodes = litNodeSet(story);
  const stateByPath = {};
  for (const p of PATHS) stateByPath[p.index] = pathState(p, skillMap);
  const gold = Object.values(stateByPath).filter((s) => s === 'gold').length;
  return ['div', { class: 'card', style: 'text-align:center' },
    ['h3', {}, `🌿 ${t('tree.title')}`],
    ['div', { class: 'tagline', style: 'margin:4px 0 10px' }, t('tree.sub')],
    treeSvg(litNodes, stateByPath),
    ['div', { class: 'chip', style: 'margin-top:10px' }, t('tree.count', { gold, lit: litNodes.size })],
    ['div', { style: 'margin-top:10px;font-size:calc(13px * var(--text-scale));line-height:1.4;text-align:left;display:inline-block' },
      legendRow('4px solid #f4c95d', 'gold'), legendRow('3px solid #7ccf7c', 'growing'),
      legendRow('2px solid #c9c3b8', 'sleep'), legendRow('2px dashed #c9c3b8', 'dream')],
    ['div', { class: 'tagline', style: 'margin-top:10px' }, t('tree.moral')]];
}

// The Memory Grove adoption card (docs/06 §4.3), shown only once the feature is
// unlocked. `memory` is { adoptable, adopted }: wobbly-first facts the child has
// mastered and can anchor, plus the anchors they already own. Tapping a fact
// reveals its silly image story; a "Got it!" confirm saves the anchor — the small
// generation step the evidence asks for (§2.3). Re-reading an owned anchor just
// replays the story.
const factProduct = (fk) => {
  const m = /^(\d+)x(\d+)$/.exec(String(fk));
  return m ? Number(m[1]) * Number(m[2]) : '';
};

const wrap = (gap, top, ...children) =>
  ['div', { style: `display:flex;flex-wrap:wrap;gap:${gap}px;justify-content:center;margin-top:${top}px` }, ...children];

function memorySection({ adoptable = [], adopted = [], canWalk }, told) {
  return ['div', { class: 'card', style: 'text-align:center' },
    ['h3', {}, t('memory.adopt_title')],
    ['div', { class: 'tagline', style: 'margin:4px 0 6px' }, t('memory.adopt_sub')],
    adoptable.length
      ? wrap(8, 10, adoptable.map(({ factKey, wobbly }) => button(undefined, 'soft', { action: 'adopt', with: factKey },
        `${wobbly ? '✨ ' : ''}${formatFact(factKey)}`, { 'data-adopt': factKey })))
      : ['div', { class: 'tagline', style: 'margin-top:8px' }, t('memory.none')],
    ['div', { class: told ? 'card' : 'card hidden', id: 'mem-story', style: 'max-width:400px;margin:12px auto 0;text-align:center' },
      ['div', { id: 'mem-story-text', style: 'font-size:calc(15px * var(--text-scale));line-height:1.5' }, told && rich(t('memory.anchor.' + told.factKey))],
      button('mem-story-confirm', told && !told.adopt ? 'hidden' : '', 'keep', t('memory.got_it'), { style: 'margin-top:10px' })],
    adopted.length > 0 && [
      ['div', { class: 'tagline', style: 'margin-top:14px' }, t('memory.adopted_title')],
      wrap(6, 6, adopted.map(({ factKey, lociId }) => ['button', {
        class: 'chip', 'data-reread': factKey, style: 'cursor:pointer', on: { click: { action: 'reread', with: factKey } },
      }, `${LOCI_EMOJI[lociId] || '🧠'} ${formatFact(factKey)} = ${factProduct(factKey)}`]))],
    (canWalk || adopted.length > 0)
      && button('mem-open', 'soft', 'memory', `${canWalk ? '🚶' : '🧠'} ${t('memory.open_browser')}`, { style: 'margin-top:12px' })];
}

// `story` lights the Tree's nodes (optional — undefined renders a fresh tree).
// `wonder` is the next undiscovered gem_tree card (the DNA reveal, then the
// doubling branches), offered as an opt-in door exactly like the result screen:
// tap to open, or just leave — never a nag. `onWonderOpen(id)` marks it seen.
export function showGems({ report, story, wonder = null, memory = null, onWonderOpen, onAdopt, onOpenMemory, onClose }) {
  const lit = new Set(report.gems.lit), ten = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  let told = null, wondered = false, picked = null;
  // A number that is tapped shows where it comes from: for 6 × 7 the six rows of seven stay bright.
  const lies = (r, c) => picked && (r > picked[0] || c > picked[1]) ? ' far' : '';
  const top = c => ['div', { class: 'gem-cell head' + lies(1, c) }, c], side = r => ['div', { class: 'gem-cell head' + lies(r, 1) }, r];
  const cell = (r, c) => ['div', {
    class: `gem-cell${lit.has(`${r}x${c}`) ? ' lit' : ''}${lies(r, c)}${picked?.[0] === r && picked[1] === c ? ' picked' : ''}`,
    style: lit.has(`${r}x${c}`) ? `--gem:${GEMS[gemOf(r, c) - 1]};--late:${gemOf(r, c) * 60}ms` : undefined,
    on: { click: { action: 'pick', with: [r, c] } },
  }, r * c];
  // Everything but the table and the two cards a player can open stays the same while this is open.
  const gems = [
    ['style', {}, HEX_STYLE],
    closeButton(),
    heading(`🌳 ${t('gems.title')}`),
    ['div', { class: 'tagline', style: 'margin-bottom:8px' }, t('gems.sub')],
    ['div', { class: 'chip', style: 'margin-bottom:10px' }, `💎 ${t('gems.count', { n: report.gems.lit.length, total: report.gems.total })}`],
  ];
  const drawing = ['div', { innerHTML: gemTree(lit) }];
  const table = () => ['div', { class: 'card gem-card' }, drawing,
    ['div', { id: 'gem-sum', role: 'status' }, picked ? `${picked[0]} × ${picked[1]} = ${picked[0] * picked[1]}` : '👇'],
    ['div', { id: 'gem-grid' }, ['div', { class: 'gem-cell head' }, '×'], ten.map(top), ten.map(r => [side(r), ten.map(c => cell(r, c))])]];
  const secret = [
    ['div', { class: 'card', style: 'text-align:center' },
      ['h3', {}, `✨ ${t('gems.hex_title')}`],
      ['div', { id: 'hex-grid' }, hexGrid(report)],
      ['div', { class: 'tagline', style: 'margin-top:10px' }, t('gems.hex_sub')]],
  ];
  const tree = treeCard(report, story);
  const skills = ['div', { class: 'card' }, ['h3', {}, t('gems.skills')],
    Object.entries(report.worlds).map(([w, info]) => ['div', { style: 'margin-bottom:8px' },
      ['div', { style: 'font-weight:900' }, `${WORLD_EMOJI[w]} ${t('world.' + w)}`],
      info.skills.map(s => ['div', { class: 'skill-row' },
        ['div', { class: 's-name' }, t(s.nameKey)],
        ['div', { class: 's-bar' }, ['div', { class: 's-fill', style: `width:${Math.round(Math.min(1, Math.max(0, (s.rating - 400) / 600)) * 100)}%` }]],
        ['div', { class: 's-star' }, s.mastered ? '🌟' : s.n > 0 ? '🌱' : '·']])])];

  open(() => [
    gems, table(), secret,
    memory && memorySection(memory, told),
    wonder && ['div', { style: 'text-align:center;margin:10px 0' },
      button('gems-wonder', wondered ? 'soft hidden' : 'soft', 'wonder', `✨ ${t('result.wonder')}`),
      ['div', { class: wondered ? 'card' : 'card hidden', id: 'gems-wonder-card', style: 'max-width:400px;margin:10px auto;text-align:center' },
        wonderText(wonder)]],
    tree, skills,
  ], {
    close: onClose,
    memory: () => onOpenMemory?.(),
    pick([r, c]) {
      picked = picked?.[0] === r && picked[1] === c ? null : [r, c];
      audio.sfx('click');
    },
    adopt(factKey) { told = { factKey, adopt: true }; audio.sfx('sparkle'); },
    reread(factKey) { told = { factKey }; audio.sfx('click'); },
    keep() {
      audio.sfx('correct');
      memory = onAdopt(told.factKey);
      told = null;
    },
    wonder() {
      wondered = true;
      audio.sfx('correct');
      onWonderOpen?.(wonder.id);
    },
  });
}
