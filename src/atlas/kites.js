import { audio } from '../audio.js';
import { t } from '../i18n.js';
import { activeProfile, persistNow } from '../state.js';
import { closeScreen } from '../screens/core.js';
import { button } from './paper.js';
import { lessonSheet } from './lesson.js';
import { prizeText, saveGardenPrize, gardenStory } from './seedprize.js';
import { voice, readCase, stopReading } from './read-case.js';
import { chapters, baskets, bill, herbs, rainy, unlocked } from './kite-cases.js';
import { offer, picnic } from './baskets.js';
import { shoppingSlip } from './bill.js';
import { rainyDay } from './rainy.js';
import { mint } from './garden.js';
import { jar, counter } from './herbs.js';
import { kiteScene } from './kite-art.js';

function saveHerbs(p, bananas) {
  const prior = p.groveLand;
  p.groveLand = { ...prior, peppermint: true };
  const prize = saveGardenPrize(p, bananas);
  if (!prize) p.groveLand = prior;
  return prize;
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
  const story = prefix.slice(0, -1);
  const line = key => /^\d+$/.test(key) ? key : t(prefix + key);
  function draw() {
    const [key, a, b] = lesson.cases[game.index] || [];
    const shopping = lesson === baskets, herb = lesson === herbs, slip = lesson === bill;
    const illustration = pick => shopping ? offer(pick) : herb ? jar(pick) : '';
    const option = pick => button('kt-' + key + '-' + pick,
      shopping || herb ? illustration(pick) + '<span style="display:block">' + line(pick) + '</span>' : line(pick), 'at-gold');
    const end = `<p class="at-receipt" role="status">${line('end')}
      ${game.prize ? '<br>' + prizeText(game.prize) : ''}</p>
      ${slip ? button('kt-film', '🎬 ' + t('tale.coinsTitle') + ' →\u00a0🌷', 'at-mint') : ''}
      ${herb ? button('kt-sprig', '🎬 🌿 ' + line('sprig'), 'at-gold') : ''}
      ${next && unlocked(p, chapter + 1) ? button('kt-sell', next[2] + t(next[1] + 'title') + ' ›', 'at-mint') : ''}
      ${button('kt-exit', t('garden.visit'))}${button('kt-again', t('picnic.reset'))}`;
    const body = `<div class="at-card">
      ${slip ? shoppingSlip(key, game.hint) : herb ? counter(key) : shopping ? picnic(key, game.hint) : kiteScene(story, key, colour)}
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
        root.querySelector('svg').outerHTML = kiteScene(story, key, colour);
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
