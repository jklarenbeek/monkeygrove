import { audio } from '../audio.js';
import { t } from '../i18n.js';
import { money } from '../screens/business-labels.js';
import { shoppingRound, goods, pack, adjustment } from './groceries.js';
import { weighAction, weighPanel, weighRound } from './weigh.js';
import { counterRound, counterSale, floatCents } from './counter.js';

export const shopModes = ['shops', 'basket', 'till', 'receipt', 'counter', 'weigh'];

function serveCounter(v, action) {
  const b = v.basket;
  const i = Number(action.at(-1));
  if (action === 'help') {
    v.attempt.helped = true;
    v.help = !v.help;
  } else if (action === 'undoJob') {
    delete b.source;
    delete b.sale;
    b.count.fill(0);
  } else if (action.startsWith('source') && !b.sale && b.offers[i]) {
    b.source = i;
  } else if (action.startsWith('stock') && !b.sale) {
    b.sale = counterSale(b, i);
    if (!b.sale) return;
    b.count[2 + b.source] = i;
    audio.sfx('drop');
  } else if (action.startsWith('cash') && b.sale && !v.attempt.finished) {
    if (b.sale.options[i] !== b.sale.answer) {
      v.missed = v.attempt.helped = true;
      return v.refresh();
    }
    return v.saveWin('counter');
  } else return;
  v.missed = false;
  v.refresh();
}

function counterPanel(v, nav, prompt, button) {
  const { say, basket: b } = v;
  const offer = b.offers[b.source], sale = b.sale;
  const till = t('business.balance') + ' ' + money(floatCents);
  const done = v.mode === 'receipt';
  const top = text => nav(v, say(done ? 'receipt' : 'supermarket'), 'back', done ? 'home' : offer ? 'undoJob' : 'help')
    + prompt(v, text, '🦊');
  const product = o => (o.shop === 'bakery' ? '🥖 ' : '🍕 ') + t(o.titleKey);
  const demand = o => say('buyers', { n: o.demand, price: money(o.price) }).replace(/ × /, '\u00a0×\u00a0');
  if (!offer) return {
    top: top(say('chooseStock')),
    note: till + (v.help ? ' · ' + say('stockHelp') : ''),
    actions: b.offers.map((o, i) => button('source' + i,
      `${t('business.zone.' + o.shop)} · ${product(o)} · ${money(o.cost)} · ${demand(o)}`,
      `${product(o)}<br>${t('business.buy')} ${money(o.cost)}<br>${demand(o)}`)).join(''),
  };
  if (!sale) return {
    top: top(say('stockCount', { item: product(offer), shop: t('business.zone.' + offer.shop) })),
    note: till + ' · ' + demand(offer),
    actions: [1, 2, 3].map(n => button('stock' + n,
      t('business.review.pack', { count: n, price: money(n * offer.cost) }))).join(''),
  };
  const { sold, units, spent, revenue, profit, balance, gift } = sale;
  const trade = say('tradeCount', { sold, gift });
  const cash = `${money(floatCents)} − ${money(spent)} + ${money(revenue)}`;
  const compare = units !== offer.demand && done
    ? ' · ' + say('compareBuy', { n: offer.demand, cash: money(counterSale(b, offer.demand).balance) }) : '';
  if (done) return {
    top: top(trade + ' · ' + (profit < 0 ? say('loss') : t('business.profit')) + ' ' + money(Math.abs(profit))),
    note: `${t('business.balance')} · ${cash} = ${money(balance)}` + compare,
    actions: button('counter', say('again')) + button(offer.shop, t('business.zone.' + offer.shop)) + button('shops', say('shops')),
  };
  const stock = `${units} × ${product(offer)}`;
  const steps = [stock + ' · ' + say('stockHelp'), Array(sold).fill(money(offer.price)).join(' + '),
    `${money(floatCents - spent)} + ${money(revenue)}`];
  return {
    top: top((b.level ? trade : demand(offer)) + ' · ' + say(['howSold', 'howSales', 'howTill'][b.level])),
    note: v.missed ? steps[b.level] : [stock, `${sold} × ${money(offer.price)}`, `${till} − ${money(spent)} + ${money(revenue)}`][b.level],
    actions: sale.options.map((n, i) => button('cash' + i, b.level ? money(n) : String(n))).join(''),
  };
}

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
  if (action === 'farm') return v.game.switchTo('farm', { from: 'shops' });
  if (action === 'counter') {
    const { value, attempt } = counterRound(v.profile, v.post.level);
    v.attempt = attempt;
    v.basket = value;
    return v.show('counter');
  }
  if (action === 'weigh') {
    const { value, attempt } = weighRound(v.profile, v.post.level);
    v.attempt = attempt;
    v.basket = value;
    return v.show('weigh');
  }
  if (v.mode === 'counter') return serveCounter(v, action);
  if (b?.weights) return weighAction(v, action);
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
    return v.saveWin('groceries');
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
        + iconButton('pizzeria', '🍕', t('business.zone.pizzeria'))
        + iconButton('weigh', '⚖️', say('weigh')) + iconButton('counter', '🏪', say('runShop')) + iconButton('farm', '🚜', t('farm.title')),
    };
  }
  if (b.weights) return weighPanel(v, { nav, prompt, button });
  if (b.offers) return counterPanel(v, nav, prompt, button);
  const lines = b.need.flatMap((n, i) => n ? [{ n, i, price: b.prices[i] }] : []);
  const header = (text) => nav(v, say(mode === 'basket' ? 'supermarket' : mode), 'back', mode === 'receipt' ? 'home' : 'help')
    + prompt(v, text, '🦊');
  const help = v.help || v.missed;
  if (mode === 'basket') {
    const list = lines.map(({ n, i }) => n + '\u00a0×\u00a0' + say('good' + i)).join(', ');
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
