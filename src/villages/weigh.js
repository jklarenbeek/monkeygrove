// Rin's scales. Put weights on until the scales are level, then work out the price.
// The carrots come from Tuk's farm (src/farm) as long as there are boxes on the shelf.
// Amounts are grams and prices are integer cents. No explorer's own coins are touched.
import { Rng } from '../rng.js';
import { spread } from '../math/spread.js';
import { dealRound } from '../math/trail.js';
import { mathText, t } from '../i18n.js';
import { money } from '../screens/business-labels.js';
import { audio } from '../audio.js';

const line = (en, nl) => ({ en, nl });
export const weighLines = {
  weigh: line('Scales', 'Weegschaal'),
  weighAsk: line('Dot wants {n} of carrots. Put weights on until the scales are level.', 'Dot wil {n} wortels. Leg gewichten neer tot de weegschaal recht staat.'),
  weighNow: line('Weights: {n}', 'Gewichten: {n}'),
  weighLess: line('Too heavy! Take a weight off.', 'Te zwaar! Haal een gewicht weg.'),
  weighMore: line('Still too light. Try {n}.', 'Nog te licht. Probeer {n}.'),
  weighLevel: line('Level! Go to the till.', 'De weegschaal staat recht! Ga naar de kassa.'),
  weighPay: line('1 kg costs {price}. How much do {n} cost?', '1 kg kost {price}. Hoeveel kosten {n}?'),
  weighHalf: line('Half a kilo is 500 g. That costs {half}.', 'Een halve kilo is 500 g. Dat kost {half}.'),
  weighKilo: line('Count {price} for every kilo.', 'Tel {price} voor elke kilo.'),
  weighDone: line('{n} of carrots for {cost}. Level and paid!', '{n} wortels voor {cost}. Precies gewogen en betaald!'),
  weighHome: line('Carrots from Tuk’s farm! Boxes on the shelf: {n}', 'Wortels van de boerderij van Tuk! Kisten op de plank: {n}'),
  weighGrow: line('The shelf is empty. Tuk can grow new carrots.', 'De plank is leeg. Bij Tuk groeien nieuwe wortels.'),
};

const nbsp = '\u00a0';
const sets = [[2000, 1000, 500], [1000, 500, 250], [500, 200, 100, 50]];
// Kilos and grams next to each other, so nobody has to read a decimal number here.
export const weightText = g => [g >= 1000 && Math.floor(g / 1000) + ' kg', (g % 1000 || g < 1000) && g % 1000 + ' g']
  .filter(Boolean).map(mathText).join(' ').replaceAll(' ', nbsp);

export function weighRound(profile, base) {
  return dealRound(profile, 'weigh', 0, base, (level, turn) => {
    const rng = new Rng(`weigh:${level}:${turn}`);
    const goal = level === 0 ? 1000 * rng.int(2, 6) : level === 1 ? 250 * rng.pick([3, 5, 6, 7, 9, 10]) : 50 * rng.pick([13, 15, 17, 19, 23, 27, 31]);
    const price = level === 0 ? rng.pick([100, 200]) : level === 1 ? rng.pick([200, 400]) : rng.pick([200, 300, 400]);
    const answer = goal * price / 1000, step = level === 0 ? price : level === 1 ? price / 4 : price / 10;
    const options = spread(rng, answer, { step, least: 1 });
    return { level, goal, price, answer, options, weights: level ? sets[level] : sets[0].slice(0, 2), on: [], count: [], weighed: false, home: (profile.farm?.shelf || 0) > 0 };
  }, b => [b.goal, b.price]);
}
export const onScales = b => b.on.reduce((sum, i) => sum + b.weights[i], 0);

// The next useful move, for the hint: the largest weight that still fits.
export function weighMove(b) {
  const left = b.goal - onScales(b);
  if (left < 0) return 'undo';
  if (!left) return 'check';
  return 'pick' + b.weights.findIndex(w => w <= left);
}

export function weighAction(v, action) {
  const b = v.basket, i = Number(action.at(-1));
  if (v.mode === 'receipt' || v.attempt.finished) return;
  v.missed = false;
  if (action === 'help') {
    v.attempt.helped = true;
    v.help = !v.help;
  } else if (b.weighed) {
    if (!action.startsWith('pick')) return;
    if (b.options[i] === b.answer) return v.saveWin('weigh');
    v.missed = v.attempt.helped = true;
    audio.sfx('click');
  } else if (action === 'undo') {
    b.on.pop();
    audio.sfx('drop');
  } else if (action === 'check') {
    if (onScales(b) === b.goal) {
      b.weighed = true;
      v.help = false;
      audio.sfx('sparkle');
    } else {
      v.missed = v.attempt.helped = true;
      audio.sfx('click');
    }
  } else if (action.startsWith('pick') && b.weights[i] && b.on.length < 12) {
    b.on.push(i);
    v.help = false;
    audio.sfx('drop', { pitch: .8 + i * .12 });
  }
  v.refresh();
}

export function weighPanel(v, { nav, prompt, button }) {
  const { say, basket: b } = v, goal = weightText(b.goal), help = v.help || v.missed;
  const done = v.mode === 'receipt', shelf = v.profile.farm?.shelf || 0;
  const top = text => nav(v, say(done ? 'receipt' : 'weigh'), 'back', done ? 'home' : 'help') + prompt(v, text, '🦊');
  if (done) return {
    top: top(say('weighDone', { n: goal, cost: money(b.answer) })),
    note: shelf ? say('weighHome', { n: shelf }) : say('weighGrow'),
    actions: button('shops', say('shops')) + (shelf ? '' : button('farm', '🚜 ' + t('farm.title'))) + button('weigh', say('again')),
  };
  if (b.weighed) return {
    top: top(say('weighPay', { price: money(b.price), n: goal })),
    note: !help ? '' : b.level ? say('weighHalf', { half: money(b.price / 2) }) : say('weighKilo', { price: money(b.price) }),
    actions: b.options.map((n, i) => button('pick' + i, money(n))).join(''),
  };
  const move = weighMove(b), now = onScales(b);
  const mark = id => `class="${help && id === move ? 'v-mark' : ''}"`;
  const hint = move === 'undo' ? say('weighLess') : move === 'check' ? say('weighLevel') : say('weighMore', { n: weightText(b.weights[Number(move.at(-1))]) });
  return {
    top: top(say('weighAsk', { n: goal })),
    note: help ? hint : say('weighNow', { n: weightText(now) }) + (b.home && !now ? ' · ' + say('weighHome', { n: shelf }) : ''),
    actions: `<div class="v-row">${b.weights.map((w, i) => button('pick' + i, weightText(w), '+ ' + weightText(w), mark('pick' + i))).join('')}</div><div class="v-tweaks">`
      + button('undo', say('undoJob'), '↶ ' + say('undoJob'), mark('undo') + (b.on.length ? '' : ' disabled'))
      + button('check', say('till'), say('till') + ' ›', mark('check')) + '</div>',
  };
}
