import { audio } from '../audio.js';
import { t } from '../i18n.js';
import { activeProfile, persistNow } from '../state.js';
import { closeScreen } from '../screens/core.js';
import { button, sheet } from './paper.js';
import { prizeText, saveGardenPrize } from './seedprize.js';
import { voice, readCase, stopReading } from './read-case.js';
import { kites, stall } from './kite-cases.js';

function sky(key, colour) {
  const paper = key === 'tools' || key === 'make';
  const colours = ['#fa5142','#1987d8','#9e52da','#15a678'];
  return `<svg viewBox="0 0 320 116" aria-hidden="true" style="width:100%">
    <rect width="320" height="116" rx="15" fill="#9de7ff"/>
    <circle cx="280" cy="24" r="17" fill="#fff689"/>
    <path d="M0 94Q54 41 132 83T320 66V108H0" fill="#4ab58b"/>
    <path d="M0 83Q81 106 174 84T320 88V111H0" fill="#a2d949"/>
    ${colours.map((_, i) => {
    const fill = colours[(i + colour) % 4];
    const x = 33 + i * 75, y = 8 + (i % 2) * 13;
    if (paper) return `<rect x="${x}" y="${y + 6}" width="43" height="55" rx="3" fill="${fill}" stroke="white" stroke-width="3"/>`;
    return `<g transform="translate(${x + 14} ${y}) rotate(${key ? -8 : 13})">
      <path d="M0 47q-17 10-10 23" fill="none" stroke="#674329" stroke-width="2"/>
      <path d="M-19 57l15 10v-9l-15 8" fill="${fill}"/>
      <path d="M0 0L24 19L0 49L-24 19Z" fill="${fill}" stroke="#fff" stroke-width="3"/>
      <path d="M0 0V19H-24ZM0 19H24L0 49Z" fill="#ffdf53"/></g>`;
  }).join('')}
    <text x="12" y="108" font-size="21">${paper ? '✂️ 📏' : key === 'give' ? '🐒 🐢' :
    '🐢 🎁<tspan x="109">🪙</tspan><tspan x="184">🪙</tspan><tspan x="259">🪙</tspan>'}</text></svg>`;
}

export function kiteShop(g, back, selling = false, colour = 0) {
  const p = g.profile, lesson = selling ? stall : kites, game = lesson.start(p);
  const current = () => g.profile === p && p === activeProfile() && (!selling || kites.start(p).replay);
  const exit = () => { stopReading(game); return current() ? back() : closeScreen(); };
  if (!current()) return exit();
  const line = key => /^\d+$/.test(key) ? key : t((selling ? 'stall.' : 'kite.') + key);
  function draw() {
    const [key, a, b] = lesson.cases[game.index] || [];
    const option = pick => button('kt-' + key + '-' + pick, line(pick), 'at-gold');
    const end = `<p class="at-receipt" role="status">${line('end')}
      ${game.prize ? '<br>' + prizeText(game.prize) : ''}</p>
      ${selling ? '' : button('kt-sell', '🪙 ' + t('stall.title') + ' ›', 'at-mint')}
      ${button('kt-exit', t('garden.visit'))}${button('kt-again', t('picnic.reset'))}`;
    const body = `<div class="at-card">
      ${sky(key, colour)}
      ${button('kt-colour', '🎨 ' + t('kite.colour'))}
      ${key ? `<div class="at-purse">${selling ? t('quay.coins') : '🪁'} · ${game.index + 1}/${lesson.cases.length}</div>
        <div id="kt-story" role="status"><h3>${line(key)}</h3>
        ${game.hint ? '<p>💡 ' + line(key + 'Hint') + '</p>' : ''}</div>
        ${game.error ? '<b role="alert">' + t('business.save_failed') + '</b>' : ''}
        <div class="at-list">${option(a)}${option(b)}</div>
        ${button('kt-' + key + '-hint', '💡 ' + t('hud.hint'))}
        ${voice() ? button('kt-read', t('stage.listen')) : ''}` : end}</div>`;
    const root = sheet(line('title'), body, id => {
      stopReading(game);
      if (!current()) return closeScreen();
      if (id === 'kt-exit') return exit();
      if (id === 'kt-sell' || id === 'kt-again') return kiteShop(g, back, selling || id === 'kt-sell', colour);
      if (id === 'kt-read') return readCase(game, root, '#kt-story,.at-list button');
      if (id === 'kt-colour') {
        colour = (colour + 1) % 4;
        root.querySelector('svg').outerHTML = sky(key, colour);
        return;
      }
      const [, prompt, pick] = id.split('-');
      if (lesson.answer(p, game, prompt, pick, persistNow, saveGardenPrize)) {
        if (game.prize) g.refreshHudCounts();
        if (pick !== 'hint') audio.sfx(game.hint ? 'boop' : game.prize ? 'chest' : 'coin');
      }
      draw();
    }, exit, 'at-orders', 'yard');
    root.onkeydown = e => {
      if (e.key === 'Escape' && !e.repeat && root.isConnected) { e.preventDefault(); exit(); }
    };
  }
  draw();
}
