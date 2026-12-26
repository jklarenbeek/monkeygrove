import { stand } from '../screens/figures.js';
import { audio } from '../audio.js';
import { t } from '../i18n.js';
import { activeProfile, persistNow } from '../state.js';
import { closeScreen } from '../screens/core.js';
import { button } from './paper.js';
import { lessonSheet } from './lesson.js';
import { prizeText, saveGardenPrize, gardenStory } from './seedprize.js';
import { voice, readCase, stopReading } from './read-case.js';
import { chapters, baskets, bill, herbs, juice, loft, press, rainy, unlocked } from './kite-cases.js';
import { offer, picnic } from './baskets.js';
import { shoppingSlip } from './bill.js';
import { rainyDay } from './rainy.js';
import { mint } from './garden.js';
import { jar, counter } from './herbs.js';

function saveHerbs(p, bananas) {
  const prior = p.groveLand;
  p.groveLand = { ...prior, peppermint: true };
  const prize = saveGardenPrize(p, bananas);
  if (!prize) p.groveLand = prior;
  return prize;
}

function sky(key, colour, chapter) {
  const paper = key === 'tools' || key === 'make';
  const colours = ['#fa5142','#1987d8','#9e52da','#15a678'];
  const rain = key === 'rain';
  const prints = { expect: 3, rain: 1, reuse: 2 }[key] ?? 4;
  const fruit = chapters[chapter][0] === juice;
  const shelter = chapter === 3 || fruit;
  const workshop = chapters[chapter][0] === loft;
  const printing = chapters[chapter][0] === press;
  const built = shelter && !['tax','pool','build'].includes(key);
  return `<svg viewBox="0 0 320 116" aria-hidden="true" style="width:100%">
    <rect width="320" height="116" rx="15" fill="${rain ? '#84a7c7' : '#9de7ff'}"/>
    ${rain ? '<text x="250" y="46" font-size="40">🌧️</text>' : '<circle cx="280" cy="24" r="17" fill="#fff689"/>'}
    <path d="M0 94Q54 41 132 83T320 66V108H0" fill="#4ab58b"/>
    <path d="M0 83Q81 106 174 84T320 88V116H0" fill="#a2d949"/>
    ${workshop ? `<path d="M80 99V43L160 12L240 43V99Z" fill="#ffe2a1"/>
      <path d="M72 45L160 9L248 45" fill="none" stroke="${colours[colour]}" stroke-width="12"/>
      <path d="M141 99V57H179V99" fill="#915235"/>
      ${[97,196].map(x => `<rect x="${x}" y="57" width="27" height="27" rx="4" fill="${key ? '#45abc5' : '#ffeb38'}"/>`).join('')}
      <text x="140" y="52" font-size="31">🪁</text>${stand('turtle', 28, 103, 40)}${key ? '' : '<text x="66" y="99" font-size="26">🔑</text>'}`
    : shelter ? `<path d="M66 103V46H254V103" fill="none" stroke="#975327" stroke-width="8"/>
      ${built ? `<path d="M45 51L160 6L275 51V61H45Z" fill="${colours[colour]}"/>
        <path d="M160 6L88 51V61H130V51ZM160 6L232 51V61H190V51Z" fill="#fff9cd"/>` : ''}
      ${fruit ? `<path d="M92 93H228" stroke="#985839" stroke-width="9"/>
        ${stand('mimi', 22, 101, 40)}${stand('turtle', 258, 101, 34)}
        <text x="103" y="88" font-size="23">${key ? '🍎 🍏 🍎 🍏' : '🧃 🧃 🧃 🧃'}</text>`
        : ['turtle', 'mimi', 'piglet', 'bunny'].map((id, i) => stand(id, 84 + i * 38, 104, 36)).join('')}` : colours.map((_, i) => {
    if (i >= prints) return '';
    const fill = colours[(i + colour) % 4];
    const x = 33 + (i + (4 - prints) / 2) * 75, y = 8 + (i % 2) * 13;
    if (paper) return `<rect x="${x}" y="${y + 6}" width="43" height="55" rx="3" fill="${fill}" stroke="white" stroke-width="3"/>`;
    return `<g transform="translate(${x + 14} ${y}) rotate(${key ? -8 : 13})">
      <path d="M0 47q-17 10-10 23" fill="none" stroke="#674329" stroke-width="2"/>
      <path d="M-19 57l15 10v-9l-15 8" fill="${fill}"/>
      <path d="M0 0L24 19L0 49L-24 19Z" fill="${fill}" stroke="#fff" stroke-width="3"/>
      <path d="M0 0V19H-24ZM0 19H24L0 49Z" fill="#ffdf53"/>
      ${printing ? '<path d="M-15 24L0 34L15 24M-15 13L0 22L15 13" fill="none" stroke="white" stroke-width="4"/>'
        : chapter === 2 ? '<text x="-10" y="26" font-size="18">⭐</text>' : ''}</g>`;
  }).join('')}
    ${shelter || workshop ? '' : paper ? '<text x="12" y="108" font-size="21">✂️ 📏</text>'
    : printing ? stand('mimi', 10, 112, 40) + '<text x="54" y="108" font-size="24">🖨️</text>'
    : key === 'give' || chapter === 2 ? stand('mimi', 10, 112, 40) + stand('turtle', 54, 112, 34)
    : stand('turtle', 8, 112, 34) + '<text y="108" font-size="21"><tspan x="44">🎁</tspan><tspan x="109">🪙</tspan><tspan x="184">🪙</tspan><tspan x="259">🪙</tspan></text>'}</svg>`;
}

export function kiteShop(g, back, chapter = 0, colour = 0) {
  const p = g.profile, [lesson, prefix] = chapters[chapter], game = lesson.start(p);
  const next = chapters[chapter + 1];
  const current = () => g.profile === p && p === activeProfile() && unlocked(p, chapter);
  const exit = () => { stopReading(game); return current() ? back() : closeScreen(); };
  if (!current()) return exit();
  if (lesson === rainy) {
    const advance = next && unlocked(p, chapter + 1) && {
      label: next[2] + t(next[1] + 'title'), open: () => kiteShop(g, back, chapter + 1),
    };
    return rainyDay(g, game, current, exit, () => kiteShop(g, back, chapter), advance);
  }
  const line = key => /^\d+$/.test(key) ? key : t(prefix + key);
  function draw() {
    const [key, a, b] = lesson.cases[game.index] || [];
    const shopping = lesson === baskets, herb = lesson === herbs, slip = lesson === bill;
    const illustration = pick => shopping ? offer(pick) : herb ? jar(pick) : '';
    const option = pick => button('kt-' + key + '-' + pick,
      shopping || herb ? illustration(pick) + '<span style="display:block">' + line(pick) + '</span>' : line(pick), 'at-gold');
    const end = `<p class="at-receipt" role="status">${line('end')}
      ${game.prize ? '<br>' + prizeText(game.prize) : ''}</p>
      ${slip ? button('kt-film', '🎬 ' + t('tale.coinsTitle') + ' → 🌷', 'at-mint') : ''}
      ${herb ? button('kt-sprig', '🎬 🌿 ' + line('sprig'), 'at-gold') : ''}
      ${next && unlocked(p, chapter + 1) ? button('kt-sell', next[2] + t(next[1] + 'title') + ' ›', 'at-mint') : ''}
      ${button('kt-exit', t('garden.visit'))}${button('kt-again', t('picnic.reset'))}`;
    const body = `<div class="at-card">
      ${slip ? shoppingSlip(key, game.hint) : herb ? counter(key) : shopping ? picnic(key, game.hint) : sky(key, colour, chapter)}
      ${shopping || herb || slip || ['tax','pool','build'].includes(key) ? '' : button('kt-colour', '🎨 ' + t('kite.colour'))}
      ${key ? `<div class="at-purse">${herb ? '🌿' : chapter ? t('quay.coins') : '🪁'} · ${game.index + 1}/${lesson.cases.length}</div>
        <div id="kt-story" role="status"><h3>${line(key)}</h3>
        ${game.hint ? '<p>💡 ' + line(key + 'Hint') + '</p>' : ''}</div>
        ${game.error ? '<b role="alert">' + t('business.save_failed') + '</b>' : ''}
        <div class="at-list">${option(a)}${option(b)}</div>
        ${button('kt-' + key + '-hint', '💡 ' + t('hud.hint'))}
        ${voice() ? button('kt-read', t('stage.listen')) : ''}` : end}</div>`;
    const root = lessonSheet({ g, game, current, draw, exit }, line('title'), body, id => {
      stopReading(game);
      if (!current()) return closeScreen();
      if (id === 'kt-film' && slip && !key) return gardenStory(g, 'refund', game.prize);
      if (id === 'kt-sprig' && herb && !key) {
        closeScreen();
        return g.playCutscene('sprig', () => { g.gardenAfterHub = { profile: p, seed: mint }; g.startHub(); });
      }
      if (id === 'kt-exit') return exit();
      if (id === 'kt-sell' || id === 'kt-again') return kiteShop(g, back, chapter + Number(id === 'kt-sell'), colour);
      if (id === 'kt-read') return readCase(game, root, '#kt-story,.at-list button');
      if (id === 'kt-colour') {
        colour = (colour + 1) % 4;
        root.querySelector('svg').outerHTML = sky(key, colour, chapter);
        return;
      }
      const [, prompt, pick] = id.split('-');
      if (lesson.answer(p, game, prompt, pick, persistNow, herb ? saveHerbs : saveGardenPrize)) {
        if (game.prize) g.refreshHudCounts();
        if (pick !== 'hint') audio.sfx(game.hint ? 'boop' : game.prize ? 'chest' : 'coin');
      }
      draw();
    }, herb ? 'at-orders herb-shop' : 'at-orders');
  }
  draw();
}
