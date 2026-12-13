import { audio } from '../audio.js';
import { t } from '../i18n.js';
import { money } from '../screens/business-labels.js';
import { shoppingRound, goods, pack, adjustment } from './groceries.js';

export const shopModes = ['shops', 'basket', 'till', 'receipt'];

export function shopAction(v, action) {
  v.stopVoice();
  const b = v.basket;
  if (action === 'back') {
    if (v.mode === 'till') return v.show('basket');
    return v.show(v.mode === 'shops' ? 'map' : 'shops');
  }
  if (action === 'shops') return v.show('shops');
  if (action === 'bakery' || action === 'pizzeria') {
    return v.game.switchTo('business', { buildId: action, fromVillage: true });
  }
  if (action === 'supermarket' || action === 'again') {
    const { value, attempt } = shoppingRound(v.profile, v.post.level);
    v.attempt = attempt;
    v.basket = value;
    return v.show('basket');
  }
  if (!b || v.mode === 'receipt') return;
  if (action === 'help') {
    v.attempt.helped = true;
    v.help = !v.help;
    v.missed = false;
  } else if (v.mode === 'basket' && action !== 'check') {
    pack(b, action);
    v.missed = false;
    audio.sfx('drop');
  } else if (v.mode === 'basket' && adjustment(b).action === 'check') {
    audio.sfx('sparkle');
    return v.show('till');
  } else if (v.mode === 'till' && action.startsWith('pick') && b.options[Number(action.at(-1))] === b.answer) {
    v.finish();
    audio.sfx('coin');
    return v.show('receipt');
  } else {
    v.missed = v.attempt.helped = true;
    audio.sfx('click');
  }
  v.refresh();
}

export function shopPanel(v, { nav, prompt, button, iconButton }) {
  const { say, basket: b, mode } = v;
  if (mode === 'shops') {
    return {
      top: nav(v, say('shops'), 'explore', 'level') + prompt(v, say('shopStreet'), '🦊'),
      note: v.now.weather !== 'clear' ? t('chatter.' + v.now.weather) : '',
      actions: iconButton('supermarket', '🛒', say('supermarket'))
        + iconButton('bakery', '🥐', t('business.zone.bakery'))
        + iconButton('pizzeria', '🍕', t('business.zone.pizzeria')),
    };
  }
  const lines = b.need.flatMap((n, i) => n ? [{ n, i, price: b.prices[i] }] : []);
  const header = (text) => nav(v, say(mode === 'basket' ? 'supermarket' : mode), 'back', mode === 'receipt' ? 'home' : 'help')
    + prompt(v, text, '🦊');
  const help = v.help || v.missed;
  if (mode === 'basket') {
    const list = lines.map(({ n, i }) => n + ' × ' + say('good' + i)).join(', ');
    const { action, i } = adjustment(b);
    const hint = i < 0 ? say('bagReady') : say(action === 'undo' ? 'bagLess' : 'bagMore', { item: say('good' + i) });
    const mark = (id) => help && id === action ? 'v-mark' : '';
    const shelf = goods.map((icon, k) => {
      const price = money(b.prices[k]), id = 'pick' + k;
      const label = say('bagCount', { item: say('good' + k), n: b.count[k] });
      return button(id, label + ', ' + price, `<span>${icon}</span>${price}<b>${b.count[k]}</b>`,
        `class="v-choice ${mark(id)}" ${b.count[k] === 3 ? 'disabled' : ''}`);
    }).join('');
    return {
      top: header(say('packList', { list })), note: help ? hint : '',
      actions: `<div class="v-row">${shelf}</div><div class="v-tweaks">`
        + button('undo', say('undoJob'), '↶ ' + say('undoJob'), `class="${mark('undo')}" ${!b.bag.length ? 'disabled' : ''}`)
        + button('check', say('till'), say('till') + ' ›', `class="${mark('check')}"`) + '</div>',
    };
  }
  const cost = money(b.cost), paid = money(b.paid), back = money(b.paid - b.cost);
  const formula = lines.map(({ n, price, i }) => `${goods[i]} ${n} × ${money(price)}`).join(' + ');
  if (mode === 'receipt') return {
    top: header(say(b.level === 2 ? 'picnicBack' : 'picnicPaid', { cost, paid, back })),
    note: formula + ' = ' + cost,
    actions: button('shops', say('shops')) + button('again', say('again')),
  };
  const [part, more] = lines.map(({ price, n }) => money(price * n));
  return {
    top: header(say(b.level === 2 ? 'tillBack' : 'tillTotal', { cost, paid })),
    note: !help ? formula : b.level === 2 ? say('tillUp', { cost, paid }) : say('tillPlus', { part, more }),
    actions: b.options.map((n, i) => button('pick' + i, money(n))).join(''),
  };
}
