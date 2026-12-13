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
    const { market, exchange } = await import('./src/town/freight.js');
    const { saveCoast } = await import('./src/town/hex.js');
    const { settings, persistNow } = await import('./src/state.js');
    const g = window.__game, p = g.profile;
    Object.assign(settings(), { reduceMotion: false, phase: 'day', season: 'summer', weather: 'clear' });
    p.town = readTown();
    p.town.districts[0][7] = lot('shop', 3, 1);
    p.town.plans.push('wheel');
    p.town.districts[0][18] = lot('wheel', 1);
    for (const move of [[10,0,0],[5,1,0],[13,2,5,7],[11,0,0],[6,1,3]]) {
      if (!saveCoast(p, p.town, p.coasts, move, persistNow)) throw Error('Bad fixture');
    }
    for (const i of [0,1]) for (const action of ['pick','ship']) {
      if (!exchange(p, market(p), action, i, null, persistNow)) throw Error('Bad cargo');
    }
    for (const [cell, ref] of [[10,18],[5,6],[11,'garden'],[13,'district']]) {
      if (!saveCoast(p, p.town, p.coasts, undefined, persistNow, { cell, ref })) throw Error('Bad site');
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
  await traffic(page);
  const destinations = await page.evaluate(() => [...window.__game.place.landmarks.values()]
    .filter(mark => mark.ref != null).map(mark => mark.ref));
  assert.deepEqual(destinations, [6, 18, 'garden', 'district']);
  await tap('#btn-atlas');
  await tap('#coast');
  await tap('#hx-trade');
  await shot('market');
  await tap('#hx-back');
  await tap('#hx-back');
  await tap('#atlas-close');
  await walk(54,24);
  console.log('Walked out and back, picked a custom ground cell and opened the map from the beacon.');
  await layouts(page, size);
  assert.deepEqual(errors, []);
});

// Each moving vehicle must stay on the matching polyline. Observe real
// rendered frames over a bend. Movement has no economic side effects.
async function traffic(page) {
  const { moved, error, same } = await page.evaluate(async () => {
    const g = window.__game, place = g.place;
    const saved = JSON.stringify(g.profile.freight);
    const { centre } = await import('./src/town/hex.js');
    const vehicles = ['berry-cart','spring-boat'].map(n => place.group.getObjectByName(n));
    const first = vehicles.map(v => v.position.clone());
    const routes = [[9,10,11],[9,5,6]].map(row => row.map(i => {
      const c = centre(i), p = place.worldPos(c.x, c.z);
      p.y = .056;
      return p;
    }));
    const moved = [0,0];
    let error = 0;
    for (let frame = 0; frame < 60; frame++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      vehicles.forEach((v,i) => {
        moved[i] = Math.max(moved[i], v.position.distanceTo(first[i]));
        const [a,b,c] = routes[i];
        const gap = (p,q) => p.distanceTo(v.position) + q.distanceTo(v.position) - p.distanceTo(q);
        error = Math.max(error, Math.min(gap(a,b), gap(b,c)));
      });
    }
    return { moved, error, same: JSON.stringify(g.profile.freight) === saved };
  });
  assert(moved.every(n => n > .1));
  assert(error < .00001);
  assert(same);
  console.log('Both vehicles followed their own centre lines without changing stock', moved, error);
}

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
        for (const step of ['open', 'piece-2', 'designs', 'pick-garden', ...(loaded ? ['move'] : []),
          'back', 'trade', ...(loaded ? ['offer'] : [])]) {
          if (step === 'offer') document.querySelector('#fr-friend-2').click();
          else if (step !== 'open') document.querySelector('#hx-' + step).click();
          const root = document.querySelector('.hx-screen');
          count++;
          if (root.scrollWidth > root.clientWidth + 1) bad.push([lang,scale,'width']);
          for (const b of root.querySelectorAll('button')) {
            const r = b.getBoundingClientRect();
            if (r.x < 0 || r.right > innerWidth + 1 || r.width < 47.99 || r.height < 47.99 ||
              b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 2) bad.push([innerWidth,lang,scale,step,b.id]);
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
