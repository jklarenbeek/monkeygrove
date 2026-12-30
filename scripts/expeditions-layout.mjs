import assert from 'node:assert/strict';
import { playFromFerry } from './phone.mjs';

await playFromFerry('expeditions-layout', async ({ page, tap, size, errors }) => {
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  await tap('#trip-upper');
  await page.locator('.expedition-screen').waitFor();
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  const failures = [];
  const small = [[320, 568], [568, 320], [390, 844]];
  const all = [...small, [844, 390], [1280, 800], [1366, 640], [1024, 600]].map(size => [...size, 1.3]);
  for (const [width, height, letters] of [...all, ...small.map(size => [...size, 2])]) {
    await size(width, height);
    const results = await page.evaluate(async (letters) => {
      const { keepWhole } = await import('./src/wholewords.js');
      const { mission } = await import('./src/expeditions/cases.js');
      const { roles } = await import('./src/expeditions/book.js');
      const { views } = await import('./src/expeditions/views.js');
      const v = window.__game.scene, root = v.root;
      let total = 0;
      const bad = [];
      const review = (mode, key) => {
        root.dataset.view = mode;
        root.innerHTML = views[mode](v);
        keepWhole(root);
        total++;
        if (root.scrollWidth > root.clientWidth + 1) bad.push([key, 'width', root.scrollWidth]);
        for (const button of root.querySelectorAll('button')) {
          const r = button.getBoundingClientRect();
          if (r.x < 0 || r.right > innerWidth + 1 || r.width < 47.99 || r.height < 47.99
            || button.scrollWidth > button.clientWidth + 2) {
            bad.push([key, button.dataset.ex, r.x, r.width, r.height]);
          }
        }
      };
      const { prizeText } = await import('./src/atlas/seedprize.js');
      const { setLang } = await import('./src/i18n.js');
      const { languages } = await import('./src/locales.js');
      for (const lang of Object.keys(languages)) {
        setLang(lang);
        v.lang = lang;
        document.documentElement.style.setProperty('--text-scale', letters);
        document.documentElement.classList.toggle('large-text', letters >= 1.6);
        document.documentElement.classList.add('high-contrast', 'larger-text');
        v.grade = 8;
        v.prize = prizeText({ seed: 2, water: 1 }, false);
        review('grades', lang);
        review('harbour', lang);
        for (const role of roles) for (const grade of [6, 7, 8]) for (const hard of [false, true]) for (const round of [0, 1]) {
          v.quest = mission({ role, grade, hard, round }, lang);
          v.line = -1;
          const key = [lang, role, grade, hard, round].join('/');
          for (let i = 0; i < v.quest.stages.length; i++) {
            v.index = i;
            v.value = '999';
            review('puzzle', key + '/' + i);
          }
          review('win', key);
        }
      }
      return { total, count: bad.length, examples: bad.slice(0, 5) };
    }, letters);
    console.log(width, height, letters, JSON.stringify(results));
    if (results.count) failures.push([width, letters]);
  }
  assert.deepEqual(failures, []);
  assert.deepEqual(errors, []);
});
