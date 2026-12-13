import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

// Seed a busy, painted street in a disposable development profile. The
// installed journey earns each turn separately without direct game access.
await playFromStart('hex-world', async ({ page, tap, size, errors, shot }) => {
  await tap('#group-4');
  await tap('#age-9');
  await page.locator('#btn-atlas').waitFor();
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  await size(844,390);
  await page.evaluate(async () => {
    const { readTown, lot } = await import('./src/town/plan.js');
    const { saveCoast } = await import('./src/town/hex.js');
    const { settings, persistNow } = await import('./src/state.js');
    const g = window.__game, p = g.profile;
    Object.assign(settings(), { reduceMotion: false, phase: 'day', season: 'summer', weather: 'clear' });
    p.town = readTown();
    p.town.districts[0][7] = lot('shop', 3, 1);
    for (const move of [[10,0,0],[5,1,0],[13,2,5,7],[11,0,0],[6,1,3]]) {
      if (!saveCoast(p, p.town, p.coasts, move, persistNow)) throw Error('Bad fixture');
    }
    g.lastHubEntry = { x: 54, z: 24, type: 'landing' };
    g.hub.buildHub();
  });
  const reach = async (x,z) => {
    await page.waitForFunction(([x,z]) => {
      const p = window.__game.player;
      return p.x === x && p.z === z && !p.hopping;
    }, [x,z], { timeout: 35000 });
  };
  const walk = async (x,z) => {
    await page.evaluate(([x,z]) => window.__game.player.pathTo(x,z), [x,z]);
    await reach(x,z);
  };
  await walk(60,24);
  await shot('bridge', 1200);
  const point = async (x, z, y) => page.evaluate(([x,z,y]) => {
    const g = window.__game;
    const pos = g.world.screenPos(g.place.worldPos(x,z,y));
    const picked = g.input.pickCell(pos.x, pos.y);
    return { ...pos, picked };
  }, [x,z,y]);
  const ground = await point(60,26,0);
  assert.deepEqual([ground.picked.x, ground.picked.z], [60,26]);
  await page.touchscreen.tap(ground.x, ground.y);
  await reach(60,26);
  const lamp = await point(61,24,1.65);
  assert.deepEqual([lamp.picked.x, lamp.picked.z], [61,24]);
  await page.touchscreen.tap(lamp.x, lamp.y);
  await page.locator('#hx-cell-6').waitFor();
  await tap('#hx-back');
  await walk(72,25);
  await shot('town', 500);
  await walk(54,24);
  console.log('Walked out and back, picked a custom ground cell and opened the map from the beacon.');
  await layouts(page, size);
  assert.deepEqual(errors, []);
});

async function layouts(page, size) {
  let views = 0;
  for (const [w,h] of [[320,568],[568,320],[360,640],[844,390],[1280,800]]) {
    await size(w,h);
    const { bad, count } = await page.evaluate(async () => {
      const { setLang } = await import('./src/i18n.js');
      const { shore } = await import('./src/town/shore.js');
      const { closeScreen } = await import('./src/screens/core.js');
      const g = window.__game, bad = [], saved = g.profile.coasts;
      let count = 0;
      for (const lang of ['en','nl']) for (const scale of [1,1.3]) for (const loaded of [true,false]) {
        setLang(lang);
        document.documentElement.style.setProperty('--text-scale', scale);
        document.documentElement.classList.toggle('high-contrast', scale > 1);
        g.profile.coasts = loaded ? saved : undefined;
        shore(g, closeScreen);
        for (const step of ['open', 'piece-2']) {
          if (step === 'piece-2') document.querySelector('#hx-piece-2').click();
          const root = document.querySelector('.hx-screen');
          count++;
          if (root.scrollWidth > root.clientWidth + 1) bad.push([lang,scale,'width']);
          for (const b of root.querySelectorAll('button')) {
            const r = b.getBoundingClientRect();
            if (r.x < 0 || r.right > innerWidth + 1 || r.width < 47.99 || r.height < 47.99 ||
              b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 2) bad.push([innerWidth,lang,scale,b.id]);
          }
        }
        closeScreen();
      }
      g.profile.coasts = saved;
      return { bad, count };
    });
    views += count;
    assert.deepEqual(bad, []);
  }
  console.log(views, 'coast layouts passed');
}
