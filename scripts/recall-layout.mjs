import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

// Exercise the memory book, both answer pads and both completion cards at every text scale.
await playFromStart('recall-layout', async ({ page, tap, size, errors, shot }) => {
  await tap('#group-4');
  await tap('#age-8');
  await page.locator('#btn-atlas').waitFor();
  const failures = [];
  for (const [width,height] of [[320,568],[568,320],[360,740],[844,390],[1280,800]]) {
    await size(width,height);
    const { bad, count } = await page.evaluate(async () => {
      const book = await import('./src/screens/memory.js');
      const { setLang } = await import('./src/i18n.js');
      const { languages } = await import('./src/locales.js');
      const { prizeText } = await import('./src/atlas/seedprize.js');
      const bad = [];
      let count = 0;
      for (const lang of Object.keys(languages)) for (const scale of [1,1.3,2]) {
        setLang(lang);
        document.documentElement.style.setProperty('--text-scale', scale);
        document.documentElement.classList.toggle('large-text', scale === 2);
        document.documentElement.classList.toggle('high-contrast', scale > 1);
        function check(stage) {
          const root = document.querySelector('#screens .screen');
          for (const a of root.getAnimations({ subtree:true })) if (Number.isFinite(a.effect.getTiming().iterations)) a.finish();
          const mark = [lang, scale, stage];
          count++;
          if (root.scrollWidth > root.clientWidth + 1 || /(?:result|garden|memory)\.[a-z]/.test(root.textContent)) bad.push([...mark,'root']);
          for (const el of root.querySelectorAll('button,.placement-eq,.placement-task,select')) {
            if (!el.getClientRects().length) continue;
            const r = el.getBoundingClientRect();
            if (r.left < -1 || r.right > innerWidth + 1 || r.top + root.scrollTop < -1 ||
              r.bottom + root.scrollTop > root.scrollHeight + 1 || el.scrollWidth > el.clientWidth + 2 ||
              el.scrollHeight > el.clientHeight + 2 || el.matches('button') && (r.height < 48 || r.width < 48)) {
              bad.push([...mark,el.id || el.className,r.width,r.height,el.clientWidth,el.clientHeight,el.scrollWidth,el.scrollHeight]);
            }
          }
        }
        book.showMemory({ anchors:[{ factKey:'7x8', lociId:'gemtree' }], loci:['gemtree','shop'],
          walkSteps:[2,5,10,3,4,6,7,8,9], probe:true });
        check('book');
        book.showWalkStep({ step:10, index:3, total:6, lociId:'gemtree', places:['shop','nest','mimi','gemtree','bakery','plaza'] });
        check('walk');
        book.showProbeItem({ index:7, total:8, a:7, b:8 });
        check('check');
        for (const seed of [1,8]) {
          const actions = { prize:prizeText({ seed, water:1 },false), onGarden() {}, onContinue() {} };
          book.showWalkDone({ ...actions, step:10, places:['shop','nest','mimi','gemtree','bakery','plaza'], correct:6, total:6, code:'MW10-6', bananas:21, points:6 });
          check('walk-reward');
          book.showProbeDone({ ...actions, n:8, ok:5, phase:'pre' });
          check('check-reward');
        }
      }
      return { bad, count };
    });
    failures.push(...bad);
    console.log(width,height,count,bad.length,bad.slice(0, 3));
    if (bad.length) await shot('review-' + width);
  }
  assert.deepEqual(errors,[]);
  assert.equal(failures.length,0);
});
