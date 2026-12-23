import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';
import { clear } from './solve-chamber.mjs';

await playFromStart('chamber', async ({ page, tap, size, shot, profile, errors }) => {
  page.setDefaultTimeout(25000);
  await tap('#group-4');
  await tap('#age-8');
  await tap('#btn-atlas');
  await tap('[data-trip="sail-tide"]');
  await page.locator('#btn-action').filter({ hasText: '🌊' }).waitFor();
  await tap('#btn-action');
  await page.locator('#hud[data-task="fetch"]').waitFor({ state: 'attached' });
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  // Reject the completed chest twice. Allow all answer and settings saves.
  await page.evaluate(() => {
    window.rejected = [];
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'monkeygrove.save') {
        const p = JSON.parse(value).profiles[0];
        if (p.stats.chambers) {
          window.rejected.push(p);
          if (window.rejected.length === 2) Storage.prototype.setItem = write;
          throw new DOMException('Storage full', 'QuotaExceededError');
        }
      }
      return write.call(this, key, value);
    };
  });
  await clear(page, shot, '#res-retry');
  await size(568,320);
  await shot('retry');
  const alert = await page.locator('[role=alert]').filter({ hasText: 'Opslaan' }).boundingBox();
  assert(alert && alert.y >= 0 && alert.y + alert.height <= 320);
  assert.equal(await page.locator('#result-chest').count(),0);
  assert.equal((await profile()).stats.chambers,0);
  await tap('#res-retry');
  assert.equal((await profile()).stats.chambers,0);
  const attempts = await page.evaluate(() => window.rejected);
  assert.equal(attempts.length,2);
  const fields = ['bananas','egg','owned','groveLand','flags','math'];
  for (const key of fields) assert.deepEqual(attempts[1][key],attempts[0][key]);
  await size(320,568);
  await page.locator('#res-retry').focus();
  await page.keyboard.press('Space');
  await page.locator('#result-chest').waitFor();
  const paid = await profile();
  for (const key of fields) assert.deepEqual(paid[key],attempts[0][key]);
  assert.equal(paid.stats.chambers,1);
  assert.equal(paid.groveLand.plots.tide.flags,1);
  assert.equal(paid.groveLand.water,1);
  assert(paid.groveLand.seedTypes & 2);
  await tap('#result-chest');
  await shot('prize',900);
  const text = await page.locator('#reward-row').innerText();
  for (const icon of ['🍌','🥚','🚩','🌱','💧']) assert.equal(text.split(icon).length,2);
  if (await page.locator('#result-wonder').isVisible()) await tap('#result-wonder');
  await tap('#res-garden');
  for (let n = 0; n < 24 && !await page.locator('#flower-0').isVisible(); n++) {
    for (const id of ['story-next','cutscene-skip','hatch-egg']) {
      if (await page.locator('#' + id).isVisible()) await tap('#' + id);
    }
    await page.waitForTimeout(500);
  }
  await page.locator('#seed-2[aria-pressed=true]').waitFor();
  await tap('#flower-0');
  await shot('sunflower');
  await page.reload();
  await page.locator('#attract-start').waitFor();
  const saved = await profile();
  assert.equal(saved.groveLand.plots.home.flowers[0],2);
  assert.equal(saved.bananas,paid.bananas);
  assert.deepEqual(saved.egg,paid.egg);
  assert.deepEqual(saved.owned,paid.owned);
  assert.equal(saved.groveLand.plots.tide.flags,1);
  assert.equal(saved.groveLand.water,1);
  assert.equal(saved.stats.chambers,1);
  assert.deepEqual(errors,[]);
  console.log('Chamber passed after two failed saves. One chest, seed, water and flag. Planted the selected sunflower and reloaded.');
});
