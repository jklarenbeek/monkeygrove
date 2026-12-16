// Walks to every house of Music Beach, then opens every screen in all languages, text sizes
// and levels, and measures it. SIZES="320x568 844x390" limits the run to some screens.
import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

await playFromStart('houses-layout', async ({ page, tap, size, errors }) => {
  await tap('#group-8');
  await tap('#age-12');
  await page.locator('#btn-atlas').waitFor();
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  // With every palm, parasol and house in place, each door can still be reached on foot.
  const closed = await page.evaluate(async () => {
    const { houses } = await import('./src/atlas/strand.js');
    const { place, player } = window.__game, queue = [[player.x, player.z]], seen = new Set();
    for (const [x, z] of queue) {
      if (seen.has(x + ',' + z)) continue;
      seen.add(x + ',' + z);
      for (const [a, b] of [[x - 1, z], [x + 1, z], [x, z + 1], [x, z - 1]]) {
        const to = place.cellAt(a, b);
        if (to?.walk && place.canWalk(place.cellAt(x, z), to)) queue.push([a, b]);
      }
    }
    return houses.filter(h => !seen.has(h.x + ',' + h.z)).map(h => h.id);
  });
  assert.deepEqual(closed, []);
  await page.evaluate(() => window.__game.switchTo('houses', { house: 'crab' }));
  const failures = [];
  for (const [width, height] of process.env.SIZES ? process.env.SIZES.split(' ').map(s => s.split('x').map(Number)) : [[320, 568], [568, 320], [360, 640], [844, 390], [1280, 800]]) {
    await size(width, height);
    const { bad, count } = await page.evaluate(async () => {
      const { setLang } = await import('./src/i18n.js');
      const { prepareLocale } = await import('./src/i18n/tables.js');
      const { languages } = await import('./src/locales.js');
      const { houses } = await import('./src/atlas/strand.js');
      const { deal, rounds } = await import('./src/houses/games.js');
      const { welcome, play, party, mix } = await import('./src/houses/play.js');
      const { Rng } = await import('./src/rng.js');
      const bad = [], none = () => {};
      let count = 0;
      for (const lang of Object.keys(languages)) {
        await prepareLocale(lang);
        setLang(lang);
        for (const scale of [1, 1.3]) {
          document.documentElement.style.setProperty('--text-scale', scale);
          const view = (...name) => {
            count++;
            const tag = [lang, scale, ...name].join('/'), root = document.querySelector('.house-screen'), panel = root.querySelector('.hs-panel');
            if (root.scrollWidth > root.clientWidth + 1 || panel.scrollWidth > panel.clientWidth + 1) bad.push([tag, 'width', panel.scrollWidth, panel.clientWidth]);
            for (const b of root.querySelectorAll('button')) {
              b.scrollIntoView({ block: 'nearest' });
              const r = b.getBoundingClientRect();
              if (r.x < 0 || r.right > innerWidth + 1 || r.y < -1 || r.bottom > innerHeight + 1 || r.width < 43.9 || r.height < 43.9 || b.scrollWidth > b.clientWidth + 2) bad.push([tag, b.id || b.className + ' ' + b.textContent, ...[r.x, r.y, r.width, r.height].map(Math.round), b.scrollWidth, b.clientWidth]);
            }
          };
          for (const house of houses) {
            welcome(house, { level: 3, plays: 21, onMix: house.id === 'crab' ? none : null });
            view('welcome', house.id);
            for (let level = 0; level < 4; level++) {
              play(house, { rounds: rounds[house.id], houses, deal: () => deal[house.id](new Rng(level + house.id), level), onWin: none });
              view(house.id, level);
              document.querySelector('#house-hint').click();
              view(house.id, level, 'hint');
            }
          }
          party(houses[0], { bananas: 3, gift: true });
          view('party');
          mix(houses[0], { houses });
          view('desk');
        }
      }
      return { bad, count };
    });
    console.log(width + '×' + height, 'views', count, 'problems', bad.length);
    failures.push(...bad.map(b => [width + '×' + height, ...b].join(' · ')));
  }
  assert.deepEqual([...new Set(failures)].slice(0, 60), []);
  assert.deepEqual(errors, []);
});
