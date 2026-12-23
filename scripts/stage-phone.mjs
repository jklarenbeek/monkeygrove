import { rewardStory } from './reward-story.mjs';
import assert from 'node:assert/strict';
import { playFromStart, refusePayouts } from './phone.mjs';
import { encode } from '../src/voyage/transfer.js';

// Import a synthetic returning explorer through the same family transfer as a real save.
async function musician({ page, profile, tap }) {
  await tap('#group-8');
  await tap('#age-12');
  await tap('#btn-atlas');
  assert.equal(await page.locator('#stage').count(), 0);
  const p = await profile();
  const buffer = Buffer.from(encode({ ...p, island: { built: ['stage'], seen: ['stage'] }, groveLand: { seedTypes: 255 } }));
  await page.reload();
  await tap('#btn-parents');
  await tap('#vz-family');
  await tap('#vz-transfer');
  await page.locator('input[type=file]').setInputFiles({ name: 'grove.json', mimeType: 'application/json', buffer });
  await tap('#vz-add');
  await page.locator('#vz-ok').waitFor();
  await page.reload();
  await tap('#attract-start');
  await page.locator('#profile-grid [data-pid]').nth(1).tap();
  await tap('#btn-atlas');
  await tap('#stage');
}

await playFromStart('stage', async phone => {
  const { page, tap, shot, errors, profile } = phone;
  page.setDefaultTimeout(20000);
  const player = () => page.evaluate(() => JSON.parse(localStorage.getItem('monkeygrove.save')).profiles[1]);
  await musician(phone);
  await shot('songs');
  await tap('[data-song=beat]');
  const sibling = await profile();
  await tap('[data-note=half]');
  await tap('#stage-done');
  await page.locator('#stage-feedback').waitFor();
  await tap('[data-note=half]');
  await page.waitForTimeout(500);
  const before = await player();
  assert.equal(before.groveLand.starSeeds, 0);
  await refusePayouts(page, before.bananas, 1);
  await tap('#stage-done');
  await tap('#stage-done');
  await shot('retry');
  const retry = await player();
  for (const key of ['stage', 'egg', 'math', 'groveLand', 'bananas']) assert.deepEqual(retry[key], before[key]);
  await tap('#stage-done');
  assert.match(await page.locator('#stage-prize').innerText(), /🍌.*🌱.*Sterbloem.*💧/);
  await shot('song');
  const paid = await player();
  const attempts = await page.evaluate(() => window.refused);
  assert.equal(attempts.length, 2);
  for (const attempt of attempts) {
    assert.equal(attempt.bananas, paid.bananas);
    assert.deepEqual(attempt.groveLand, paid.groveLand);
  }
  assert.equal(paid.stage.progress.beat.correct, 1);
  assert(paid.bananas > before.bananas);
  assert.equal(paid.groveLand.starSeeds, 1);
  assert.equal(paid.groveLand.water, before.groveLand.water + 1);
  await rewardStory(page, '#stage-film', player, 9);
  await tap('#flower-0');
  assert(await page.locator('#seed-9').isDisabled());
  await tap('#flower-1');
  assert.deepEqual((await player()).groveLand.plots.home.flowers.slice(0, 2), [9, 0]);
  await tap('#seed-0');
  await tap('#flower-0');
  await tap('#seed-9');
  await tap('#flower-1');
  await shot('star');
  await page.reload();
  await page.locator('#attract-start').waitFor();
  const saved = await player();
  assert.equal(saved.bananas, paid.bananas);
  assert.equal(saved.groveLand.starSeeds, 1);
  assert.deepEqual(saved.groveLand.plots.home.flowers.slice(0, 2), [0, 9]);
  assert.deepEqual(await profile(), sibling);
  assert.deepEqual(errors, []);
  console.log('Stage unlock, missed beat, retry, single prize, planting, moving and sibling isolation passed');
});
