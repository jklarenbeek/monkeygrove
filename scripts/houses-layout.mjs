// Walks to every house of Music Beach, then opens every screen in all languages, text sizes
// and levels, and measures it. SIZES="320x568 844x390" limits the run to some screens.
import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

await playFromStart('houses-layout', async ({ page, tap, size, errors }) => {
  await tap('#group-8');
  await tap('#age-12');
  await page.locator('#btn-atlas').waitFor();
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  await checkDoors(page);
  await page.evaluate(() => window.__game.switchTo('houses', { house: 'crab' }));
  const failures = [];
  for (const [width, height] of process.env.SIZES ? process.env.SIZES.split(' ').map(s => s.split('x').map(Number)) : [[320, 568], [568, 320], [360, 640], [844, 390], [1280, 800]]) {
    await size(width, height);
    const { bad, count } = await page.evaluate(async () => {
      const { keepWhole } = await import('./src/wholewords.js');
      const { setLang } = await import('./src/i18n.js');
      const { prepareLocale } = await import('./src/i18n/tables.js');
      const { languages } = await import('./src/locales.js');
      const { houses } = await import('./src/atlas/strand.js');
      const { deal, rounds } = await import('./src/houses/games.js');
      const { welcome, play, party } = await import('./src/houses/play.js');
      const { Rng } = await import('./src/rng.js');
      const { wishes } = await import('./src/houses/club/puzzles.js');
      const { rhythms } = await import('./src/houses/club/rhythms.js');
      const texts = await import('./src/houses/club/wishes.js');
      const { scene } = window.__game, { club } = scene, tap = id => document.querySelector(id).click();
      const bad = [], none = () => {}; let count = 0;
      for (const lang of Object.keys(languages)) {
        await prepareLocale(lang);
        setLang(lang);
        for (const scale of [1, 1.3, 2]) {
          document.documentElement.style.setProperty('--text-scale', scale);
          for (const [name, from] of [['larger-text', 1.15], ['large-text', 1.6]]) document.documentElement.classList.toggle(name, scale >= from);
          const view = (...name) => {
            count++;
            const tag = [lang, scale, ...name].join('/'), root = document.querySelector('.house-screen'), panel = root.querySelector('.hs-panel');
            keepWhole(root);
            if (root.scrollWidth > root.clientWidth + 1 || panel.scrollWidth > panel.clientWidth + 1) bad.push([tag, 'width', panel.scrollWidth, panel.clientWidth]);
            for (const b of root.querySelectorAll('button')) {
              b.scrollIntoView({ block: 'nearest' });
              const r = b.getBoundingClientRect();
              if (r.x < 0 || r.right > innerWidth + 1 || r.y < -1 || r.bottom > innerHeight + 1 || r.width < 43.9 || r.height < 43.9 || b.scrollWidth > b.clientWidth + 2) bad.push([tag, b.id || b.className + ' ' + b.textContent, ...[r.x, r.y, r.width, r.height].map(Math.round), b.scrollWidth, b.clientWidth]);
            }
          };
          for (const house of houses) {
            if (house.id !== 'crab') {
              welcome(house, { level: 3, plays: 21 });
              view('welcome', house.id);
            }
            for (let level = 0; level < 4; level++) {
              play(house, { rounds: rounds[house.id], houses, deal: () => deal[house.id](new Rng(level + house.id), level), onWin: none });
              view(house.id, level);
              document.querySelector('#house-hint').click();
              view(house.id, level, 'hint');
            }
          }
          party(houses[0], { bananas: 3, gift: true });
          view('party');
          // The Crab Club, with its own room around it.
          const game = (i, deal, ...name) => {
            const spec = club.game(i);
            club.deal = spec.deal;
            // Later rounds build on the drum of the first one.
            club.own[0] = 73;
            play(houses[0], { onWin: none, ...spec, deal });
            view(...name);
            tap('#house-hint');
            view(...name, 'hint');
          };
          for (let level = 0; level < 4; level++) {
            scene.choose(level);
            scene.open();
            view('menu', level);
            for (const i of [0, 2]) for (let round = 0; round < 4; round++) {
              game(i, () => club.deal(round), 'club', i, level, round);
            }
          }
          for (const [kind, numbers, goal] of [['back', [], 146], ['slide', [1], 146], ['rest', [], 182]]) game(0, () => ({ row: 1, kind, numbers, goal, four: false }), 'drum-reference', kind);
          for (const wish of wishes) game(1, () => ({ wish, guest: texts.guests[1], words: texts.wishes[wish.id], level: wish.levels.at(-1) }), 'wish', wish.id);
          for (const [k, r] of rhythms.entries()) game(3, () => ({ answer: r.id, options: [0, 1, 2, 3].map(n => rhythms[(k + n) % 12].id) }), 'rhythm', r.id);
          let saved = false;
          play(houses[0], {
            rounds: 1, houses, deal: none, onWin: () => saved && '🍌 +4 · 🌱 🌟 · 💧 +1',
            make: (_, { win }) => ({ ask: () => '', body: () => [], hint: () => win('🎵') }),
          });
          tap('#house-hint');
          view('retry');
          saved = true;
          tap('#house-retry');
          view('saved');
          Object.assign(scene, { gift: true, earnings: 7, seedReward: { seed: 8, water: 1 } });
          scene.celebrate(3);
          view('starflower');
          scene.seedReward = { seed: 1, water: 1 };
          scene.celebrate(0);
          view('keep');
          club.studio();
          view('studio');
          tap('#tool-mixer');
          view('mixer');
          club.book();
          tap('.cl-book button');
          view('book');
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

async function checkDoors(page) {
  // With every palm, parasol and house in place, each door can still be reached on foot.
  const closed = await page.evaluate(async () => {
    const { houses } = await import('./src/atlas/strand.js');
    const { buskers } = await import('./src/atlas/buskers.js');
    const { place, player } = window.__game, queue = [[player.x, player.z]], seen = new Set();
    for (const [x, z] of queue) {
      if (seen.has(x + ',' + z)) continue;
      seen.add(x + ',' + z);
      for (const [a, b] of [[x - 1, z], [x + 1, z], [x, z + 1], [x, z - 1]]) {
        const to = place.cellAt(a, b);
        if (to?.walk && place.canWalk(place.cellAt(x, z), to)) queue.push([a, b]);
      }
    }
    return [...houses, ...buskers.map(b => ({ ...b, z: b.z - 1 }))].filter(h => !seen.has(h.x + ',' + h.z)).map(h => h.id);
  });
  assert.deepEqual(closed, []);
}
