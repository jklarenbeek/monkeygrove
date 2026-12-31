import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

// A full island in all seasons and hours, what it asks of a phone, the way to every stone of it, and every sheet
// of the sea in seven languages and three sizes of letters. Uses the development hook; scripts/sea-phone.mjs does not.
await playFromStart('sea-world', async ({ page, tap, size, errors, shot }) => {
  await tap('#group-4');
  await tap('#age-9');
  await page.locator('#btn-atlas').waitFor();
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  await doors(page, tap);
  await page.evaluate(async () => {
    const { put, write } = await import('./src/sea/isle.js'), { kits } = await import('./src/town/plan.js');
    const { settings } = await import('./src/state.js');
    const g = window.__game, p = g.profile;
    Object.assign(settings(), { reduceMotion: false, phase: 'day', season: 'summer', weather: 'clear' });
    const plan = ['home', 'flat', 'tree', 'porch', 'wood', 'home', 'home', 'shop', 'garden', 'wind', 'road', 'road', 'road', 'road', 'road',
      'factory', 'shop', 'spa', 'pool', 'wheel', 'stream', 'stream', 'stream', 'fountain', 'patch'];
    const land = plan.reduce((l, id, i) => put(l, i, { id, paint: i % 6, style: i % 3 }), Array(25).fill(null));
    p.town = { v: 1, plans: kits.filter(k => k.price).map(k => k.id), districts: [], current: 0 };
    p.sea = { ...p.sea, v: 1, isles: [write({ land, no: 0 }), null, null, null, null], shelf: [write({ land: land.toReversed().map(c => c && { ...c, sides: 'gggggg' }), no: 1 })] };
    await g.switchTo('isle', { n: 0 });
  });
  await page.waitForFunction(() => window.__game.mode === 'isle' && window.__game.place?.guests);
  await shot('summer', 1800);
  // The ducklings swim up and down the river, and never leave the water.
  const swim = await page.evaluate(async () => {
    const { middle } = await import('./src/sea/scene.js'), { place } = window.__game, line = [20, 21, 22].map(i => middle(i)).map(c => place.worldPos(c.x, c.z));
    const at = () => place.ducks.map(d => [d.position.x, d.position.z]), first = at();
    let off = 0;
    for (let i = 0; i < 60; i++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      for (const [x, z] of at()) off = Math.max(off, Math.abs(z - line[0].z), line[0].x - x, x - line[2].x);
    }
    return { ducks: first.length, moved: at().every(([x], i) => Math.abs(x - first[i][0]) > .05), off };
  });
  console.log('Ducklings', swim);
  assert(swim.ducks === 3 && swim.moved && swim.off < .01);
  const load = await page.evaluate(async () => {
    const g = window.__game, { info } = g.world.renderer;
    let draws = 0, triangles = 0;
    for (let i = 0; i < 20; i++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      draws = Math.max(draws, info.render.calls);
      triangles = Math.max(triangles, info.render.triangles);
    }
    return { draws, triangles };
  });
  console.log('A full island asks', load);
  assert(load.draws <= 60 && load.triangles <= 40000);
  const walk = await page.evaluate(() => {
    const { place, player } = window.__game, seen = new Set(), queue = [[player.x, player.z]];
    for (const [x, z] of queue) {
      if (seen.has(x + ',' + z)) continue;
      seen.add(x + ',' + z);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (place.cells[z + b]?.[x + a]?.walk) queue.push([x + a, z + b]);
    }
    const ground = place.cells.flatMap((row, z) => row.flatMap((c, x) => (c?.walk ? [x + ',' + z] : [])));
    return { all: ground.length, cut: ground.filter(at => !seen.has(at)).length };
  });
  console.log('Ground to walk on', walk);
  assert(walk.all > 150 && !walk.cut);
  for (const [season, phase, weather] of [['autumn', 'dusk', 'rain'], ['winter', 'night', 'snow'], ['spring', 'dawn', 'clear']]) {
    await page.evaluate(async sky => { Object.assign((await import('./src/state.js')).settings(), sky); }, { season, phase, weather });
    await shot(season, 1500);
  }
  await layouts(page, size);
  assert.deepEqual(errors, []);
});

// On foot the crane and every neighbour beside it lead to the sea, and the lighthouse to the market.
async function doors(page, tap) {
  // A neighbour who has had an order keeps a stall in the villages.
  await page.evaluate(() => { const g = window.__game; g.profile.townOrders = [7]; g.hub.buildHub(); });
  await page.waitForFunction(() => window.__game.place?.landmarks?.size > 20);
  const marks = await page.evaluate(() => [...window.__game.place.landmarks.values()]
    .filter(m => m.kind === 'partner' || m.kind === 'spot' && ['town', 'coast'].includes(m.id)).map(({ x, z, kind, id }) => ({ x, z, kind, id })));
  console.log('Doors on foot', marks.map(m => m.kind + ' ' + (m.id ?? '')).join(', '));
  assert(['town', 'coast'].every(id => marks.some(m => m.id === id)) && marks.length === 5);
  for (const { x, z, id } of marks) {
    await page.evaluate(([x, z]) => {
      const { player, place } = window.__game, near = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([a, b]) => [x + a, z + b]).find(([a, b]) => place.cells[b]?.[a]?.walk);
      player.setPlace(place, ...near);
    }, [x, z]);
    await page.waitForTimeout(400);
    await tap('#btn-action');
    await page.locator(id === 'coast' ? '#fr-load-0' : '.sea-screen').waitFor();
    await tap(id === 'coast' ? '#hx-back' : '#atlas-close');
    await page.locator('#btn-atlas').waitFor();
  }
  await page.evaluate(() => { delete window.__game.profile.townOrders; });
}

async function layouts(page, size) {
  let views = 0;
  const failures = [];
  for (const [w, h] of [[320, 568], [568, 320], [360, 640], [844, 390], [1280, 800]]) {
    await size(w, h);
    const { bad, count } = await page.evaluate(async () => {
      const { setLang } = await import('./src/i18n.js'), { prepareLocale } = await import('./src/i18n/tables.js'), { languages } = await import('./src/locales.js');
      const { build } = await import('./src/sea/build.js'), { openSea, openHarbour } = await import('./src/sea/sea.js'), { orders } = await import('./src/sea/orders.js');
      const { closeScreen } = await import('./src/screens/core.js');
      const g = window.__game, p = g.profile, sea = structuredClone(p.sea), visit = { game: g, n: 0, change() {}, leave() {} }, bad = [], none = () => {};
      const click = id => document.getElementById(id).click();
      let count = 0;
      for (const lang of Object.keys(languages)) for (const scale of [1, 1.3, 2]) {
        await prepareLocale(lang);
        setLang(lang);
        const root = document.documentElement;
        root.style.setProperty('--text-scale', scale);
        root.classList.toggle('high-contrast', scale > 1);
        root.classList.toggle('large-text', scale >= 1.6);
        const check = name => {
          count++;
          const sheet = document.querySelector('#screens .screen'), tag = [innerWidth, lang, scale, name];
          if (sheet.scrollWidth > sheet.clientWidth + 1) bad.push([...tag, 'width']);
          if (/undefined|NaN|\{\d\}/.test(sheet.textContent)) bad.push([...tag, 'text']);
          for (const b of sheet.querySelectorAll('button')) {
            const r = b.getBoundingClientRect();
            if (!r.width || b.classList.contains('sb-cell')) continue;
            if (r.left < -1 || r.right > innerWidth + 1 || r.width < 47.99 || r.height < 47.99 ||
              b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 2) bad.push([...tag, b.id]);
          }
        };
        openSea(g, none);
        check('sea');
        openHarbour(g, none);
        check('market');
        build(g, 0, 0, none);
        for (let i = 0; i < 5; i++) { click('sb-tab-' + i); check('tab-' + i); }
        click('sb-wishes'); check('wishes'); click('sb-close');
        click('sb-shelf'); check('shelf'); click('sb-close');
        click('sb-cell-5'); check('paint'); click('sb-move'); check('move'); click('sb-close');
        click('sb-cell-23'); click('sb-erase'); check('changed'); click('sb-back'); check('leave');
        for (const who of [0, 1, 2]) {
          for (const groep of [1, 7]) { p.curriculum.groep = groep; orders(visit, who); check('order-' + who); }
          p.sea = { ...sea, done: [7] };
          for (const seed of [1, 8]) { orders(visit, who, { bananas: 4, seed, water: 1 }); check('receipt-' + who); }
          p.sea = structuredClone(sea);
        }
        p.sea = { v: 1, isles: [null, null, null, null, null], shelf: [] };
        openSea(g, none); check('empty sea');
        openHarbour(g, none); check('empty market');
        build(g, 0, 0, none); check('empty table');
        p.sea = structuredClone(sea);
      }
      closeScreen();
      return { bad, count };
    });
    views += count;
    failures.push(...bad);
    console.log(w, h, count, bad.length, [...new Set(bad.map(([, lang, scale, ...at]) => [lang, scale, ...at].join(' ')))].slice(0, 24).join(', '));
  }
  assert.equal(failures.length, 0);
  console.log(views, 'sheets of the sea fit');
}
