import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

// Check the tallest possible receipt as well as a failed write. Test the
// actual result overlay, including a hat, optional wonder and long seed name.
await playFromStart('chamber-layout', async ({ page, tap, size, errors, shot }) => {
  await tap('#group-4');
  await tap('#age-8');
  await page.locator('#btn-atlas').waitFor();
  const failures = [];
  for (const [width,height] of [[320,568],[568,320],[360,740],[844,390],[820,1180],[1024,768],[1280,800]]) {
    await size(width,height);
    const { bad, count } = await page.evaluate(async () => {
      const { showChestRetry, showResult } = await import('./src/screens/result.js');
      const { explorer, picture } = await import('./src/screens/figures.js');
      const { setLang, t } = await import('./src/i18n.js');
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
          const zoom = root.currentCSSZoom || 1; // a tablet enlarges the page, and a page counts in its own pixels
          for (const a of root.getAnimations({ subtree:true })) if (Number.isFinite(a.effect.getTiming().iterations)) a.finish();
          const mark = [lang, scale, stage];
          count++;
          if (root.scrollWidth > root.clientWidth + 1 || /(?:result|garden|business|world|wonder)\.[a-z]/.test(root.textContent)) bad.push([...mark,'root']);
          for (const el of root.querySelectorAll('button,.reward-item,[role=alert]')) {
            if (!el.getClientRects().length) continue;
            const r = el.getBoundingClientRect();
            if (r.left < -1 || r.right > innerWidth + 1 || r.top + root.scrollTop * zoom < -1 ||
              r.bottom + root.scrollTop * zoom > root.scrollHeight * zoom + 1 || el.scrollWidth > el.clientWidth + 2 ||
              el.scrollHeight > el.clientHeight + 2 || el.matches('button') && (r.height < 48 || r.width < 48)) {
              bad.push([...mark,el.id || el.className,r.width,r.height,el.clientWidth,el.clientHeight,el.scrollWidth,el.scrollHeight]);
            }
          }
        }
        showChestRetry(() => {}, () => {});
        if (!document.querySelector('.chest-retry [role=alert]').getClientRects().length) bad.push([lang,scale,'alert']);
        check('retry');
        for (const guided of [false,true]) {
          const garden = prizeText({ seed: guided ? 1 : 8 }, false);
          const rewards = ['🍌 +20','🎩 🎁','🥚 +3','🚩 ' + t('world.tide') + ' × 202','💧 +1', garden,'🌷 ' + t('quest.reward')];
          const wonder = { id:'twin_gem',titleKey:'wonder.tide_returns.title',bodyKey:'wonder.tide_returns.body' };
          showResult({ guided, rewards, wonder, friends: () => [explorer({ avatar: { hat: 'crown' } }), picture('dragon')], onGarden() {}, onNext() {}, onHome() {} });
          check('closed');
          document.getElementById('result-chest').click();
          check('opened');
          document.getElementById('result-wonder').click();
          check('wonder');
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
