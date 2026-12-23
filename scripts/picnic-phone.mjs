import assert from 'node:assert/strict';
import { chooseLanguage, playFromStart } from './phone.mjs';

await playFromStart('picnic', async ({ page, tap, profile, errors, size, shot }) => {
  const steps = async (...ids) => {
    for (const id of ids) {
      if (id.startsWith('pk-')) await page.locator('#' + id).scrollIntoViewIfNeeded();
      await tap('#' + id);
    }
  };
  const open = () => steps('btn-atlas', 'coast', 'hx-trade', 'fr-picnic');
  const buy = (...shops) => steps(...shops.map(i => 'pk-buy-' + i));
  const all = () => buy(0, 1, 0, 1);
  const totals = async (n, coins) => {
    const text = await page.locator('.pk-board .fr-store').innerText();
    assert(text.includes(n + '/4') && text.endsWith(' ' + coins), text);
  };
  await steps('group-4', 'age-9', 'btn-atlas', 'coast', 'hx-trade');
  await shot('market');
  await steps('fr-load-0', 'hx-cell-10', 'hx-trade', 'fr-load-0');
  const before = await profile();
  assert(before.freight.yards[0].crates[0] > 0);
  const check = async n => {
    const p = await profile();
    assert.equal(p.bananas, before.bananas + n * 2);
    assert.equal(p.groveLand.water, before.groveLand.water + n);
    for (const field of ['freight', 'business', 'town', 'coasts']) assert.deepEqual(p[field], before[field]);
  };
  await steps('fr-picnic');
  await totals(0, 10);
  await shot('first');
  await buy(0, 0);
  assert(await page.locator('#pk-buy-0').isDisabled());
  await steps('pk-reset');
  await totals(0, 10);
  await all();
  await totals(4, 2);
  await shot('open');
  await steps('pk-late');
  await buy(0, 0);
  await steps('pk-invite');
  await buy(1, 1);
  await totals(4, 2);
  await check(0);
  await size(320, 568);
  await steps('pk-lock');
  await shot('lock');
  await buy(0, 1);
  await totals(2, 2);
  await steps('pk-switch');
  await totals(2, 2);
  await shot('stuck');
  await steps('pk-unlock');
  await all();
  await steps('pk-agreed');
  await check(0);
  await shot('explain');
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'monkeygrove.save') {
        Storage.prototype.setItem = write;
        throw new DOMException('Storage full', 'QuotaExceededError');
      }
      return write.call(this, key, value);
    };
  });
  await steps('pk-blocked');
  await page.locator('.pk-panel [role=alert]').waitFor();
  await check(0);
  await steps('pk-blocked');
  await check(1);
  assert.equal((await profile()).flags.picnicLock, 'help');
  await shot('earned');
  await size(640, 360);
  await steps('pk-pact');
  await shot('pact');
  await buy(1, 1);
  await totals(2, 2);
  await steps('pk-reject');
  await all();
  await steps('pk-agreed');
  await shot('both');
  await check(2);
  assert.equal((await profile()).flags.picnicPact, 'solo');
  await tryOven({ steps, shot, totals, all, check, profile, size });
  await page.reload();
  await chooseLanguage(page, 'en-GB');
  await steps('attract-start');
  await size(360, 640);
  await open();
  await all();
  await steps('pk-lock');
  assert.match(await page.locator('.pk-tale').innerText(), /Monopoly/);
  await buy(1, 0);
  await steps('pk-unlock');
  await all();
  await steps('pk-blocked');
  await shot('replay');
  await check(3);
  await page.keyboard.press('Escape');
  await steps('fr-load-0');
  assert((await profile()).freight.stock[0] > 0);
  assert.deepEqual(errors, []);
  console.log('Open entry, late boat, monopoly, cartel, oven, save retry, three prizes, reload and stored cargo passed.');
});

async function tryOven({ steps, shot, totals, all, check, profile, size }) {
  await size(360, 640);
  await steps('pk-bake', 'pk-club');
  await all();
  await shot('club');
  await check(2);
  await steps('pk-share', 'pk-low');
  await all();
  await totals(4, 4);
  await steps('pk-fixed');
  await check(2);
  await steps('pk-tool');
  await check(3);
  assert.equal((await profile()).flags.picnicOven, 'help');
  await shot('savings');
  await steps('pk-bake', 'pk-share', 'pk-keep');
  await all();
  await totals(4, 2);
  await steps('pk-tool');
  await check(3);
}
