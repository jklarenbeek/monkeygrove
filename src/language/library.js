import { esc, render } from '../screens/core.js';
import { newExplorer } from '../screens/intro.js';
import { persistNow, profiles, selectProfile, settings } from '../state.js';
import { setPageLanguage } from '../i18n.js';
import { illustration } from './art.js';
import { language } from './language.js';

// German is a complete first-language library. The separate island game
// retains its own menu language and onboarding, even on a shared device.
export function library(game, back) {
  const readers = profiles().slice();
  document.documentElement.lang = 'de-DE';
  const root = render(`<section class="lt-wrap">
    <header><h2>Die Bücherinsel</h2></header>
    <div class="lt-triptych">${[0, 1, 2].map(n => illustration(n, 1, true)).join('')}</div>
    <strong>Deutsch · Bayern · Klasse 3 bis 7</strong>
    <p>Drei Bücher, drei Gäste und eine Tür, die in deine Tasche passt. Wer liest heute?</p>
    ${readers.map((p, i) => `<button data-reader="${i}" class="lt-gold">${esc(p.name)} · Weiterlesen</button>`).join('')}
    <button id="de-new" class="${readers.length ? 'lt-mint' : 'lt-gold'}">${readers.length ? '+ Neues Profil' : 'Abenteuer beginnen'}</button>
    <button id="de-leave" class="lt-night">Zum Inselspiel · Englisch / Niederländisch</button>
    </section>`, 'lt-screen', 'moon');
  root.lang = 'de-DE';
  const leave = () => {
    settings().germanLibrary = false;
    persistNow();
    setPageLanguage(settings().lang);
    back();
  };
  root.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Escape' && !e.repeat) leave();
  };
  root.onclick = e => {
    const button = e.target.closest('button');
    if (!button || !root.isConnected) return;
    if (button.id === 'de-leave') return leave();
    const reader = readers[button.dataset.reader];
    if (reader && !profiles().includes(reader)) return library(game, back);
    settings().germanLibrary = true;
    game.profile = reader ? selectProfile(reader.id) : newExplorer(n => 'Lesefuchs ' + n);
    language(game, () => library(game, back), false, true);
  };
}
