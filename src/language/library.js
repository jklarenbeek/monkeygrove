import { esc, render } from '../screens/core.js';
import { newExplorer } from '../screens/intro.js';
import { profiles, selectProfile, settings } from '../state.js';
import { explorerName, prepareLocale, setPageLanguage } from '../i18n.js';
import { illustration } from './art.js';
import { language } from './language.js';
import { furnish } from './room.js';
import { libraryLabels } from './readers.js';
import { languagePicker, bindLanguage } from '../langFlags.js';
import { baseLanguage, documentLanguage } from '../locales.js';

export function library(game, back) {
  const { lang } = settings();
  const locale = documentLanguage(lang);
  const w = libraryLabels[baseLanguage(lang)];
  const readers = profiles().slice();
  document.documentElement.lang = locale;
  const root = render(`<section class="lt-wrap">
    <header><h2>${w.title}</h2>${languagePicker()}</header>
    <div class="lt-triptych">${[0, 1, 2].map(n => illustration(n, 1, true)).join('')}</div>
    <strong>${lang === 'en-GB' ? 'England · Years 3–6' : lang === 'en-US' ? 'Massachusetts · Grades 4–8' : w.region}</strong>
    <p>${w.invitation}</p>
    ${readers.map((p, i) => `<button data-reader="${i}" class="lt-gold">${esc(explorerName(p))} · ${w.resume}</button>`).join('')}
    <button id="reader-new" class="${readers.length ? 'lt-mint' : 'lt-gold'}">${readers.length ? w.add : w.start}</button>
    <button id="reader-leave" class="lt-night">${w.leave}</button>
    </section>`, 'lt-screen', 'moon');
  furnish(root);
  root.lang = locale;
  bindLanguage(root, () => library(game, back));
  root.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Escape' && !e.repeat) back();
  };
  root.onclick = async e => {
    const button = e.target.closest('[data-reader], #reader-new, #reader-leave');
    if (!button || !root.isConnected) return;
    if (button.id === 'reader-leave') return back();
    const reader = readers[button.dataset.reader];
    if (reader) {
      await prepareLocale(settings().nextLanguage || reader.lang);
      if (!root.isConnected) return;
      if (!profiles().includes(reader)) return library(game, back);
    }
    game.profile = reader ? selectProfile(reader.id) : newExplorer();
    setPageLanguage(settings().lang);
    language(game, () => library(game, back));
  };
}
