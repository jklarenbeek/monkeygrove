// Story-mode ceremonies: the line-draw reveal of "The Book of Banana Changes".
// When a world is mastered (or a remembered shore draws itself), the founding
// hexagram gains a line and the island steps toward balance. Calm and additive —
// no timers, no fail state (DESIGN.md): a quiet card the child taps through.
import { open, heading, button, closeButton, rich } from '../ui.js';
import { PET_EMOJI } from './core.js';
import { t } from '../i18n.js';
import { audio } from '../audio.js';
import { islandBloom } from '../story/engine.js';
import { storyHexagram } from './hexagram.js';
import { NARRATIVE_BEATS } from '../story/chapters.js';
import { head, shown } from './figures.js';
import { voxelSvg } from '../voxelsvg.js';
import { getCreature } from '../mesh/creatures.js';
import { reducedMotion } from '../a11y.js';

// Phase 6: a returning friend arrives as its REAL voxel self (an isometric render of
// the exact 3D model), not an emoji stand-in — and, unless reduced-motion is on, it
// walks home from the side. A gentle CSS entrance, no timers, no WebGL canvas.
const FRIEND_STYLE = `
  @keyframes story-friend-walk {
    0% { transform: translateX(-64px) scale(.88); opacity: 0; }
    62% { transform: translateX(5px) scale(1.05); opacity: 1; }
    100% { transform: translateX(0) scale(1); opacity: 1; }
  }
  #story-face { min-height: 84px; margin-top: 10px; }
  .story-friend { display: flex; justify-content: center; align-items: flex-end; height: 84px; }
  .story-friend svg { height: 80px; width: auto; filter: drop-shadow(0 4px 3px rgba(0,0,0,.18)); }
  .story-friend-walk { animation: story-friend-walk .7s cubic-bezier(.22,1,.36,1) both; }`;

// The face for a ceremony beat: a real returning friend (voxel render, walking home)
// when one comes with the line, otherwise the beat's emoji. Each step has its own
// key, so the next friend walks in and a redraw of the same step leaves it standing.
function face(ev, step) {
  const model = ev.kind === 'earned' && ev.friend && getCreature(ev.friend)?.full;
  const art = model && voxelSvg(model);
  return art ? ['div', { key: step, class: reducedMotion() ? 'story-friend' : 'story-friend story-friend-walk', innerHTML: art }]
    : ['span', { style: 'font-size:56px' }, eventFace(ev)];
}

const LABEL = 'font-size:calc(13px * var(--text-scale));letter-spacing:.04em;text-transform:uppercase;opacity:.7';

function balance({ linesDrawn }) {
  return ['div', { style: 'margin-top:14px;opacity:.9' },
    ['div', { class: 's-name', style: LABEL }, t('story.balance.label')],
    ['div', { style: 'margin:6px 0' }, [0, 1, 2, 3, 4, 5].map(i => ['span', {
      style: `display:inline-block;width:18px;height:18px;border-radius:50%;margin:0 3px;background:${i < linesDrawn ? '#7ccf7c' : 'rgba(110,84,48,.17)'}`,
    }])],
    ['div', { style: 'font-size:calc(16px * var(--text-scale));font-weight:700' }, t('story.balance.value', { n: linesDrawn })]];
}

function eventText(ev) {
  if (ev.kind === 'remembered_batch') return t('story.line.remembered_batch');
  const world = t('world.' + ev.world);
  if (ev.kind === 'remembered') return t('story.line.remembered', { world });
  const home = ev.friend ? ' ' + t('story.line.friend_home') : '';
  return t('story.line.earned', { world }) + home;
}

function eventFace(ev) {
  if (ev.kind === 'earned' && ev.friend && PET_EMOJI[ev.friend]) return PET_EMOJI[ev.friend];
  return ev.face || '✨';
}

function highlightFor(ev) {
  if (ev.kind === 'remembered_batch') return ev.lineIndices || [];
  return ev.lineIndex != null ? [ev.lineIndex] : [];
}

const NO_LINES = { lines: [false, false, false, false, false, false] };

// One quiet card with the hexagram, a face, the words and a button to go on.
const page = (hexagram, faceProps, face, text, more, next) => [
  ['div', { style: 'flex:1' }],
  ['div', { class: 'card', style: 'text-align:center;max-width:420px;margin:0 auto' },
    ['div', { id: 'story-hex', innerHTML: hexagram }],
    ['div', { id: 'story-face', ...faceProps }, face],
    ['div', { id: 'story-text', style: 'font-weight:700;line-height:1.45;min-height:58px' }, rich(text)],
    more],
  button('story-next', 'green', 'next', next),
  ['div', { style: 'flex:2' }],
];

// Play a sequence of line-draw ceremony events (from story/chapters lineCeremonies),
// then onDone. `ctx.story` is the already-updated story state (lines latched).
export function showLineCeremony(events, ctx, onDone) {
  const list = Array.isArray(events) ? events.filter(Boolean) : [];
  if (!list.length) { onDone?.(); return; }
  const story = ctx?.story || NO_LINES;
  const bloom = islandBloom(story);
  let step = 0;
  open(() => {
    const at = Math.min(step, list.length - 1), ev = list[at];
    return [['style', {}, FRIEND_STYLE], page(storyHexagram(story, highlightFor(ev)), {}, face(ev, at),
      step > at && bloom.complete ? t('story.complete') : eventText(ev),
      ['div', { id: 'story-balance' }, balance(bloom)],
      at && at === list.length - 1 && bloom.complete ? `☯️ ${t('ui.ok')}` : t('ui.ok') + ' →')];
  }, {
    next() {
      audio.sfx('correct');
      if (++step >= list.length) onDone?.();
    },
  });
}

// A narrative beat (the Four-Directions reveal, the Crab King sighting, the Gray
// Echo intro, the finale): a few prose pages with the founding hexagram. Line
// beats show their line freshly drawn (the caller latches it first); lineIndex
// null highlights nothing; shadow beats render the island's echo instead.
export function showStoryBeat(beatKey, ctx, onDone) {
  const beat = NARRATIVE_BEATS[beatKey];
  if (!beat) { onDone?.(); return; }
  const { pages, faces = [], lineIndex, shadow } = beat;
  const hexagram = storyHexagram(ctx?.story || NO_LINES, lineIndex != null ? [lineIndex] : [], { shadow: !!shadow });
  let step = 0;
  open(() => {
    const at = Math.min(step, pages.length - 1);
    const who = faces[at] || '✨', art = head(who);
    return page(hexagram, { style: 'font-size:56px;margin-top:10px' }, art ? shown(art) : who, t(pages[at]), null, t('ui.ok') + ' →');
  }, {
    next() {
      audio.sfx('click');
      if (++step >= pages.length) onDone?.();
    },
  });
}

// The Balance Dial (the Altar of Balance) — the deep reading the hybrid bloom
// reserves for here. Shows the founding hexagram, a needle that seeks the MIDDLE
// (balanced, not maxed — the anti-perfectionism moral), and the lines-returned
// count. Child-safe throughout (no yijing/hexagram words).
export function showAltar({ story, onClose }) {
  const bloom = islandBloom(story);
  const balancePct = Math.round(bloom.balance * 100); // 0..50 in this game's model
  const inBalance = bloom.complete || bloom.balance === 0.5;
  const mark = style => ['div', { style: 'position:absolute;' + style }];
  open(() => [
    closeButton(),
    heading(`☯️ ${t('altar.title')}`),
    ['div', { class: 'tagline', style: 'margin-bottom:10px' }, t('altar.sub')],
    ['div', { class: 'card', style: 'text-align:center' },
      ['div', { style: 'display:contents', innerHTML: storyHexagram(story) }],
      ['div', { style: 'margin-top:16px' },
        ['div', { class: 's-name', style: LABEL }, t('altar.balance')],
        ['div', { style: 'position:relative;height:18px;border-radius:9px;background:linear-gradient(90deg,#6e543024,#bfe5b8 50%,#6e543024);margin:8px 0' },
          mark('left:calc(50% - 14px);top:-3px;width:28px;height:24px;border-radius:8px;background:rgba(124,207,124,.25)'),
          mark('left:50%;top:-5px;bottom:-5px;width:2px;background:rgba(124,207,124,.8)'),
          mark(`left:calc(${balancePct}% - 7px);top:-4px;width:14px;height:26px;border-radius:7px;background:#f4c95d;transition:left .5s ease`)],
        ['div', { style: 'font-size:calc(16px * var(--text-scale));font-weight:800;min-height:22px' }, inBalance && t('altar.in_balance')]],
      balance(bloom),
      ['div', { style: 'margin-top:14px;font-size:calc(14px * var(--text-scale));line-height:1.4;color:var(--ink-soft)' }, rich(t(bloom.complete ? 'altar.complete' : 'altar.goal'))],
      ['div', { style: 'margin-top:10px;font-size:calc(13px * var(--text-scale));line-height:1.4;opacity:.75' }, rich(t('altar.tip'))]],
  ], { close: onClose });
}
