import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

async function enterAtlas(page, tap) {
  await tap('#group-8');
  await tap('#age-12');
  await page.locator('#btn-atlas').waitFor();
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
}

await playFromStart('atlas-layout', async ({ page, tap, size, errors }) => {
  await enterAtlas(page, tap);
  const failures = [];
  for (const [width, height] of [[320, 568], [568, 320], [360, 640], [844, 390], [820, 1180], [1024, 768], [1280, 800], [1366, 640], [1024, 600]]) {
    await size(width, height);
    const results = await page.evaluate(measureAtlas);
    failures.push(...results.bad);
    console.log(width, height, results.count, results.bad.length, results.bad.slice(0, 4));
  }
  assert.deepEqual(errors, []);
  assert.equal(failures.length, 0);
});

// Runs inside Chromium on each simulated screen.
async function measureAtlas() {
  const { puzzle } = await import('./src/atlas/academy.js');
  const { setLang } = await import('./src/i18n.js');
  const { languages } = await import('./src/locales.js');
  const g = window.__game, bad = [];
  // Check the fully unlocked garden too, with all island tabs in view.
  for (const id of ['tide', 'garden', 'stump', 'vines']) g.profile.groveLand.plots[id].flags = 12;
  let count = 0;
  for (const lang of Object.keys(languages)) for (const scale of [1, 1.3, 2]) {
    setLang(lang);
    document.documentElement.style.setProperty('--text-scale', scale);
    document.documentElement.classList.toggle('high-contrast', scale > 1);
    document.documentElement.classList.toggle('large-text', scale >= 1.6);
    const view = (name, selector) => {
      if (selector) document.querySelector(selector).click();
      const root = document.querySelector('.at-screen,.dress');
      count++;
      const tag = [lang, scale, name].join('/');
      if (root.scrollWidth > root.clientWidth + 1) bad.push([tag, 'width', root.scrollWidth]);
      for (const b of root.querySelectorAll('button')) {
        const r = b.getBoundingClientRect();
        if (!r.width && !r.height) continue;
        if (r.x < 0 || r.right > innerWidth + 1 || r.width < 47.99 || r.height < 47.99
          || b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 2) {
          bad.push([tag, b.id, r.x, r.width, r.height]);
        }
      }
    };
    g.atlas.showMap(g);
    view('map');
    view('more', '#more');
    view('group', '#school');
    view('age', '#group-8');
    // The first steps of a new explorer end in the same dressing room.
    g.atlas.welcome(g, () => {});
    view('name');
    view('first-group', '#name-next');
    view('first-age', '#group-8');
    view('first-dress', '#age-12');
    document.querySelector('#tab-looks').click();
    view('first-price', '#looks-5');
    g.mirror?.dispose();
    delete g.profile.flags.needsWelcome;
    g.atlas.showMap(g);
    view('wardrobe', '#wardrobe');
    view('favourite', '#dr-heart');
    view('saved', '#part-saved');
    view('outfits', '#part-looks');
    view('expensive', '#looks-5');
    view('undo', '#dr-undo');
    for (const [tab, sub] of [['creature', 'fur'], ['hat'], ['face', 'paint'], ['coat', 'scarf'], ['back', 'trail']]) {
      view(tab, '#tab-' + tab);
      if (sub) view(sub, '#part-' + sub);
    }
    view('back-to-map', '#atlas-close');
    g.atlas.showMap(g);
    for (let k = 0; k < 6; k++) {
      g.profile.groveLand.stars = k;
      g.profile.groveLand.seedTypes = k === 5 ? 255 : 1;
      view('stars-' + k, '#academy');
      for (const digit of String(puzzle(k, lang).answer)) document.querySelector('#digit' + digit).click();
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); };
      try { view('academy-retry-' + k, '#check'); }
      finally { Storage.prototype.setItem = write; }
      if (!document.querySelector('#check:focus')) bad.push([lang, scale, k, 'missing retry']);
      view('academy-receipt-' + k, '#check');
      if (!document.querySelector('#academy-plant')) bad.push([lang, scale, k, 'missing seed']);
      g.atlas.showMap(g);
    }
    view('garden', '#my-plot');
    g.profile.groveLand.seedTypes = 1;
    view('starter-flower-garden', '#flower-garden');
    g.profile.groveLand.seedTypes = 255;
    g.profile.groveLand.plots.home.flowers = Array.from({ length: 25 }, (_, i) => 1 + i % 8);
    g.atlas.openGarden(g);
    view('expanded-flower-garden');
    const home = g.profile.groveLand.plots.home;
    home.goal = 0;
    g.profile.bananas = 7;
    home.crop = 3;
    home.watered = true;
    g.atlas.showMap(g);
    view('harvest-choices', '#my-plot');
    view('share-harvest', '#trade-1');
    view('harvest-back', '#atlas-close');
    view('sell-harvest', '#trade-0');
    document.querySelector('#atlas-close').click();
    home.crop = 0;
    home.watered = false;
    g.atlas.showMap(g);
    view('garden', '#my-plot');
    view('build', '#design');
    g.profile.bananas = 25;
    view('goal-ready', '#garden');
    view('goal-purchase', '#design');
    delete home.goal;
    home.owned = 4;
    view('market-stall', '#garden');
    g.profile.flags.bike = { wait: false, storm: false, quiet: true, helped: false };
    for (const id of ['bike','answer-14','bike-now','bike-storm','bike-rewind','bike-wait',
      'answer-10','bike-now','bike-storm','bike-quiet','bike-hint','answer-2','bike-busy','answer-8']) {
      view('budget-' + id, '#' + id);
    }
    home.owned = 0;
    g.profile.bananas = 8;
  }
  return { bad, count };
}
