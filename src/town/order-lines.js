import { friend as face } from '../screens/figures.js';
import { character, t } from '../i18n.js';
import { say as s, button as btn, choices } from '../atlas/paper.js';
import { prizeText } from '../atlas/seedprize.js';
import { villages } from '../villages/atlas.js';
import { contract } from './life.js';

// What the three neighbours from the villages say about their orders, and the sum that goes with each.
export const partners = ['Tuk', 'Pip', 'Olli'];
export const goods = ['🚌', '🌷', '🍦'];
export const village = who => t('village.' + villages[who].id);
export const friend = who => face(villages[who].face) + ' ' + character(partners[who]);
export const project = who => [
  s('bushalte', 'bus stop'), s('bloemenkraam', 'flower stall'), s('ijskar', 'ice cart'),
][who];

export function hint(d, who) {
  const r = d.info;
  if (who === 0) return !r.route ? s('Verbind de twee vlaggen met een weg.', 'Join the flags with a road.') :
    s('Zet langs die weg huizen voor 6 buren.', 'Give 6 neighbours homes by that road.');
  if (who === 1) return r.green < 5 ?
    s('Maak 5 vakjes groen. Zet er één langs de weg.', 'Make 5 green plots. Put one by the road.') :
    s('Zet een tuin, bos of park langs de weg vanaf de brug.', 'Add a garden, forest or park by the road from the bridge.');
  if (!r.people) return s('Bouw een huis langs de weg voor mijn klanten.', 'Build a house by the road for my customers.');
  if (!r.shops) return s('Zet een ijssalon langs de weg.', 'Put an ice shop by the road.');
  if (r.used > r.power) return s('Mijn ijs smelt! Ik mis ', 'My ice cream is melting! I need ') +
    (r.used - r.power) + s(' stroom. Bouw Energie langs de weg.', ' more power. Put Power by the road.');
  return s('Bouw een ijsfabriek langs de weg. Die heeft 2 stroom nodig.',
    'Build an ice plant by the road. It needs 2 power.');
}

export function task(d, who, young) {
  const { count, unit, cost, total, profit } = contract(d, who);
  const items = [s('buskaartjes', 'bus tickets'), s('bossen bloemen', 'bunches of flowers'), s('ijsjes', 'ice creams')][who];
  const sale = s(`We verkopen ${count} ${items} voor ${unit} bananen per stuk.`, 'We sell {0} {1} for {2} bananas each.', count, items, unit);
  const share = s(`Ik krijg er ${cost} voor mijn ${project(who)}. Hoeveel krijg jij?`,
    'I get {0} for my {1}. How many do you get?', cost, project(who));
  const countable = '<div class="at-split">' + '🍌'.repeat(profit) + '<del>' + '🍌'.repeat(cost) + '</del></div>';
  return `<p>${young ? s(`Samen verdienen we ${total} bananen.`, 'Together we earn {0} bananas.', total) : sale}</p>
    <p>${share}</p>${young ? countable : ''}${choices(profit, who + d.index)}`;
}

export function earnings(p, d, who, paid) {
  const { total, profit, cost } = contract(d, who);
  const extra = paid ? `<p id="order-prize" role="status">${prizeText(paid, false)}</p>` : '';
  return `<p>${paid ? '🎉 ' : '✓ '}${s('Samen verdiend', 'Earned together')} · 🍌 ${total}</p>
    <div class="at-list"><p>${s('Jij', 'You')}<br>🍌 ${profit}</p><p>${friend(who)}<br>🍌 ${cost}</p></div>
    <p>${s('Je hebt nu', 'You now have')} 🍌 ${p.bananas}.</p>${extra}
    ${paid?.seed != null ? btn('order-plant', '🌱 ' + t('result.plant'), 'at-mint') : ''}`;
}
