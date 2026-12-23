// Walks to every hour of the island clock, then opens every clock screen in all languages, text
// sizes and stages of the story, and measures it. SIZES="320x568" limits the run to some screens.
import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

await playFromStart('clock-layout', async ({ page, tap, size, errors, shot }) => {
  await tap('#group-8');
  await tap('#age-12');
  await page.locator('#btn-atlas').waitFor();
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  // Each stage of the story: nothing told, one quarter, everything.
  await page.evaluate(() => {
    window.__tell = async list => {
      const { createLanguageState } = await import('./src/language/state.js');
      const { playerCourse } = await import('./src/language/curricula.js');
      const { settings } = await import('./src/state.js');
      const p = window.__game.profile, region = playerCourse(settings().lang, p.language), course = createLanguageState(region);
      course.books = course.books.map((b, i) => list.includes(8 + i) ? { ...b, level: region.years[0], seed: 5, last: 1, seen: 1 } : b);
      p.language = { v: 2, courses: { [region.id]: course }, gifts: [8, 9, 10].map(i => Number(list.includes(i))) };
      p.voyage = { v: 1, chapters: Array.from({ length: 8 }, (_, i) => list.includes(i) ? { seen: 1, last: 1, step: 0 } : {}), recent: [] };
      p.chorus = list.includes(11) ? { v: 1, plays: Array(7).fill(1), solo: [], bar: [1, 1, 2, 4], tune: [0, 1, 2, 3, 4, 3, 2, 0] } : undefined;
      delete p.clock;
    };
  });
  // With every palm, lamp and landmark in place, each hour can still be reached on foot.
  for (const struck of [false, true]) {
    const closed = await page.evaluate(async struck => {
      const g = window.__game;
      await window.__tell(struck ? [...Array(12).keys()] : []);
      g.hub.buildHub();
      const { places, hidden } = await import('./src/atlas/dial.js');
      const { spots } = await import('./src/atlas/hours.js');
      const { houses } = await import('./src/atlas/strand.js');
      const { place, player } = g, queue = [[player.x, player.z]], seen = new Set();
      for (const [x, z] of queue) {
        if (seen.has(x + ',' + z)) continue;
        seen.add(x + ',' + z);
        for (const [a, b] of [[x - 1, z], [x + 1, z], [x, z + 1], [x, z - 1]]) {
          const to = place.cellAt(a, b);
          if (to?.walk && place.canWalk(place.cellAt(x, z), to)) queue.push([a, b]);
        }
      }
      const near = p => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => seen.has(p.x + a + ',' + (p.z + b)));
      const bad = [...places, ...Object.values(spots), ...houses].filter(p => p.x && !near(p)).map(p => p.id);
      if (near(hidden) !== struck) bad.push('hour');
      return bad;
    }, struck);
    assert.deepEqual(closed, [], struck ? 'after thirteen' : 'before thirteen');
  }
  const failures = [];
  const sizes = process.env.SIZES ? process.env.SIZES.split(' ').map(s => s.split('x').map(Number)) : [[320, 568], [568, 320], [360, 640], [844, 390], [1280, 800]];
  for (const [width, height] of sizes) {
    await size(width, height);
    const { bad, count } = await page.evaluate(measureClock);
    failures.push(...bad);
    console.log(width, height, count, bad.length, JSON.stringify(bad.slice(0, 6)));
    for (const page_ of ['clock', 'wheels']) {
      await page.evaluate(async name => {
        document.documentElement.style.setProperty('--text-scale', 1);
        document.documentElement.classList.remove('high-contrast');
        (await import('./src/clock/clock.js'))[name](window.__game, () => {});
      }, page_);
      await shot([page_, width, height].join('-'));
    }
    await page.evaluate(() => {
      window.__game.profile.clock.seen = 8191;
      window.__game.atlas.showMap(window.__game);
    });
    await shot(['map', width, height].join('-'));
  }
  assert.deepEqual(errors, []);
  assert.equal(failures.length, 0);
});

async function measureClock() {
  const denied = action => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); };
    try { action(); } finally { Storage.prototype.setItem = write; }
  };
  const { setLang } = await import('./src/i18n.js');
  const { prepareLocale } = await import('./src/i18n/tables.js');
  const { languages } = await import('./src/locales.js');
  const pages = await import('./src/clock/clock.js');
  const g = window.__game, bad = [], none = () => {}, click = id => document.querySelector(id).click();
  let count = 0;
  for (const lang of Object.keys(languages)) {
    await prepareLocale(lang);
    setLang(lang);
    for (const scale of [1, 1.3]) {
      document.documentElement.style.setProperty('--text-scale', scale);
      document.documentElement.classList.toggle('high-contrast', scale > 1);
      const view = name => {
        count++;
        const tag = [lang, scale, name].join('/'), root = document.querySelector('.ck-screen,.at-screen');
        if (root.scrollWidth > root.clientWidth + 1) bad.push([tag, 'width', root.scrollWidth]);
        for (const b of root.querySelectorAll('button')) {
          const r = b.getBoundingClientRect();
          if (r.x < 0 || r.right > innerWidth + 1 || r.width < 43.9 || r.height < 47.9 || b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 2) bad.push([tag, b.id, r.x, r.width, r.height]);
        }
      };
      for (const [stage, list] of [['none', []], ['quarter', [0, 1, 8]], ['all', [...Array(12).keys()]]]) {
        await window.__tell(list);
        g.profile.clock = { v: 1, seen: 8191, stars: [] }; // The map opens at once.
        g.atlas.showMap(g);
        if (!document.querySelector('.at-chart')) bad.push([stage, 'no map']);
        view(stage + '/map');
        delete g.profile.clock;
        pages.clock(g, none);
        view(stage + '/clock');
        denied(() => {
          for (const id of [...document.querySelectorAll('.ck-times button')].map(b => b.id)) {
            if (document.getElementById(id)) click('#' + id);
          }
        });
        view(stage + '/time-retry');
        click('#ck-retry');
        view(stage + '/time');
        if (!list.length) continue;
        pages.strike(g, none);
        view(stage + '/strike');
        pages.wheels(g, none);
        view(stage + '/wheels');
        click('#ck-hint');
        view(stage + '/hint');
        denied(() => {
          for (let i = 0; i < 12 && !document.querySelector('#ck-next,#ck-retry'); i++) {
            click('#ck-hint');
            click('.ck-wheels .look');
          }
        });
        view(stage + '/star-retry');
        click('#ck-retry');
        view(stage + '/star');
        if (list.length > 11) { pages.unwritten(g, none); view(stage + '/hour'); }
      }
    }
  }
  setLang('nl');
  return { bad, count };
}
