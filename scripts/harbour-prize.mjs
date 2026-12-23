import assert from 'node:assert/strict';
import { refusePayouts } from './phone.mjs';

// Reject just the lesson payment. A background play-time save can still succeed.
export async function retryLesson(page, profile, submit) {
  const before = await profile();
  await refusePayouts(page, before.bananas);
  const fields = ['bananas', 'flags', 'groveLand', 'freight', 'coasts', 'town', 'business'];
  for (let n = 1; n <= 2; n++) {
    await submit();
    await page.locator('.hx-screen [role=alert]').waitFor();
    assert.equal(await page.evaluate(() => window.refused.length), n);
    assert.equal(await page.locator('#hx-plant').count(), 0);
    const saved = await profile();
    for (const key of fields) assert.deepEqual(saved[key], before[key], key);
  }
  await submit();
  await page.locator('#hx-plant').waitFor();
  const paid = await profile();
  assert.equal(paid.bananas, before.bananas + 2);
  assert.equal(paid.groveLand.water, before.groveLand.water + 1);
  for (const attempt of await page.evaluate(() => window.refused)) {
    for (const key of fields) assert.deepEqual(attempt[key], paid[key], key);
  }
}

export async function plantLesson(page, profile, tap, seed, cell) {
  const paid = await profile();
  const text = () => page.locator('.pk-panel [role=status]').innerText();
  const receipt = await text();
  assert.match(receipt, /🍌.*\+2.*🌱.*💧.*\+1/u);
  const button = page.locator('#hx-plant:focus');
  await button.waitFor();
  await page.keyboard.press('Enter');
  await page.locator('#seed-' + seed + '[aria-pressed=true]').waitFor();
  await tap('#atlas-close');
  await button.waitFor();
  assert.deepEqual((await profile()).groveLand, paid.groveLand);
  await button.tap();
  await page.locator('#seed-' + seed + '[aria-pressed=true]').waitFor();
  await tap('#flower-' + cell);
  await tap('#atlas-close');
  await button.waitFor();
  assert.equal(await text(), receipt);
  const after = await profile();
  assert.equal(after.groveLand.plots.home.flowers[cell], seed);
  for (const key of ['water', 'starSeeds', 'seedTypes']) assert.equal(after.groveLand[key], paid.groveLand[key]);
  for (const key of ['bananas', 'flags', 'freight', 'coasts', 'town', 'business']) assert.deepEqual(after[key], paid[key], key);
  console.log('Planted seed', seed, 'and returned to the same receipt.');
}
