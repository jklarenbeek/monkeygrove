import { audio } from '../audio.js';
import { t } from '../i18n.js';
import { localSpeech } from '../locales.js';
import { persistNow, settings } from '../state.js';
import { button, say } from '../atlas/paper.js';
import { prizeText, saveGardenPrize } from '../atlas/seedprize.js';
import { face } from './portrait.js';
import { answerFare, cases, startFares } from './fare-cases.js';

const line = key => t('fare.' + key);
const voice = () => localSpeech(window.speechSynthesis?.getVoices() || [], settings().lang);

function harbour(done) {
  const rider = (id, x) => face(id).replace('<svg ', `<svg x="${x}" y="${done ? 22 : 14}" width="54" height="52" `);
  return `<svg viewBox="0 0 320 110">
    <path d="M0 72Q24 6 80 46T200 41T320 57V80H0" fill="#67bf7b"/>
    <circle cx="142" cy="21" r="15" fill="#ffe765"/>
    <path d="M0 65Q40 59 100 65T230 64T320 61V110H0" fill="#25abe0"/>
    <path d="M5 68H119M135 95h26m102 6h32M68 90h27m-58 10h13m240-28h22" stroke="#adf6ff" stroke-width="4"/>
    <path d="M14 68v24m90-24v24" stroke="#73452b" stroke-width="10"/>
    ${rider('mimi', done ? 178 : 6)}${rider('turtle', done ? 225 : 60)}
    <path d="M0 61H122V73H0" fill="#a75b2a" stroke="#f8b656" stroke-width="4"/>
    <path d="M154 71V9Q208 43 274 9V71" stroke="#834728" stroke-width="4" fill="none"/>
    <path d="M160 13l6 17 10-10 14 4 6 16 10-14 17 0 9 14 6-16 13-4 12 11 5-18" fill="#ffcd29"/>
    <path d="M136 67H296L273 91H155Z" fill="#de3e39" stroke="#963629" stroke-width="3"/>
    <path d="M141 73H289" stroke="#ffedbf" stroke-width="6"/>
    <path d="M160 83H270" stroke="#fff" stroke-dasharray="6 14" stroke-width="5"/></svg>`;
}

export function drawFares({ root, fares: game }) {
  const [key, a, b,, sign] = cases[game.index] || [];
  const option = pick => button('fare-' + key + '-' + pick, line(pick));
  root.innerHTML = `<section class="hx-land pk-board">
    <header>${button('hx-back', '‹')}<h2>${line('title')}</h2><strong>${Math.min(game.index + 1, cases.length)}/${cases.length}</strong></header>
    <div class="fr-voyage" aria-hidden="true">${harbour(!key)}<b>${sign || '🌟 ⛵ 🌟'}</b></div>
    <div class="fr-store">${line('goal')} · ${t('quay.coins')}</div></section>
    <section class="fr-shelf pk-panel">
    <div id="fare-story" class="pk-tale" role="status">${line(key || 'end')}
    ${game.hint ? '<p>💡 ' + line(key + 'Hint') + '</p>' : ''}
    ${game.prize ? '<p>' + prizeText(game.prize) + '</p>' : ''}</div>
    ${game.error ? '<div role="alert" class="hx-quest">' + t('business.save_failed') + '</div>' : ''}
    ${key ? `<div class="pk-pair">${option(a)}${option(b)}</div>
      <div class="pk-choices">${button('fare-' + key + '-hint', '💡 ' + t('hud.hint'))}
      ${voice() ? button('fare-read', t('stage.listen')) : ''}</div>` :
    button('fare-again', t('picnic.reset')) + button('fare-exit', say('Terug', 'Back'))}</section>`;
  root.querySelector('#hx-back').ariaLabel = say('Terug', 'Back');
  root.scrollTop = 0;
  root.focus({ preventScroll: true });
}

export function fareAction(a, id, leave) {
  if (a.fares?.reading) { window.speechSynthesis.cancel(); a.fares.reading = false; }
  if (id === 'hx-back' || id === 'fare-exit') {
    delete a.fares;
    return leave();
  }
  if (id === 'fr-fares' || id === 'fare-again') a.fares = startFares(a.p);
  else if (id === 'fare-read') {
    const v = voice();
    if (!v) return;
    const text = [...a.root.querySelectorAll('#fare-story,.pk-pair button')].map(el => el.textContent).join('. ');
    const speech = new SpeechSynthesisUtterance(text);
    speech.voice = v;
    speech.lang = v.lang;
    speech.rate = .9;
    window.speechSynthesis.speak(speech);
    a.fares.reading = true;
    return;
  } else {
    const [, key, pick] = id.split('-');
    if (answerFare(a.p, a.fares, key, pick, persistNow, saveGardenPrize)) {
      if (a.fares.prize) a.g.refreshHudCounts();
      if (pick !== 'hint') audio.sfx(a.fares.hint ? 'boop' : a.fares.prize ? 'chest' : 'coin');
    }
  }
  drawFares(a);
}
