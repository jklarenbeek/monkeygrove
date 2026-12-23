import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

await playFromStart('credit-layout', async ({ page, tap, size, errors }) => {
  for (const id of ['group-8','age-12','btn-atlas','my-plot']) await tap('#' + id);
  const failures = [];
  for (const [w,h] of [[320,568],[568,320],[360,640],[640,360],[1280,800]]) {
    await size(w,h);
    const result = await page.evaluate(async () => {
      const { setLang } = await import('./src/i18n.js');
      const { languages } = await import('./src/locales.js');
      const { trailer } = await import('./src/atlas/trailer.js');
      const g = window.__game, bad = [];
      g.profile.flags.trailer = { route: 'save', storm: false, helped: false };
      let count = 0;
      for (const lang of Object.keys(languages)) for (const scale of [1,1.3,2]) {
        setLang(lang);
        document.documentElement.style.setProperty('--text-scale', scale);
        document.documentElement.classList.toggle('high-contrast', scale > 1);
        document.documentElement.classList.toggle('large-text', scale >= 1.6);
        trailer(g, () => {});
        for (const action of ['','short','storm',3,'reset','save','regular',24,'next','reset',
          'long','storm','hint',0,'next','next','next','next','compare','higher','longer','pay-7','pay-4']) {
          if (action !== '') document.getElementById((typeof action === 'number' ? 'answer-' : 'loan-') + action).click();
          const root = document.querySelector('.at-screen');
          const tag = [lang, scale, action];
          count++;
          if (root.scrollWidth > root.clientWidth + 1 || /loan\.|undefined|NaN/.test(root.textContent)) bad.push([...tag, 'root']);
          for (const b of root.querySelectorAll('button')) {
            const r = b.getBoundingClientRect();
            if (r.left < 0 || r.right > innerWidth + 1 || r.width < 47.99 || r.height < 47.99
              || b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 2
              || r.top + root.scrollTop < -1 || r.bottom + root.scrollTop > root.scrollHeight + 1) bad.push([...tag, b.id]);
          }
        }
      }
      return { bad, count };
    });
    failures.push(...result.bad);
    console.log(w,h,result.count,result.bad.length,result.bad.slice(0, 3));
  }
  assert.deepEqual(errors, []);
  assert.equal(failures.length, 0);
});
