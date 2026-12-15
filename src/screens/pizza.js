import { localSpeech } from '../locales.js';
// Olli's cutting board. All numbers are the current order or the child's
// selection. In particular the uncut pizza never gives the answer away.
import { t } from '../i18n.js';
import { settings } from '../state.js';
import './pizza.css';

const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const around = (n, f, offset = 0) => repeat(n, i =>
  `<g transform="rotate(${(i + offset) * 360 / n})">${f(i)}</g>`);

const leaf = '<path fill="#146542" d="M0 5l-4-3v-6h5l4 4v5z"/><path fill="#63b936" d="M-3-4h5v2h2v5H2V1H0v-2h-3z"/>';
const tomato = '<circle r="7" fill="#aa301a"/><circle cy="-1" r="6" fill="#f84929"/><path stroke="#ffaf59" stroke-width="2" d="M-4-2h3m2 3h3M0-5v2"/>';
const cheese = '<path fill="#ed901e" d="M-6-4H6V6H-6z"/><path fill="#fff6ad" d="M-6-6H6V4H-6z"/><path fill="#ffb331" d="M-3-4h4v3h-4zM2 0h3v3H2z"/>';

function leaves(n) {
  // At most five leaves per slice. Stagger two rows for easy counting.
  const positions = [[0, -37], [-13, -31], [13, -31], [-7, -18], [7, -18]];
  return repeat(n, i => `<g transform="translate(${positions[i]})">${leaf}</g>`);
}

function spoons() {
  const spoon = '<path stroke="#486878" stroke-width="9" stroke-linecap="round" d="M0 0v31"/><ellipse fill="#486878" rx="13" ry="17"/><ellipse rx="10" ry="14" fill="#ec4c30"/><path stroke="#ffac69" stroke-width="3" d="M-5-7v6"/>';
  return pie(0, null, 0, null, `<g transform="translate(-16 -10)">${spoon}</g><g transform="translate(16 -10)">${spoon}</g>`);
}

function pie(cuts, topping, count, share, utensils) {
  const rim = ['#155164', '#fff8dd', '#eb9640', '#ffcc67', '#ce4021', '#ffdb69'];
  const toppingArt = topping === 'tomato' ? tomato : cheese;
  const food = count ? leaves(count) : topping
    ? `<g transform="translate(0 -31)">${toppingArt}</g><g transform="translate(0 -16) scale(.7)">${leaf}</g>` : '';
  return `<svg aria-hidden="true" viewBox="-58 -58 116 118">
    <circle r="56" cy="3" fill="#166676"/>
    ${rim.map((c, i) => `<circle r="${[56,54,50,48,43,40][i]}" fill="${c}"/>`).join('')}
    ${around(16, () => '<path d="M-4-46h4M7-24h3" stroke="#e88930" stroke-width="2"/><path d="M-1-34h5v4h-5z" fill="#ffeb90"/>')}
    ${utensils || around(cuts || 6, () => food, .5)}
    ${share == null ? '' : around(8, i => i < share ? '' : '<path d="M0 0V-50A50 50 0 0 1 35.36-35.36Z" fill="#153d55" opacity=".72"/>')}
    ${around(cuts, () => '<path d="M0 0V-51" stroke="#703724" stroke-width="1.8"/>')}
  </svg>`;
}

export function pizzaDish(order) {
  const task = order.tasks.find(x => x.kind === 'prep');
  const topping = order.recipeId === 'tomato_pizza' ? 'tomato' : 'cheese';
  return pie(task?.businessDone ? task.expected.slices || task.expected.trays || 0 : 0, topping);
}

export function pizzaPrep({ mode, expected: e }) {
  const say = (key, vars) => t('pizza.' + key, vars);
  if (mode === 'portion_halves_quarters') {
    const food = t('business.ingredient.' + e.topping).toLowerCase();
    return {
      cut: true, prompt: say('cut', { n: e.slices, food }),
      hint: a => a.slices === e.slices ? say('top', { food }) : say('cuts'),
      draw: a => pie(a.slices, a.topping),
    };
  }
  if (mode === 'repeated_addition_orders') return {
    prompt: say('count', { n: e.trays, k: e.perTray }),
    hint: () => say('add', { sum: Array(e.trays).fill(e.perTray).join(' + ') }),
    draw: () => pie(e.trays, null, e.perTray),
  };
  if (mode === 'fraction_of_quantity_recipe') {
    const part = say(e.denominator === 2 ? 'half' : e.numerator === 3 ? 'three' : 'quarter');
    return {
      prompt: say('share', { part, n: e.of }),
      hint: () => say('group', { num: e.numerator, den: e.denominator }),
      draw: a => repeat(e.of / 8, i => pie(8, 'tomato', 0, a.amount == null ? null : a.amount - i * 8)),
    };
  }
  if (mode === 'recipe_measure_whole' && e.ingredient === 'sauce') return {
    prompt: say('measure', { order: e.amount === 2 ? say('one') : say('many', { n: e.amount / 2 }) }),
    hint: () => say('measureTip'),
    draw: () => repeat(e.amount / 2, spoons),
  };
  if (mode === 'scale_recipe') return { prompt: say('scale', { n: e.factor }), hint: () => say('scaleTip', { n: e.factor }) };
}

// Reads an order aloud, only with a voice that is on this device and speaks the
// player's language. Without one there is nothing to offer.
export function reader() {
  const speech = window.speechSynthesis;
  const voice = localSpeech(speech?.getVoices() || [], settings().lang || 'en');
  if (!voice) return null;
  let speaking = null;
  const stop = () => { if (speaking) speech.cancel(); };
  return {
    stop,
    read(text) {
      stop();
      const line = new SpeechSynthesisUtterance(text);
      line.voice = voice;
      line.lang = voice.lang;
      line.rate = .88;
      speaking = line;
      line.onend = () => { if (speaking === line) speaking = null; };
      speech.speak(line);
    },
  };
}
