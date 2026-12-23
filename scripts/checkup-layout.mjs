import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

// Render the two reward states and a failed save with the real localised text.
await playFromStart('checkup-layout', async ({ page, tap, size, errors }) => {
  await tap('#group-8');
  await tap('#age-12');
  await page.locator('#btn-atlas').waitFor();
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  const failures = [];
  for (const [width, height] of [[320, 568], [568, 320], [360, 640], [844, 390], [1280, 800]]) {
    await size(width, height);
    const { bad, count } = await page.evaluate(async () => {
      const { setLang, prepareLocale } = await import('./src/i18n.js');
      const { languages } = await import('./src/locales.js');
      const { showCheckup } = await import('./src/screens/checkup.js');
      const { prizeText } = await import('./src/atlas/seedprize.js');
      const bad = [];
      let count = 0;
      for (const lang of Object.keys(languages)) {
        await prepareLocale(lang);
        setLang(lang);
        for (const scale of [1, 1.3, 2]) {
          document.documentElement.style.setProperty('--text-scale', scale);
          for (const seed of [null, 1, 8]) {
            const screen = showCheckup();
            screen.showDone(seed == null ? { retry() {} } :
              { receipt: prizeText({ bananas: 10, seed, water: 1 }), plant() {} }, () => {});
            const root = document.querySelector('#screens .screen');
            const buttons = [...root.querySelectorAll('button')];
            if (root.scrollWidth > root.clientWidth + 1 || buttons.length !== 2 ||
                !buttons.includes(document.activeElement) ||
                buttons.some(el => el.offsetHeight < 44 || el.scrollWidth > el.clientWidth + 1) ||
                buttons[0].getBoundingClientRect().bottom > buttons[1].getBoundingClientRect().top) {
              bad.push({ lang, scale, seed, overflow: root.scrollWidth - root.clientWidth });
            }
            count++;
          }
        }
      }
      return { bad, count };
    });
    failures.push(...bad);
    console.log(width, height, count, bad.length, bad.slice(0, 3));
  }
  assert.equal(failures.length, 0);
  assert.deepEqual(errors, []);
});
