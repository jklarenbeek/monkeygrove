import assert from 'node:assert/strict';
import { failSave, playFromStart } from './phone.mjs';

// No developer hooks or edited profiles. Use a new upper-primary explorer,
// including the original ferry-free path, so every lock matters.
await playFromStart('chorus', async ({ page, tap, profile, size, shot, errors }) => {
  page.setDefaultTimeout(25000);
  const target = key => '[data-song-act="' + key + '"]';
  async function act(...keys) {
    for (const key of keys) {
      const selector = target(typeof key === 'number' ? 'key-' + key : key);
      await page.locator(selector).evaluate(el => el.scrollIntoView({ block: 'nearest', behavior: 'instant' }));
      await tap(selector);
    }
  }
  async function win(index) {
    const old = await profile();
    if (index === 1 || index === 6) {
      for (let i = 0; i < 2; i++) {
        await failSave(page);
        await act('check');
        assert.deepEqual(await profile(), old);
        assert.equal(await page.locator('.mc-prize').count(), 0);
        assert(await page.locator('.mc-note').innerText());
      }
      await shot('retry-' + index);
      await page.keyboard.press('Enter');
    } else await act('check');
    await page.locator('.mc-count').waitFor();
    assert.match(await page.locator('.mc-prize').innerText(), /🍌 \+1.*🌱.*💧\s\+1/);
    const paid = await profile();
    assert.equal(paid.bananas, old.bananas + 1);
    assert.equal(paid.groveLand.water, (old.groveLand?.water || 0) + 1);
    assert.equal((await profile()).chorus.plays[index], 1);
    assert.equal(await page.locator('#screens .screen').count(), 1);
    await shot('win-' + index);
    await act('next');
  }
  const opened = async id => !await page.locator(target('open-' + id)).isDisabled();
  await tap('#group-8');
  await tap('#age-12');
  await tap('#btn-atlas');
  const before = await profile();
  await shot('map');
  await tap('#chorus');
  await shot('book');
  assert(!await opened(2) && !await opened(6));
  await act('open-1', 4, 'check');
  assert.equal((await profile()).chorus, undefined);
  await act('undo', 2, -2, 1, 1, 2);
  await shot('bridge');
  await win(1);
  assert(await opened(3) && !await opened(2));
  await act('open-0', 'listen', 'listen', 0, 2, 1);
  await shot('frogs');
  await win(0);
  assert(await opened(4) && !await opened(5));
  await size(320, 568);
  await act('open-2', 4, 'check', 'help');
  await shot('mill');
  await act(20);
  await win(2);
  await act('open-3', 0, 1, 2, 3);
  await shot('pizza');
  await win(3);
  await size(568, 320);
  await act('open-4', 4, 2, 3, 0);
  await shot('stars');
  await win(4);
  await size(360, 640);
  await act('open-5', 30);
  await shot('train');
  await win(5);
  await act('open-6', 0, 2, 2, 'listen');
  await shot('orchestra');
  await win(6);
  const explorer = await profile();
  assert.equal(explorer.bananas, before.bananas + 7);
  assert.equal(explorer.groveLand.seedTypes, 255);
  assert.equal(explorer.groveLand.starSeeds, 0);
  assert.deepEqual(explorer.math, before.math);
  assert.deepEqual(explorer.chorus.bar, [2, -2, 1, 1, 2]);
  assert.deepEqual(explorer.chorus.tune, [1, 2, -1, 4, 3, 2, 1, 0]);
  await act('back');
  await tap('#atlas-close');
  await page.reload();
  await tap('#attract-start');
  await tap('#btn-atlas');
  assert.match(await page.locator('#chorus').innerText(), /7\/7/);
  await tap('#chorus');
  await act('open-6');
  await shot('restored');
  assert.deepEqual((await profile()).chorus, explorer.chorus);
  await replaySong({ page, act, tap, profile, shot, explorer });
  assert.deepEqual(errors, []);
  console.log('All seven voices, two paths, a wrong turn, assistance, bridge rest, concert, save and replay passed.');
});

async function replaySong({ page, act, tap, profile, shot, explorer }) {
  await act('check');
  assert.equal(await page.locator('.mc-prize').count(), 0);
  assert.equal((await profile()).bananas, explorer.bananas);
  await act('next', 'open-6', 0, 'check');
  await page.locator('.mc-prize').waitFor();
  assert.equal((await profile()).groveLand.starSeeds, 1);
  // Return to the original score, then make something new.
  await act('next', 'open-6', 0, 0, 0, 0, 0, 'check');
  assert.deepEqual((await profile()).chorus.tune, explorer.chorus.tune);
  assert.equal(await page.locator('.mc-prize').count(), 0);
  assert.equal((await profile()).bananas, explorer.bananas + 1);
  await act('next', 'open-6', 1, 'check', 'plant');
  await page.locator('#seed-9[aria-pressed=true]').waitFor();
  await tap('#flower-0');
  await shot('planted');
  await page.reload();
  await page.locator('#attract-start').waitFor();
  const planted = await profile();
  assert.equal(planted.groveLand.starSeeds, 2);
  assert.equal(planted.groveLand.plots.home.flowers[0], 9);
  assert.equal(planted.bananas, explorer.bananas + 2);
}
