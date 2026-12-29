// Memory Grove overlays (docs/06 §4.4/§4.6): the walk step card (a numpad question
// at each landmark on a skip-counting route) and the anchor browser (review adopted
// anchors, swap a landmark, start a memory walk). The numpad reuses the checkup's
// constructed-response styling (.checkup-numpad / .placement-card) so it feels of a
// piece with Mimi's Check, without any new CSS.
import { open, heading, button, closeButton, numpad, press } from '../ui.js';
import { t } from '../i18n.js';
import { audio } from '../audio.js';
import { ALWAYS_LOCI, LOCI_EMOJI, formatFact } from '../memory/data.js';
import { walkArt } from './walk-art.js';

const factProduct = (fk) => {
  const m = /^(\d+)x(\d+)$/.exec(String(fk));
  return m ? Number(m[1]) * Number(m[2]) : '';
};

const lociLabel = (id) => `${LOCI_EMOJI[id] || '🧠'} ${t('memory.loci.' + id)}`;

// ---------- questions with a number pad ----------

// `submit` returns false on a wrong answer → clear and let them try again.
function ask({ above, art, task, question, exit, submit, onExit }) {
  let typed = '', retry = false;
  open(() => [['div', { class: 'card placement-card' },
    ['div', { class: 'tagline', role: 'status' }, retry ? t('stage.almost') : above],
    art && ['div', { innerHTML: art }],
    ['div', { class: 'placement-task' }, task],
    ['div', { class: 'placement-eq' }, question],
    numpad('mem-np-val', typed),
    button(exit, 'soft', 'exit', t('memory.walk_exit'), { style: 'margin-top:10px' })]], {
    key(key) {
      if (key !== 'ok') typed = press(typed, key, 4);
      else if (typed && submit(typed) === false) { typed = ''; retry = true; }
    },
    exit: () => onExit?.(),
  }, { className: 'mem-panel' });
}

// One stop on a skip-counting walk. The eq shows the running count so far
// (·, then the previous number → ?), so the child skip-counts forward at the
// landmark. `onSubmit(value)` returns true to advance, false to retry.
export function showWalkStep({ step, index, total, lociId, places, onSubmit, onExit }) {
  ask({
    art: places && walkArt(step, places, index),
    above: t('memory.walk_progress', { n: index + 1, total }),
    task: `${LOCI_EMOJI[lociId] || '🧠'} ${t('memory.walk_prompt', { step })}`,
    question: index === 0 ? t('memory.walk_first', { step }) : `${step * index} + ${step} = ?`,
    exit: 'mem-walk-exit', submit: value => onSubmit?.(value), onExit,
  });
}

// One question of the opt-in pre/post recall probe (§7) — a bare fact, numpad
// answer, no right/wrong pressure (every answer is recorded and we move on, the
// checkup's warm-nod contract).
export function showProbeItem({ index, total, a, b, onSubmit, onExit }) {
  ask({
    above: t('memory.probe_progress', { n: index + 1, total }),
    task: t('memory.probe_prompt'),
    question: `${a} × ${b} = ?`,
    exit: 'mem-probe-exit', submit: (value) => { onSubmit?.(value); }, onExit,
  });
}

// ---------- closing cards ----------

const done = (face, id, { onClose, prize, onGarden, onContinue }, ...lines) => open(() => [['div', { class: 'card placement-card' },
  face && ['div', { style: 'font-size:40px' }, face], lines,
  prize && ['div', { class: 'placement-task', id: 'mem-prize' }, prize.split(' · ').map(item => ['div', {}, item])],
  onGarden && button('mem-garden', 'green', 'garden', '🌱 ' + t('result.plant')),
  onContinue && button('mem-more', 'soft', 'more', '🧠 ' + t('memory.title')),
  button(id, 'soft', 'home', `🏝️ ${t('result.home')}`)]], {
  home: () => onClose?.(), garden: onGarden, more: onContinue,
}, { className: 'mem-panel mem-done' });

// The end-of-walk card: how many stops were right, and the shareable challenge
// code (docs/06 §5) — a friend who enters it walks the identical skip-count.
export function showWalkDone({ correct, total, code, bananas, points, step, places, ...actions }) {
  done(places ? '' : '🌳', 'mem-walk-home', actions,
    places && ['div', { class: 'mem-path', innerHTML: walkArt(step, places) }],
    ['div', { class: 'placement-task' }, t('memory.walk_done', { n: correct, total })],
    bananas && ['div', { class: 'placement-task' }, `🍌 +${bananas} · 🥚 +${points}`],
    code && [
      ['div', { class: 'tagline', style: 'margin-top:8px' }, t('memory.code_share')],
      ['div', { class: 'placement-step', style: 'font-size:26px;letter-spacing:2px' }, code]]);
}

export function showProbeDone({ n, ok, phase, ...actions }) {
  done('✨', 'mem-probe-home', actions,
    ['div', { class: 'placement-task' }, t('memory.probe_done')],
    ['div', { class: 'tagline', style: 'margin-top:6px' }, t(phase === 'pre' ? 'memory.probe_pre' : 'memory.probe_post', { ok, n })]);
}

// ---------- the anchor browser (§4.6) ----------

const CODE_STYLE = 'font-family:inherit;font-size:calc(16px * var(--text-scale));font-weight:800;padding:8px 12px;border-radius:12px;border:3px solid var(--cream-2);pointer-events:auto;user-select:text;width:120px;text-transform:uppercase';
const tagline = (margin, text) => ['div', { class: 'tagline', style: 'margin:' + margin }, text];

// Review adopted anchors, swap the landmark an image lives on, and start a memory
// walk. `anchors` are {factKey, lociId}; `loci` the landmarks to choose among;
// `walkSteps` the skip-counts unlocked at the child's grade.
export function showMemory({ anchors = [], loci = [], walkSteps = [], probe = false, onSwap, onStartWalk, onPlayCode, onProbe, onClose }) {
  const at = Object.fromEntries(anchors.map(a => [a.factKey, a.lociId]));
  open(() => [
    closeButton(),
    heading(`🧠 ${t('memory.title')}`),
    ['div', { class: 'tagline', style: 'margin-bottom:10px' }, t('memory.browser_sub')],
    // Before the first walk is open the stones are empty.
    ['div', { class: 'mem-path', innerHTML: walkArt(walkSteps[0], ALWAYS_LOCI, walkSteps.length ? undefined : -1) }],
    walkSteps.length > 0 && ['div', { class: 'card', style: 'text-align:center' },
      heading(`🚶 ${t('memory.walk_title')}`, 'h3'),
      tagline('4px 0 10px', t('memory.walk_sub')),
      ['div', { style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center' },
        walkSteps.map(step => button(undefined, 'green', { action: 'walk', with: step }, '+' + step, { 'data-walk': step, 'aria-label': t('memory.walk_step', { step }) }))],
      tagline('12px 0 6px', t('memory.code_play_sub')),
      ['div', { class: 'menu-row', style: 'justify-content:center;gap:8px' },
        ['input', { id: 'mem-code-in', placeholder: 'MW7-5', maxlength: 8, style: CODE_STYLE }],
        button('mem-code-play', 'soft', 'code', `▶️ ${t('memory.code_play')}`)]],
    probe && ['div', { class: 'card', style: 'text-align:center' },
      ['h3', {}, `✨ ${t('memory.probe_title')}`],
      tagline('4px 0 10px', t('memory.probe_sub')),
      button('mem-probe', 'soft', 'probe', t('memory.probe_start'))],
    ['div', { class: 'card' },
      ['h3', {}, t('memory.adopted_title')],
      tagline('2px 0 8px', t('memory.swap_hint')),
      anchors.length ? anchors.map(({ factKey }) => ['div', { class: 'skill-row', style: 'align-items:center;gap:8px' },
        ['div', { class: 's-name' }, `${formatFact(factKey)} = ${factProduct(factKey)}`],
        ['select', {
          'data-swap': factKey, 'aria-label': t('memory.swap_label', { fact: formatFact(factKey) }),
          value: loci.includes(at[factKey]) ? at[factKey] : loci[0],
          on: { change: { action: 'swap', with: factKey } },
        }, loci.map(id => ['option', { value: id }, lociLabel(id)])]])
        : ['div', { class: 'tagline' }, t('memory.none')]],
  ], {
    close: onClose,
    swap(factKey, event) {
      audio.sfx('click');
      at[factKey] = event.currentTarget.value;
      onSwap?.(factKey, at[factKey]);
    },
    walk(step) { audio.sfx('click'); onStartWalk?.(step); },
    code(_, event) { audio.sfx('click'); onPlayCode?.(event.currentTarget.previousElementSibling.value); },
    probe() { audio.sfx('click'); onProbe?.(); },
  }, { className: 'mem-panel' });
}
