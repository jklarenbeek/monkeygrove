import { measure } from '../locales.js';
import { t } from '../i18n.js';
import { phrase } from '../i18n/text.js';
import { functioneringsniveau } from '../curriculum/placement.js';
import { activeProfile, persistNow, settings } from '../state.js';
import { audio } from '../audio.js';
import { prizeText, saveGardenPrize } from './seedprize.js';
import { problemArt } from './academy-art.js';
import { readGrove } from './grove.js';
import { say as s, sheet, button as btn, tip } from './paper.js';

export function ready(p) {
  const b = p.groveLand;
  return !!(b?.stars || b?.streak >= 2 || functioneringsniveau(p.curriculum)?.label === 'E8+'
    || Object.values(p.expeditions?.rows || {}).reduce((a, r) => a + (r.hard ? r.solo : 0), 0) >= 2);
}

// Each orbit changes the numbers. Keep the signs visible and let children
// decide which operation undoes the story before asking for the unknown.
export function puzzle(turn, lang) {
  const t = (...args) => phrase(lang, ...args);
  const n = Math.floor(turn / 6) % 18;
  const a = 3 + n % 5, b = 7 + n % 7, x = 5 + n, amount = a * x + b;
  switch (turn % 6) {
    case 0: return {
      icon: '⛴️', art: ['boat', b, a], line: `${a}x + ${b} = ${amount}`,
      story: t(`Een bootrit kost €${b} voor de boot en €${a} per passagier. Samen betalen we €${amount}. Hoeveel passagiers zijn er?`,
        'The boat costs €{0} to hire plus €{1} per passenger. The total is €{2}. How many passengers?', b, a, amount),
      hint: t('Haal eerst het vaste bedrag eraf. Deel dan door de prijs per persoon.', 'Subtract the fixed fee first. Divide by the price per person.'),
      solution: `(${amount} − ${b}) ÷ ${a} = ${x}`, answer: x,
    };
    case 1: return {
      icon: '❄️', art: ['cold', a, -b - x], line: `${a} °C → −${b + x} °C`,
      story: t('De temperatuur op de berg zakt. Wat is de verandering in graden, mét teken?', 'The mountain cools. What is the signed change in degrees?'),
      hint: t('Eind min begin. Een daling is negatief.', 'End minus start. A drop is negative.'),
      solution: `−${b + x} − ${a} = −${b + x + a}`, answer: -b - x - a,
    };
    case 2: return {
      icon: '🗺️', art: ['chart', b, a], line: `A(−${b}, ${x}) → B(${a}, ${x})`,
      story: t(`Op het rooster is elke stap ${a} m. Hoeveel meter vaar je van A naar B?`,
        'Each grid step is {0} m. How many metres do you sail from A to B?', a),
      hint: t('Tel de stappen links en rechts van nul bij elkaar. De hoogte verandert niet.', 'Add the steps on both sides of zero. The height stays the same.'),
      solution: `(${b} + ${a}) × ${a} = ${(a + b) * a}`, answer: (a + b) * a,
    };
    case 3: return {
      icon: '🌿', art: ['plant', b, a, x], line: `0 → ${b}   1 → ${b + a}   2 → ${b + 2 * a}`,
      story: t(`De plant groeit elke week evenveel cm. Hoe hoog is hij na ${x} weken?`, 'The plant grows the same number of cm each week. How tall in cm after {0} weeks?', x),
      hint: t('Begin met de hoogte bij week 0. Tel de groei per week erbij.', 'Start with week zero. Add the weekly growth for each week.'),
      solution: `${b} + ${x} × ${a} = ${amount}`, answer: amount,
    };
    case 4: return {
      icon: '⛺', art: ['sail', x * 2, 2 * a], line: measure(lang, `${x * 2} m × ${2 * a} m`),
      story: t('Het driehoekige zeil heeft deze basis en loodrechte hoogte. Wat is de oppervlakte in m²?', 'The triangular sail has this base and perpendicular height. What is the area in m²?'),
      hint: t('Twee van deze driehoeken vullen een rechthoek.', 'Two of these triangles make a rectangle.'),
      solution: `${x * 2} × ${2 * a} ÷ 2 = ${2 * x * a}`, answer: 2 * x * a,
    };
    default: return {
      icon: '💧', art: ['tanks', b + x, a, b, a + 1], line: `A = ${b + x} + ${a}t   B = ${b} + ${a + 1}t`,
      story: t('Twee vaten lopen vol. De formules geven liters na t minuten. Na hoeveel minuten zit er evenveel in?', 'Two tanks are filling up. The formulas give litres after t minutes. After how many minutes are the amounts equal?'),
      hint: t('Bereken de voorsprong van A. Hoeveel haalt B per minuut in?', 'Find the head start of A. How much does B gain each minute?'),
      solution: `(${b + x} − ${b}) ÷ (${a + 1} − ${a}) = ${x}`, answer: x,
    };
  }
}

export function academy(g, back) {
  const p = g.profile, b = p.groveLand = readGrove(p.groveLand);
  const index = b.stars, q = puzzle(index, settings().lang);
  const keys = '123456789-0X'.split('').map(k => btn('digit' + k, k === 'X' ? '⌫' : k === '-' ? '±' : k)).join('');
  const title = s('Brugklas', 'Secondary school') + ' · ⭐ ' + index;
  const current = () => g.profile === p && activeProfile() === p;
  const changed = () => tip(s('Het spel is ergens anders veranderd.', 'The game changed elsewhere.'));
  let input = '', misses = 0;
  const screen = sheet(title, `<div class="at-card">${problemArt(q.art)}<h3>${q.icon}  ${index % 6 + 1} / 6</h3>
      <p>${q.story}</p><b class="at-formula">${q.line}</b>
      <output>?</output><div class="at-pad">${keys}</div></div>
      <div class="at-list">${btn('clue', '💡 ' + s('Tip', 'Hint')) + btn('check', s('Klaar', 'Check'), 'at-mint')}</div>`, key => {
    if (!current() || b !== p.groveLand || b.stars !== index) return changed();
    if (key.startsWith('digit')) {
      const k = key.at(-1);
      if (k === 'X') input = input.slice(0, -1);
      else if (k === '-') input = input.startsWith('-') ? input.slice(1) : '-' + input;
      else if (input.length < 6) input += k;
      screen.querySelector('output').textContent = input || '?';
      return;
    }
    if (key === 'check' && (!input || input === '-')) return tip(s('Vul een getal in.', 'Enter a number.'));
    if (key === 'clue' || Number(input) !== q.answer) {
      b.help = true;
      if (key !== 'clue') {
        misses++;
        input = '';
        screen.querySelector('output').textContent = '?';
      }
      persistNow();
      return tip(misses >= 2 ? q.solution : q.hint);
    }
    // Save the learning record and the child's whole reward together.
    p.groveLand = { ...b, stars: index + 1, solo: b.solo + Number(!b.help), help: false };
    const prize = saveGardenPrize(p, 6);
    if (!prize) {
      p.groveLand = b;
      // Keep the solved number visible and give the retry its own full row.
      const retry = screen.querySelector('#check');
      screen.querySelector('.at-pad')?.remove();
      retry.closest('.at-list')?.replaceWith(retry);
      retry.textContent = '↻ ' + t('result.retry');
      retry.focus();
      return tip(t('garden.reward_error'));
    }
    g.refreshHudCounts();
    audio.sfx('correct');
    const { solo, stars } = p.groveLand;
    sheet(`⭐ +1 · 🍌 +${prize.bananas}`, `<div class="at-receipt" role="status">${prizeText(prize, false)}</div>
      <div class="at-card"><p>${q.story}</p><h3>${q.solution}</h3>
      <p>${s('Zelf gelukt', 'Independent')}  ${solo} / ${stars}</p></div>
      ${btn('again', s('Volgende ster', 'Next star') + ' ›', 'at-mint at-wide')}
      ${prize.seed == null ? '' : btn('academy-plant', '🌱 ' + t('result.plant'), 'at-gold at-wide')}`, action => {
      if (!current()) return changed();
      const next = () => academy(g, back);
      if (action === 'academy-plant') return g.atlas.openGarden(g, prize.seed + 1, next);
      next();
    }, back);
  }, back, 'at-academy');
}
