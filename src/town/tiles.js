import { button, say as s } from '../atlas/paper.js';
import { crops } from '../atlas/grove.js';
import { name } from './names.js';
import { ocean, preview, siteName } from './hex-paper.js';

export const siteAt = (a, ref) => a.state.links.find(([, r]) => r === ref)?.[0];
const myTiles = () => s('Mijn tegels', 'My tiles');
const back = () => `<button id="hx-back" aria-label="${s('Terug', 'Back')}">‹</button>`;

function caption(a, ref) {
  if (ref === 'garden') {
    const crop = crops[a.plot.crop - 1];
    return !crop ? s('Kies zaad', 'Choose seeds') :
      crop.icon + ' ' + (a.plot.watered ? s('Oogst', 'Harvest') : s('Geef water', 'Water'));
  }
  return ref === 'district' ? name(a.index) : s('Bouwbaai', 'Build Bay');
}

export function collection(a) {
  const card = ref => {
    const placed = siteAt(a, ref) != null;
    const line = placed ? s('✓ In de baai', '✓ On the coast') : typeof ref === 'string' ? caption(a, ref) : '';
    return button('hx-pick-' + ref, preview(a, ref) + `<b>${siteName(a, ref)}</b>` +
      (line ? `<small>${line}</small>` : ''), placed ? 'hx-saved' : '');
  };
  return `<section class="hx-book">
    <header>${back()}<h2>${myTiles()}</h2></header>
    <p>${s('Wat wil je in Lichtbaai zetten?', 'What goes on your coast?')}</p>
    <div class="hx-featured">${card('garden')}${card('district')}</div>
    <h3>${s('Bouwbaai', 'Build Bay')} · ${name(a.index)}</h3>
    <div class="hx-lots">${a.tiles.map((t,i) => t ? card(i) : '').join('')}</div>
    ${button('hx-build', s('Verder bouwen', 'Keep building') + ' ›')}
  </section>`;
}

export function focusSite(a, note) {
  const { ref, placing } = a;
  const garden = ref === 'garden';
  const sea = ocean(a);
  const title = siteName(a, ref);
  const help = a.sites?.size ? s('Tik op +. Wegen en rivieren blijven.', 'Tap +. Roads and rivers stay.') :
    s('Alle plekken zijn bezet. Haal eerst een tegel van de kaart.', 'Every space is taken. Take a tile off the map first.');
  const tip = garden ? s('Hier groeit wat je thuis plant.', 'What you plant at home grows here.') :
    s('Wat je in Bouwbaai verandert, zie je ook hier.', 'Changes in Build Bay show up here too.');
  const remove = placing && siteAt(a, ref) != null;
  return `<section class="hx-land">
    <header>${back()}<h2>${s('Lichtbaai', 'Lantern Coast')}</h2>${button('hx-designs', myTiles())}</header>
    <div class="hx-sea">${sea}</div></section>
    <section class="hx-shelf">
      <div class="hx-quest hx-chosen">${preview(a, ref)}
        <div><strong>${title}</strong><small>${caption(a, ref)}</small></div>
      </div>
      <div class="hx-hint" role="status">${note || (placing ? help : tip)}</div>
      <div class="hx-tools">
        ${placing ? button('hx-cancel', s('Terug', 'Back')) : button('hx-move', s('Verplaats', 'Move')) +
          button('hx-visit', s('Wandel', 'Walk'))}
        ${button('hx-edit', garden ? s('Tuinieren', 'Tend garden') : s('Naar Bouwbaai', 'Build Bay'), 'hx-gold')}
      </div>
      ${remove ? button('hx-unlink', s('Alleen van de kaart halen', 'Remove from map only')) : ''}
    </section>`;
}
