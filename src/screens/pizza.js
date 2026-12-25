// Olli's cutting board. All numbers are the current order or the child's
// selection. In particular the uncut pizza never gives the answer away.
import { t } from '../i18n.js';
import './pizza.css';

const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const around = (n, f, offset = 0) => repeat(n, i =>
  `<g transform="rotate(${(i + offset) * 360 / n})">${f(i)}</g>`);

const leaf = '<path fill="#146542" d="M0 5l-4-3v-6h5l4 4v5z"/><path fill="#63b936" d="M-3-4h5v2h2v5H2V1H0v-2h-3z"/>';
const tomato = '<circle r="7" fill="#aa301a"/><circle cy="-1" r="6" fill="#f84929"/><path stroke="#ffaf59" stroke-width="2" d="M-4-2h3m2 3h3M0-5v2"/>';
const cheese = '<path fill="#ed901e" d="M-6-4H6V6H-6z"/><path fill="#fff6ad" d="M-6-6H6V4H-6z"/><path fill="#ffb331" d="M-3-4h4v3h-4zM2 0h3v3H2z"/>';

const mushroom = '<path fill="#8a5a3a" d="M-3 0h6v8h-6z"/><path fill="#fff3e0" d="M-2 0h4v7h-4z"/><path fill="#7a4a30" d="M-9 1c0-7 4-10 9-10s9 3 9 10z"/><path fill="#d9a77c" d="M-7 0c0-5 3-8 7-8s7 3 7 8z"/><path fill="#fff3e0" d="M-4-4h3v2h-3zM2-5h3v2H2z"/>';
const berry = '<circle r="6" fill="#43277f"/><circle cy="-1" r="5" fill="#7a4bc2"/><path stroke="#cdb6f2" stroke-width="2" d="M-2-3h2"/>';
const art = { tomato, mushroom, cheese, berries: berry };

function leaves(n) {
  // At most five leaves per slice. Stagger two rows for easy counting.
  const positions = [[0, -37], [-13, -31], [13, -31], [-7, -18], [7, -18]];
  return repeat(n, i => `<g transform="translate(${positions[i]})">${leaf}</g>`);
}

function spoons() {
  const spoon = '<path stroke="#486878" stroke-width="9" stroke-linecap="round" d="M0 0v31"/><ellipse fill="#486878" rx="13" ry="17"/><ellipse rx="10" ry="14" fill="#ec4c30"/><path stroke="#ffac69" stroke-width="3" d="M-5-7v6"/>';
  return pie(0, null, 0, null, `<g transform="translate(-16 -10)">${spoon}</g><g transform="translate(16 -10)">${spoon}</g>`);
}

// Bare sauce until a slice has its topping, so a child sees what is still to do.
const wedges = (n, layout) => '<circle r="41" fill="#ce4021"/>' + around(n, i => {
  const a = Math.PI / n;
  return layout[i] ? `<path fill="#ffdb69" d="M0 0L${(-41 * Math.sin(a)).toFixed(2)} ${(-41 * Math.cos(a)).toFixed(2)}A41 41 0 0 1 ${(41 * Math.sin(a)).toFixed(2)} ${(-41 * Math.cos(a)).toFixed(2)}Z"/>` : '';
}, .5);

// `layout` holds the food on each slice of a pizza that a child is topping.
export function pie(cuts, topping, count, share, utensils, layout) {
  const rim = ['#155164', '#fff8dd', '#eb9640', '#ffcc67', '#ce4021', '#ffdb69'];
  const toppingArt = art[topping] || cheese;
  const food = count ? leaves(count) : topping
    ? `<g transform="translate(0 -31)">${toppingArt}</g><g transform="translate(0 -16) scale(.7)">${leaf}</g>` : '';
  return `<svg aria-hidden="true" viewBox="-58 -58 116 118">
    <circle r="56" cy="3" fill="#166676"/>
    ${rim.map((c, i) => `<circle r="${[56,54,50,48,43,40][i]}" fill="${c}"/>`).join('')}
    ${layout ? wedges(cuts, layout) : ''}
    ${around(16, () => '<path d="M-4-46h4M7-24h3" stroke="#e88930" stroke-width="2"/><path d="M-1-34h5v4h-5z" fill="#ffeb90"/>')}
    ${layout ? around(cuts, i => layout[i] ? `<g transform="translate(${cuts > 4 ? 0 : -9} -33) scale(${cuts > 4 ? .85 : 1})">${art[layout[i]]}</g><g transform="translate(${cuts > 4 ? 0 : 10} ${cuts > 4 ? -19 : -26}) scale(${cuts > 4 ? .6 : .9})">${art[layout[i]]}</g>` : '', .5)
      : utensils || around(cuts || 6, () => food, .5)}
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
