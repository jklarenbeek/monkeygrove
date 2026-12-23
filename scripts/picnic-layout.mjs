import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

await playFromStart('picnic-layout', async ({ page, tap, size, errors, shot }) => {
  for (const id of ['group-4', 'age-9', 'btn-atlas', 'coast', 'hx-trade', 'fr-picnic']) await tap('#' + id);
  const failures = [];
  for (const [w,h] of [[320,568],[568,320],[360,640],[640,360],[1280,800]]) {
    await size(w,h);
    const result = await page.evaluate(async () => {
      const { setLang } = await import('./src/i18n.js');
      const { prepareLocale } = await import('./src/i18n/tables.js');
      const { languages } = await import('./src/locales.js');
      const { drawPicnic } = await import('./src/town/picnic.js');
      const { drawQuay } = await import('./src/town/quay.js');
      const { drawFares } = await import('./src/town/fares.js');
      const { cases: fares } = await import('./src/town/fare-cases.js');
      const { showMarket } = await import('./src/town/market.js');
      const { chartFor } = await import('./src/town/hex.js');
      const { readTown } = await import('./src/town/plan.js');
      const { deal } = await import('./src/town/loaves.js');
      const root = document.querySelector('.hx-screen'), p = window.__game.profile;
      const tiles = readTown(p.town).districts[0], state = chartFor(p, 0, tiles);
      const full = { ...deal(), sold: [2,2] };
      const lock = { ...deal('lock'), sold: [1,1] };
      const pact = { ...deal('pact'), sold: [2,0] };
      const oven = { ...deal('oven', 1), sold: [2,2] };
      const cases = [
        { market: true }, ...fares.flatMap((_, index) => [{ index }, { index, hint: true, error: true }]),
        { index: fares.length, prize: { bananas: 2, water: 1, seed: 1 } },
        { round: deal() }, { round: full }, { round: deal('late') },
        { round: deal('lock') }, { round: lock }, { round: pact, hint: 'both' },
        { round: full, before: lock, hint: 'one', error: true },
        { round: full, before: pact, done: true, prize: { bananas: 2, water: 1, seed: 1 } },
        { round: deal('oven'), setup: 'access' }, { round: deal('oven'), setup: 'price' },
        { round: { ...deal('club'), sold: [2,2] }, before: full }, { round: oven, before: full },
        ...['choose', 'home', 'fund', 'built'].map(phase => ({
          phase, source: { paused: false }, fees: true, credit: true, missed: true,
          before: { homes: [{left: 8}, {left: 14}], left: 2 },
          error: phase === 'fund', prize: { bananas: 2, water: 1, seed: 1 },
        })),
      ];
      for (const sample of [...cases]) {
        if (sample.prize && (!sample.phase || sample.phase === 'built')) {
          cases.push({ ...sample, prize: { bananas: 2, water: 1, seed: 8 } });
          cases.push({ ...sample, prize: null });
        }
      }
      const bad = [];
      let count = 0;
      for (const lang of Object.keys(languages)) for (const scale of [1,1.3,2]) {
        await prepareLocale(lang);
        setLang(lang);
        document.documentElement.style.setProperty('--text-scale', scale);
        document.documentElement.classList.toggle('high-contrast', scale > 1);
        document.documentElement.classList.toggle('large-text', scale >= 1.6);
        for (const [i,picnic] of cases.entries()) {
          if (picnic.market) showMarket({ root, p, state, tiles, id: 0, rotation: 0 });
          else if (picnic.index != null) drawFares({ root, fares: picnic, p });
          else if (picnic.phase) drawQuay({ root, quay: picnic, p });
          else drawPicnic({ root, picnic, p });
          count++;
          const tag = [lang, scale, i];
          const canPlant = !!picnic.prize && (!picnic.phase || picnic.phase === 'built');
          if (root.querySelectorAll('#hx-plant').length !== Number(canPlant)) bad.push([...tag, 'plant']);
          if (root.scrollWidth > root.clientWidth + 1 || /(?:fare|picnic|quay)\.[a-z]|undefined|NaN/.test(root.textContent)) {
            bad.push([...tag, 'root']);
          }
          for (const b of root.querySelectorAll('button')) {
            const r = b.getBoundingClientRect();
            // Focusing the prize can scroll long receipts. Measure the other
            // controls in content coordinates and the prize in the viewport.
            if (b.id === 'hx-plant' && (r.top < -1 || r.bottom > innerHeight + 1 || b !== document.activeElement)) {
              bad.push([...tag, 'plant visibility', r.top, r.bottom]);
            }
            if (r.left < 0 || r.right > innerWidth + 1 || r.width < 47.99 || r.height < 47.99
              || b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 2
              || r.top + root.scrollTop < -1 || r.bottom + root.scrollTop > root.scrollHeight + 1) bad.push([...tag, b.id, r.x, r.y, r.width, r.height]);
          }
        }
      }
      return { bad, count };
    });
    failures.push(...result.bad);
    console.log(w,h,result.count,result.bad.length,result.bad.slice(0, 3));
    await shot('w' + w);
  }
  assert.deepEqual(errors, []);
  assert.equal(failures.length, 0);
});
