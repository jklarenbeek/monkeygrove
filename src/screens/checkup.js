// Mimi's Check overlay (docs/05-mimi-check.md §3): the child-invocable adaptive
// placement probe. Presentational only — main.js owns the flow and the state
// machine (curriculum/checkup.js); this module renders one page at a time and
// reports what the child did, with per-item response times measured here.
//
// Child-facing rules (docs/05 §3.8): never the words test/toets/score, no
// visible timer, no right/wrong tally — a filling notebook row is the only
// progress, every answer gets the same warm nod, and stopping is always a
// visible, shame-free button.
import { open, heading, button, numpad, press } from '../ui.js';
import { say } from '../atlas/paper.js';
import { flash } from './core.js';
import { writtenPrompt } from './written-prompt.js';
import { yearLabel } from './school.js';
import { mathText, t } from '../i18n.js';

const GROEP_ICONS = ['🌱', '🌼', '🐣', '🪁', '🛶', '🌿', '🪶', '🌳'];
const PRAISE_KEYS = ['checkup.praise_1', 'checkup.praise_2', 'checkup.praise_3', 'checkup.praise_4'];

const line = (text, style) => ['div', { class: 'tagline', style }, text];
const task = text => ['div', { class: 'placement-task' }, text];

export function showCheckup({ packId, onSkip = null, onStop = null } = {}) {
  let finished = false;
  let praiseI = 0;

  const finish = (fn) => {
    if (finished) return;
    finished = true;
    fn?.();
  };
  const once = (fn) => {
    let used = false;
    return (...args) => {
      if (used || finished) return;
      used = true;
      fn?.(...args);
    };
  };

  // One page: the title, a card and the way out that fits the page. `card` is called
  // for every draw, `off` then says that the page waits for the next one.
  const page = (card, actions, { skip = false, stop = false, off = () => false } = {}) => open(() => [
    ['div', { style: 'flex:1' }],
    heading(t('checkup.title')),
    line(t('checkup.body')),
    ['div', { class: 'card placement-card' }, card()],
    ['div', { class: 'menu-row' },
      skip && button('checkup-skip', 'soft', 'skip', t('checkup.skip')),
      stop && button('checkup-stop', 'soft', 'stop', t('checkup.stop'), { disabled: off() })],
    ['div', { style: 'flex:2' }],
  ], { ...actions, skip: () => finish(onSkip), stop: () => finish(onStop) }, { className: 'mimi-check' });

  // A completed check also offers a direct path to the earned seed.
  const closing = (face, name, icon, onPlay, receipt, plant) => page(() => [
    ['div', { style: 'font-size:56px' }, face],
    task(t(`checkup.${name}_title`)),
    line(t(`checkup.${name}_body`), 'margin-bottom:12px'),
    receipt && ['div', { class: 'placement-step', role: 'status' }, receipt],
    button(`checkup-${name}-play`, 'green', 'play', `${t(`checkup.${name}_play`)} ${icon}`),
    plant && button('checkup-plant', 'soft', 'plant', '🌱 ' + t('result.plant')),
  ], { play: () => finish(onPlay), plant: () => finish(plant) });

  return {
    // "Welke groep zit je in?" — the one question worth asking (docs/05 §3.2).
    askGroep({ onPick }) {
      if (finished) return;
      const year = (value, icon, label, named) => ['button', {
        class: 'tile pressable checkup-groep', 'data-groep': value, 'aria-label': named && label,
        on: { click: { action: 'pick', with: named ? value : null } },
      }, ['div', { class: 't-icon' }, icon], ['div', { class: 't-name' }, label]];
      page(() => [task(t('math.prompt')), ['div', { class: 'tile-grid checkup-groep-grid' },
        GROEP_ICONS.map((icon, i) => year(i + 1, icon, yearLabel({ packId }, i + 1), true)),
        year('none', '✨', t('checkup.groep_unknown'))]], { pick: once(onPick) }, { skip: true });
    },

    // Birthday keeps the age floor growing over the years — optional, one tap out.
    askBirthday({ onPick }) {
      if (finished) return;
      birthdayPage(page, once(onPick));
    },

    // Groep 1-2 / young ones are never probed (docs/05 §2.5) — Mimi just plays.
    showKleuter(onPlay) {
      if (!finished) closing('🐒', 'kleuter', '🌱', onPlay);
    },

    // One probe item. Integer answers get a numpad (constructed response — no
    // 25% guess floor corrupting the low end, docs/05 §2.2); everything else
    // falls back to the choice tiles. Response time is measured from render.
    presentItem(problem, { count = 0 } = {}, onAnswered) {
      if (finished) return;
      const answered = once(onAnswered);
      const instruction = problem?.prompt?.key ? writtenPrompt(problem) : t('placement.answer');
      const choices = Array.isArray(problem?.choices) ? problem.choices : [];
      const whole = Number.isInteger(problem?.answer) && problem.answer >= 0;
      let typed = '', given = false;
      // The misconception tag of the distractor the child picked — the check's most
      // valuable diagnostic byproduct (docs/05 §3.6.3). Null when untagged.
      const answer = (value, plain) => {
        const correct = plain === String(problem.answer);
        given = true;
        flash(t(PRAISE_KEYS[praiseI++ % PRAISE_KEYS.length]));
        answered({
          value, correct, ms: performance.now() - startedAt,
          tag: correct ? 'correct' : choices.find(c => String(c.value) === plain)?.tag || null,
        });
      };
      const off = () => given;
      page(() => [
        ['div', { class: 'checkup-notebook', role: 'img', 'aria-label': t('checkup.notebook', { n: count }) },
          '❀'.repeat(Math.min(16, count)), ['span', { class: 'checkup-now' }, '✿']],
        task(instruction),
        ['div', { class: 'placement-eq' }, equation(problem?.equation || '')],
        whole ? numpad('np-val', typed, given) : ['div', { class: 'tile-grid' }, choices.map(({ value }) => ['button', {
          class: 'tile pressable warmup-choice', 'data-value': value, 'aria-label': `${instruction} ${mathText(value)}`,
          disabled: given, on: { click: { action: 'choose', with: String(value) } },
        }, ['div', { class: 't-icon' }, '✨'], ['div', { class: 't-name' }, equation(String(value))], ['div', { class: 't-price' }, t('placement.answer')]])],
      ], {
        key(key) {
          if (key !== 'ok') typed = press(typed, key, 7); // big_numbers reaches 7 digits
          else if (typed) answer(typed, String(Number(typed)));
        },
        choose: value => answer(value, value),
      }, { stop: !!onStop, off });
      const startedAt = performance.now();
    },

    // Close on a win: the result is a story, the reward is for finishing
    // (identical whatever the frontier — docs/05 §3.8).
    showDone({ retry, receipt, plant, worldEmoji = '🌴' }, onPlay) {
      if (finished) return;
      if (retry) {
        page(() => [
          ['p', { role: 'alert' }, t('garden.reward_error')],
          button('checkup-retry', 'green', 'retry', '↻ ' + t('result.retry')),
          button('checkup-leave', 'soft', 'leave', t('checkup.stop')),
        ], { retry: once(retry), leave: () => finish(onPlay) });
      } else {
        closing(worldEmoji, 'done', '🎉', onPlay, receipt, plant);
      }
      document.getElementById(retry ? 'checkup-retry' : 'checkup-done-play')?.focus();
    },
  };
}

function birthdayPage(page, pick) {
  const today = new Date();
  const root = page(() => [
    task(t('checkup.bday_title')),
    line(t('checkup.bday_body'), 'margin-bottom:12px'),
    ['input', {
      type: 'date', id: 'checkup-bday', class: 'wizard-input',
      min: `${today.getFullYear() - 14}-01-01`, max: today.toISOString().slice(0, 10),
    }],
    ['div', { class: 'menu-row', style: 'margin-top:14px' },
      button('checkup-bday-later', 'soft', 'later', t('checkup.bday_later')),
      button('checkup-bday-ok', 'green', 'ok', t('ui.ok'))],
  ], {
    later: () => pick(null),
    ok() {
      const date = root.querySelector('#checkup-bday').value;
      pick(/^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null);
    },
  })();
}

export function showChangedCheck() {
  open(() => [
    ['p', { class: 'card', role: 'alert' }, say('Het spel is ergens anders veranderd.', 'The game changed elsewhere.')],
    button('checkup-reload', 'green', 'reload', t('ui.reload_game')),
  ], { reload: () => location.reload() });
}

// The sum, with every a/b as a stacked fraction and ? as an empty place.
function equation(text) {
  return [null, ...mathText(text).split(/(\d+\s*\/\s*\d+|\?)/).map((part, i) => {
    if (i % 2 === 0) return part;
    if (part === '?') return ['span', { class: 'slot' }, part];
    const [n, d] = part.split('/');
    return ['span', { class: 'frac' }, ['span', { class: 'n' }, n.trim()], ['span', { class: 'd' }, d.trim()]];
  })];
}
