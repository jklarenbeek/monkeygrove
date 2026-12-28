import assert from 'node:assert/strict';
import { chooseLanguage, failSave, playFromStart } from './phone.mjs';

// Start from an empty child profile. No fixture, clock override or debug API.
await playFromStart('freight', async ({ page, tap, profile, errors, size, shot }) => {
  page.setDefaultTimeout(20000);
  const steps = async (...ids) => {
    for (const id of ids) await tap('#' + id);
  };
  const load = i => steps('fr-load-' + i);
  const trip = async i => { await load(i); await load(i); };
  const inspect = name => inspectMarket(page, shot, name);
  await steps('group-4', 'age-9', 'btn-atlas', 'coast', 'hx-trade');
  await inspect('start');
  const before = await profile();
  await load(0);
  assert.equal((await profile()).coasts, undefined);
  assert.equal(await page.locator('#hx-cell-10.hx-aim').count(), 1);
  await steps('hx-cell-10', 'hx-cell-11', 'hx-trade', 'fr-friend-2');
  await inspect('missing');
  assert.equal((await profile()).freight, undefined);
  await load(0);
  assert.deepEqual((await profile()).freight.yards[0].crates, [3,0]);
  await page.reload();
  await steps('attract-start', 'btn-atlas', 'coast', 'hx-trade');
  await inspect('cart');
  await load(0);
  await inspect('road');
  assert.deepEqual((await profile()).freight.stock, [3,0]);
  await load(1);
  await steps('hx-cell-5', 'hx-turn', 'hx-turn', 'hx-turn', 'hx-cell-6', 'hx-trade');
  await load(1);
  await inspect('boat');
  await load(1);
  await inspect('river');
  const delivered = await profile();
  assert.deepEqual(delivered.freight.stock, [3,3]);
  assert.equal(delivered.bananas, before.bananas);
  const n = 2 + Number(delivered.freight.day.slice(-2)) % 2, income = 3*n - 1;
  await steps('fr-friend-2');
  await inspect('offer');
  await steps('answer-' + (income - 1));
  assert.deepEqual((await profile()).freight, delivered.freight);
  await inspect('hint');
  assert.deepEqual((await profile()).groveLand, before.groveLand);
  await retrySale({ page, profile, steps, inspect }, delivered, income);
  const sold = await profile();
  assert.equal(sold.bananas, before.bananas + income);
  assert.deepEqual(sold.freight.stock, [3-n,3-n]);
  assert.deepEqual(sold.freight.deals, [0,0,1]);
  assert.equal(sold.groveLand.water, 1);
  assert.equal(sold.groveLand.seedTypes, 3);
  assert.match(await page.locator('#hx-plant').innerText(), /💧\s\+1/);
  assert((await page.locator('.fr-bill strong').innerText()).includes(`${3*n} − 1 = ${income} 🍌`));
  await inspect('receipt');
  await steps('fr-back');
  await size(320,568);
  await inspect('small');
  await trip(1);
  await steps('fr-friend-1');
  await inspect('pip');
  await steps('answer-' + ((5-n)*2-1), 'fr-back');
  assert.equal((await profile()).groveLand.water, 2);
  assert.equal((await profile()).groveLand.seedTypes, 7);
  await size(844,390);
  await trip(0);
  await inspect('landscape');
  await steps('fr-friend-0', 'answer-' + (n*2-1));
  await inspect('wide-receipt');
  await steps('fr-back');
  const paid = await profile();
  assert.deepEqual(paid.freight.deals, [1,1,1]);
  assert.equal(paid.groveLand.water, 3);
  assert.equal(paid.groveLand.seedTypes, 15);
  assert.equal(paid.bananas, before.bananas + income + 8);
  await steps('hx-back', 'hx-cell-9');
  await shot('world', 1500);
  await page.locator('#btn-action[aria-label=Havenmarkt]').waitFor();
  await steps('btn-action','hx-back','btn-atlas','my-plot','plant-2','water-1','design','build-0');
  const garden = await profile();
  const ledger = await page.locator('.at-market-account').textContent();
  assert(ledger.includes('🍌' + paid.freight.income) && ledger.includes('🍌3'));
  assert(garden.groveLand.plots.home.watered);
  assert.equal(garden.groveLand.water, 2);
  assert.equal(garden.groveLand.plots.home.house, 0);
  assert.equal(garden.bananas, paid.bananas - 18);
  assert.deepEqual(garden.freight, paid.freight);
  await page.reload();
  await chooseLanguage(page, 'en-GB');
  await steps('attract-start', 'btn-atlas', 'coast', 'hx-trade');
  await inspect('english');
  assert.match(await page.locator('.hx-screen').innerText(), /Harbour market/);
  assert.deepEqual((await profile()).freight, paid.freight);
  await page.keyboard.press('Escape');
  await steps('hx-undo','hx-undo','hx-trade');
  assert.match(await page.locator('#fr-load-1').innerText(), /Build river/);
  assert.deepEqual((await profile()).freight, paid.freight);
  assert.deepEqual(errors, []);
  console.log('Both routes, loading and selling, hint, wallet, garden water, world, NL/EN, reload and undo passed.');
});

async function retrySale({ page, profile, steps, inspect }, before, income) {
  await failSave(page);
  await steps('answer-' + income);
  for (let n = 0; n < 2; n++) {
    await page.locator('#fr-retry:focus').waitFor();
    assert.equal(await page.locator('#hx-plant').count(), 0);
    const p = await profile();
    for (const key of ['freight', 'groveLand', 'bananas']) assert.deepEqual(p[key], before[key]);
    if (!n) {
      await inspect('retry');
      await failSave(page);
      await steps('fr-retry');
    } else await page.keyboard.press('Enter');
  }
  await page.locator('#hx-plant').waitFor();
}

async function inspectMarket(page, shot, name) {
  await shot(name);
  const bad = await page.locator('.hx-screen').evaluate(el => {
    const bad = [];
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) bad.push('overflow');
    for (const b of el.querySelectorAll('button')) {
      const r = b.getBoundingClientRect();
      if (r.x < 0 || r.right > innerWidth + 1 || r.width < 47.99 || r.height < 47.99 ||
          r.top < 0 || r.bottom > innerHeight + 1 || b.scrollWidth > b.clientWidth + 2) bad.push(b.id);
    }
    return bad;
  });
  assert.deepEqual(bad, [], name + ' layout');
  assert.equal(await page.locator('#screens .screen').count(), 1);
}
