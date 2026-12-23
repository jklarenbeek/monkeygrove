import { name, label, effect } from './names.js';
export { name };
import { say as s } from '../atlas/paper.js';
export { face } from './portrait.js';
import { colours, kits, limit, tabs, wishChecks, lot, survey } from './plan.js';
import { t } from '../i18n.js';
import { prizeText } from '../atlas/seedprize.js';
import { postcard } from './bay.js';
import { thumbnail } from './models.js';

export const btn = (id, value, attrs = '') => `<button type="button" id="bt-${id}" ${attrs}>${value}</button>`;
export const icon = (id, value, title, attrs = '') =>
  btn(id, value, `aria-label="${title}" title="${title}" ${attrs}`);
const pressed = yes => `aria-pressed="${yes}"`;
export const bay = () => s('Bouwbaai', 'Build Bay');

export function wishes({ tiles, index, info }) {
  const labels = [
    s('Verbind de twee vlaggen met een weg.', 'Join both flags with a road.'),
    s('Plek voor 6 buren langs de weg. Per huis 3.', 'Room for 6 by the road. Each house holds 3.'),
    s('Maak minstens een vijfde van 25 vakjes groen.', 'Make at least a fifth of 25 plots green.'),
    s('Zorg voor 4 stroom en genoeg voor alles.', 'Supply 4 power and cover all needs.'),
    s('Bouw een veranda naast een huis.', 'Put a porch next to a house.'),
    s('Verkoop 4 ijsjes. Elke salon verkoopt er 2.', 'Sell 4 ice creams. Each shop sells 2.'),
    s('Plek voor 12. Een flat telt als twee huizen.', 'Room for 12. Flats count as two houses.'),
    s('Maak minstens 40% van de 25 vakjes groen.', 'Make at least 40% of the 25 plots green.'),
    s('Ruimte voor 9 buren en 6 groene vakjes.', 'Room for 9 neighbours and 6 green plots.'),
  ];
  return wishChecks(tiles, index, info).map(([met, i]) => [met, labels[i]]);
}

export function tip(state) {
  const { brush, selected, moving, tiles, info, hints, note, raised } = state;
  if (note) return note;
  if (moving) return s('Tik op een leeg vakje om te verhuizen.', 'Tap a free plot to move here.');
  const at = selected ?? raised;
  if (info.used > info.power) return s('Nog ', 'Need ') + (info.used - info.power) +
    s(' stroom nodig! Zet Energie langs de weg.', ' more power! Add Power by the road.');
  if (at != null && tiles[at]) {
    const id = tiles[at].id;
    const needsRoad = !['garden', 'wood', 'park', 'porch', 'fountain', 'road'].includes(id);
    if (needsRoad && !info.connected.has(at)) return s('Zet me naast een weg naar de blauwe vlag.', 'Put me by a road to the blue flag.');
    if ((id === 'shop' || id === 'factory') && info.ice) {
      if (!info.shops) return s('Zet een ijssalon langs de weg!', 'Put an ice shop by the road!');
      if (!info.people) return s('Geen klanten! Bouw een huis langs de weg.', 'No customers! Build a house by the road.');
      const remaining = info.ice - info.visitors;
      return s(`${info.ice} ijsjes gemaakt, ${info.visitors} verkocht. Nog ${remaining} over.`,
        '{0} ice creams made, {1} sold. {2} left.', info.ice, info.visitors, remaining);
    }
    if (id !== 'road') return label(id) + ' · ' + effect(id, info);
  }
  if (brush !== 'road') return label(brush) + ' · ' + effect(brush, info);
  if (!info.route) {
    if (!hints) return s('Maak ruimte tussen de vlaggen. Tik om te verplaatsen.', 'Clear a path between the flags. Tap to move.');
    return hints.length === 1 ? s('Tik op + voor mijn bus! Nog 1 stukje weg.', 'Tap + for my bus! 1 road tile left.') :
      s(`Tik op + voor mijn bus! Nog ${hints.length} stukjes weg.`, 'Tap + for my bus! {0} road tiles left.', hints.length);
  }
  return s('De bus rijdt! Tik op een gebouw om het te stylen.', 'Bus running! Tap a building to style it.');
}

export function catalogue({ tab, brush, town }) {
  const nav = tabs.map((pair, i) => btn('tab-' + i, s(...pair), pressed(i === tab))).join('');
  const cards = kits.filter(k => k.tab === tab).map(k => {
    const cost = k.price && !town.plans.includes(k.id) ? '🍌 ' + k.price :
      k.price ? '✓' : s('Gratis', 'Free');
    return btn('pick-' + k.id, thumbnail(lot(k.id)) + `<b>${s(...k.name)}</b><small>${cost}</small>`, pressed(k.id === brush));
  }).join('');
  return `<nav>${nav}</nav><div class="bt-cards">${cards}</div>`;
}

export function editing({ tiles, selected, moving }) {
  const tile = tiles[selected];
  const coloursByName = [['Koraal', 'Coral'], ['Zee', 'Sea'], ['Zon', 'Sun'], ['Blauw', 'Blue'], ['Roze', 'Pink'], ['Gras', 'Grass']];
  const paint = colours.map((c, i) => icon('tint-' + i, `<i style="background:${c}">${tile.paint === i ? '✓' : ''}</i>`,
    s(...coloursByName[i]), pressed(tile.paint === i))).join('');
  const road = tile.id === 'road';
  const looks = ['road', 'wind', 'home', 'shop', 'flat', 'tree', 'wood', 'garden', 'spa', 'pool'].includes(tile.id);
  const variants = [0, 1, 2].map(n => btn('style-' + n, thumbnail({ ...tile, style: n }),
    pressed(tile.style === n) + ` aria-label="${s('Stijl', 'Style')} ${n + 1}"`)).join('');
  const preview = road ? '' : `<div class="bt-sample">${thumbnail(tile)}</div>`;
  return `<div class="bt-fit">${preview}<div class="bt-paints">${road ? variants : paint}</div></div>
    <div class="bt-tools">${!road && looks ? btn('cycle', s('Stijl', 'Style') + ' ↻') : ''}
      ${btn('move', moving ? s('Stop', 'Stop') : s('Verhuis', 'Move'), pressed(moving))}
      ${btn('erase', s('Wis', 'Remove'))}${btn('close', s('Klaar', 'Done'), 'class="bt-yellow"')}</div>`;
}

export function footer(state) {
  const { quote, dirty, town, index, history, p } = state;
  const gift = dirty && state.openWishes && state.lastCount === 3 ? ' 🌱' : '';
  const owed = quote.total, short = owed - p.bananas;
  const accept = dirty ? owed ? short > 0 ? s('Nog ', 'Need ') + '🍌 ' + short :
    (quote.plans.length > 1 ? s('Koop plannen', 'Buy plans') : s('Koop plan', 'Buy plan')) + ' · 🍌 ' + owed :
    s('Bewaar', 'Save') : index + 1 < town.districts.length ? s('Volgende wijk ›', 'Next district ›') : s('Mijn wijken', 'Districts');
  return `<footer>
    ${icon('undo', '↶', s('Stap terug', 'Undo'), history.length ? '' : 'disabled')}
    ${icon('dice', '🎲', s('Verras me met kleuren', 'Surprise colours'))}
    ${p.town && !dirty ? btn('walk', s('Wandel', 'Walk')) : ''}
    ${!dirty && state.selected != null && !state.moving ?
      btn('link', s('Naar Lichtbaai', 'To the coast') + ' ›', 'class="bt-yellow"') :
      btn('save', accept + gift, 'class="bt-yellow"' + (short > 0 ? ' disabled' : ''))}</footer>`;
}

export function stats({ info: r, index }) {
  return `<h2>${name(index)}</h2><p class="bt-stats">
    <span>🏠 ${r.people}</span><span>⚡ ${r.used}/${r.power}</span><span>🍦 ${r.visitors}/${r.ice}</span><span>🌳 ${r.green}/25</span></p>`;
}

export function award(state) {
  const { prize } = state;
  return `${stats(state)}
    <h3>🎉 ${s('Buurtwensen', 'Neighbourhood wishes')} · 3/3</h3>
    <p id="bt-prize" class="bt-job" role="status">${prizeText(prize, false)}</p>
    ${prize.seed == null ? '' : btn('plant', '🌱 ' + t('result.plant'), 'class="bt-yellow"')}
    ${btn('close', s('Verder bouwen', 'Keep building'))}
    ${btn('walk', s('Wandel', 'Walk'))}`;
}

export function requests(state) {
  const rows = wishes(state), done = rows.every(([yes]) => yes);
  const { info } = state;
  const jobs = rows.map(([yes, text]) => `<p class="bt-job"><b>${yes ? '✓' : '○'}</b>${text}</p>`).join('');
  return `${stats(state)}<h3>${s('Buurtwensen', 'Neighbourhood wishes')}</h3>${jobs}
    <p>${s('Langs de weg', 'Along the road')} · ${s('Stroom', 'Power')} ${info.used}/${info.power} · ${s('IJsjes verkocht', 'Ice creams sold')} ${info.visitors}/${info.ice}</p>
    ${done ? btn('party', s('🎉 Start het buurtfeest!', '🎉 Start the street party!'), 'class="bt-yellow"') : ''}
    ${btn('close', s('Verder bouwen', 'Keep building'))}`;
}

export function districts({ town, index }) {
  const list = town.districts.map((tiles, i) => btn('visit-' + i, postcard(tiles) +
    `<span>${i + 1} · ${name(i)}</span><small>🏠 ${survey(tiles, i).people}</small>`, pressed(i === index)));
  const count = town.districts.length;
  return `<h2>${s('Mijn wijken', 'Districts')} · ${count}/${limit}</h2>
    <p>${count === limit ? s('Je hebt alle wijken!', 'All districts open!') :
      s('Verbind de vlaggen in wijk ', 'Join the flags in district ') + count +
      s(' en bewaar je weg. De boot brengt je altijd terug.', ' and save. The ferry always takes you back.')}</p>
    ${btn('close', s('Verder bouwen', 'Keep building'), 'class="bt-yellow"')}
    ${btn('link', s('Hele wijk naar Lichtbaai', 'Take district to the coast') + ' ›')}
    ${btn('coast', '🏝️ ' + s('Lichtbaai', 'Lantern Coast') + ' · ' + name(index))}
    <div class="bt-ports">${list.join('')}</div>`;
}

export function leave() {
  return `<h2>${s('Je bouwplan staat nog klaar.', 'Your plans are still here.')}</h2>
    <p>${s('Wil je eerst je wijk bewaren?', 'Would you like to save your district first?')}</p>
    ${btn('close', s('Terug naar mijn plan', 'Back to my plans'), 'class="bt-yellow"')}
    ${btn('discard', s('Zonder bewaren', 'Discard changes'))}`;
}
