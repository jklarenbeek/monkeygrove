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
      const { mortgage } = await import('./src/atlas/mortgage.js');
      const { kiteShop } = await import('./src/atlas/kites.js');
      const { chapters } = await import('./src/atlas/kite-cases.js');
      const g = window.__game, bad = [];
      let count = 0;
      for (const lang of Object.keys(languages)) for (const scale of [1,1.3,2]) {
        setLang(lang);
        document.documentElement.style.setProperty('--text-scale', scale);
        document.documentElement.classList.toggle('high-contrast', scale > 1);
        document.documentElement.classList.toggle('large-text', scale >= 1.6);
        for (const [{ id }] of chapters) delete g.profile.flags[id];
        delete g.profile.flags.trailer;
        delete g.profile.flags.mortgage;
        let receipts = 0;
        sweep(trailer, 'loan-', ['','short','storm',3,'reset','save','regular',24,'next','reset',
          'long','storm','hint',0,'next','next','next','next','compare','higher','longer','pay-7','pay-4']);
        sweep(mortgage, 'home-', ['','slow','borrow','save','next','next','next','compare','wrong-16',16,'borrow','save',
          'reset','regular','borrow','next','next','next','compare','hint',16,'save']);
        sweep(kiteShop, 'kt-', ['','colour','tools-hint','tools-scissors','make-2','make-4','give-4','give-3',
          'keep-paper','keep-scissors','sell','spend-6','spend-2','sales-6','sales-9','profit-9','profit-5',
          'cash-5','cash-11','reserve-11','reserve-7','sell','buy-7','buy-3','cover-hint','cover-2',
          'expect-6','expect-2','rain-0','rain-2','reuse-5','reuse-9','sell','tax-9','tax-7','pool-hint',
          'pool-8','build-3','build-1','colour','bench-3','bench-2','access-few','access-all','sell','colour',
          'saving-3','saving-2','pact-yes','pact-no','free-agree','free-apart','join-club','join-open',
          'fee-2','fee-1','keep-7','keep-9','town-7','town-5','change-more','change-less','sell',
          'pair-big','pair-small','left-6','left-4','extra-2','extra-4','each-6','each-3','bulk-hint','bulk-2',
          'party-three','party-big','saved-12','saved-6','bread-four','bread-two','sell','double-bread','double-apple','total-hint','total-5',
          'refund-3','refund-2','match-no','match-yes','drink-1','drink-4','change-3','change-7','sell',
          'drum','check','hint','needUp','needDown',...Array(3).fill('needUp'),...Array(5).fill('goalUp'),
          'check','next','check',...Array(4).fill('needUp'),...Array(3).fill('goalUp'),'check','sell','colour',
          'discount-30','discount-10','price-10','price-30','borrow-30','borrow-20','fee-hint','fee-2',
          'repay-20','repay-22','total-22','total-32','gap-0','gap-2','plan-now','plan-wait','real-reset','real-check',
          'sell','colour','start-8','start-12','term-long','term-short','fits-short','fits-long','part-hint','part-3',
          'left-8','left-9','share-9','share-11','fall-11','fall-8','risk-garden','risk-shop','sell',
          'label-cinnamon','label-mint','bark-flower','bark-wood','custom-proof','custom-use','study-sure',
          'study-unsure','share-hint','share-ask','wild-taste','wild-leave','again']);

        if (receipts !== chapters.length + 2) bad.push([lang, scale, 'receipts', receipts]);

        function sweep(open, prefix, actions) {
          open(g, () => {});
          for (const action of actions) {
            const [, right] = String(action).match(/^wrong-(\d+)$/) || [];
            if (right) document.querySelector(`[id^=answer-]:not(#answer-${right})`).click();
            else if (action !== '') document.getElementById((typeof action === 'number' ? 'answer-' : prefix) + action).click();
            const root = document.querySelector('.at-screen');
            const tag = [lang, scale, prefix, action];
            count++;
            if (root.scrollWidth > root.clientWidth + 1 || /(?:loan|home|kite|stall|stamp|roof|juice|baskets|bill|rainy|press|loft|herb)\.[a-z]|undefined|NaN/.test(root.textContent)) {
              bad.push([...tag, 'root']);
            }
            for (const b of root.querySelectorAll('button')) {
              const r = b.getBoundingClientRect();
              if (b.id === 'lesson-plant') {
                receipts++;
                if (b !== document.activeElement || r.top < -1 || r.bottom > innerHeight + 1) bad.push([...tag, 'plant',r.top,r.bottom]);
              }
              if (r.left < 0 || r.right > innerWidth + 1 || r.width < 47.99 || r.height < 47.99
                || b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 2
                || r.top + root.scrollTop < -1 || r.bottom + root.scrollTop > root.scrollHeight + 1) bad.push([...tag, b.id]);
            }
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
