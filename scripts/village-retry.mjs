import assert from 'node:assert/strict';
import { refuseReward } from './phone.mjs';

// The caller rejects the final write. Nothing from this attempt may leak
// into the next save, even if the player needs more than one retry.
export async function retryWin({ page, profile, shot }, id, prior, seed = true) {
  const button = page.locator('[data-do=retrywin]');
  for (let n = 0; n < 2; n++) {
    await button.waitFor();
    assert(await button.evaluate(el => el === document.activeElement));
    assert.equal(await page.locator('.v-prize,[data-do=next],[data-do=again],[data-do=dance]').count(), 0);
    const unsaved = await profile();
    for (const key of ['post', 'bananas', 'trail', 'groveLand', 'starTree', 'business']) {
      assert.deepEqual(unsaved[key], prior[key], key);
    }
    if (!n) {
      await shot('retry-' + id);
      await refuseReward(page, prior.bananas);
      await button.tap();
    } else await page.keyboard.press('Enter');
  }
  await page.locator('.v-prize').waitFor();
  const saved = await profile();
  assert.equal(saved.bananas, prior.bananas + 2);
  assert.equal(saved.groveLand.water, prior.groveLand.water + Number(seed));
  assert.equal(saved.trail[id].done, (prior.trail?.[id]?.done || 0) + 1);
  const plant = page.locator('[data-do=plant]');
  assert.equal(await plant.count(), Number(seed));
  if (!seed) return assert.deepEqual(saved.groveLand, prior.groveLand);
  assert.match(await plant.innerText(), /🍌 \+2.*🌱.*💧\s\+1/);
  const full = prior.groveLand.seedTypes === 255;
  if (full) assert.equal(saved.groveLand.starSeeds, prior.groveLand.starSeeds + 1);
  else assert(saved.groveLand.seedTypes > prior.groveLand.seedTypes);
  assert.match(await page.locator('.village-screen [role=status]').textContent(), /🌱/);
}
