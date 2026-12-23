// Real picking and weather on a busy synthetic district. The installed
// counterpart uses no development hook and earns its own plans.
import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

await playFromStart('life-world', async ({ page, tap, size, shot, errors }) => {
  await tap('#group-6');
  await tap('#age-10');
  await page.locator('#btn-atlas').waitFor();
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  await size(844, 390);
  await page.evaluate(async () => {
    const { starter, lot, kits } = await import('./src/town/plan.js');
    const { settings } = await import('./src/state.js');
    const g = window.__game, street = starter(0);
    Object.assign(settings(), { reduceMotion: false, phase: 'day', season: 'summer', weather: 'clear' });
    Object.assign(street, {
      1: lot('flat'), 3: lot('wood'), 8: lot('wheel'), 9: lot('factory'), 13: lot('road'), 14: lot('road'),
      15: lot('porch'), 17: lot('spa', 3, 1), 18: lot('garden'), 19: lot('park'), 24: lot('tree'),
    });
    g.profile.town = { v: 1, current: 0, plans: kits.filter(k => k.price).map(k => k.id), districts: [street, starter(1)] };
    g.lastHubEntry = { x: 67, z: 32, type: 'landing' };
    g.hub.buildHub();
  });
  const point = async (x, z, y) => page.evaluate(([x, z, y]) => {
    const g = window.__game;
    const pos = g.world.screenPos(g.place.worldPos(x, z, y));
    const picked = g.input.pickCell(pos.x, pos.y);
    return { ...pos, picked };
  }, [x, z, y]);
  await shot('neighbourhood', 2200);
  for (const [x, z, h, activity] of [[67, 34, .36, 'spa'], [69, 30, 1.08, 'wheel']]) {
    const pos = await point(x, z, h);
    console.log('Tap', activity, pos);
    assert.deepEqual([pos.picked.x, pos.picked.z], [x, z]);
    await page.touchscreen.tap(pos.x, pos.y);
    await shot(activity + '-offer');
    await page.locator('#invite').waitFor();
    await tap('#invite');
    await page.waitForFunction(id => {
      const guest = window.__game.place.residents[0];
      return guest.away && guest.stop?.id === id && guest.hero.scale.x < .7;
    }, activity, { timeout: 27000 });
    await shot(activity, 600);
  }
  const sky = async (phase, weather) => {
    await page.evaluate(async ([phase, weather]) => {
      const { settings } = await import('./src/state.js');
      Object.assign(settings(), { phase, weather });
    }, [phase, weather]);
    await page.waitForFunction(([phase, weather]) => {
      const r = window.__game.place.routine;
      return r.phase === phase && r.weather === weather;
    }, [phase, weather]);
    await shot(weather + '-' + phase, 800);
  };
  await sky('day', 'storm');
  assert(await page.evaluate(() => window.__game.place.residents.every(r => !r.away || r.stop?.id === 'porch')));
  await sky('night', 'clear');
  const stops = await page.evaluate(() => window.__game.place.residents.map(r => r.away ? r.stop.id : null));
  assert.deepEqual(stops, [null, null, 'shop']);
  await sky('day', 'clear');
  await page.evaluate(() => {
    const g = window.__game;
    g.player.setPlace(g.place, 62, 32);
    g.player.pathTo(52, 32);
  });
  await page.waitForFunction(() => window.__game.player.x === 52 && !window.__game.player.hopping, null, { timeout: 25000 });
  await shot('crossed');
  await page.evaluate(() => window.__game.player.pathTo(64, 32));
  await page.waitForFunction(() => window.__game.player.x === 64 && !window.__game.player.hopping, null, { timeout: 25000 });
  await shot('back');
  console.log('Both sides of the physical bridge are reachable.');
  await layouts(page, size);
  assert.deepEqual(errors, []);
});

async function layouts(page, size) {
  let views = 0;
  for (const [w, h] of [[320, 568], [568, 320], [360, 640], [844, 390], [1280, 800]]) {
    await size(w, h);
    const result = await page.evaluate(async () => {
      const g = window.__game;
      const { setLang } = await import('./src/i18n.js');
      const { orders } = await import('./src/town/orders.js');
      const { closeScreen } = await import('./src/screens/core.js');
      const bad = [];
      let count = 0;
      for (const lang of ['nl', 'en']) for (const scale of [1, 1.3]) {
        setLang(lang);
        document.documentElement.style.setProperty('--text-scale', scale);
        document.documentElement.classList.toggle('high-contrast', scale > 1);
        const check = name => {
          count++;
          const root = document.querySelector('.at-screen');
          if (root.scrollWidth > root.clientWidth + 1) bad.push([name, lang, scale, 'width']);
          for (const b of root.querySelectorAll('button')) {
            const r = b.getBoundingClientRect();
            if (r.x < 0 || r.right > innerWidth + 1 || r.width < 47.99 || r.height < 47.99 ||
              b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 2) bad.push([name, lang, scale, b.id]);
          }
        };
        g.atlas.showMap(g);
        check('map');
        for (const i of [undefined, 5, 8, 17]) { orders(g, { i }); check('visit-' + i); }
        for (const who of [0, 1, 2]) {
          for (const group of [1, 7]) {
            g.profile.curriculum.groep = group;
            orders(g, { who });
            check('job-' + who);
          }
          g.profile.townOrders = [7];
          orders(g, { who });
          check('receipt-' + who);
          for (const seed of [1, 8]) {
            orders(g, { who, paid: { seed, water: 1 } });
            check('seed-' + seed + '-' + who);
          }
          delete g.profile.townOrders;
        }
      }
      closeScreen();
      return { bad, count };
    });
    views += result.count;
    assert.deepEqual(result.bad, []);
  }
  console.log(views, 'town, order and map layouts passed');
}
