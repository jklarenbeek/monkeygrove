import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

await playFromStart('cinema', async ({ page, tap, profile, size, shot, errors }) => {
  page.setDefaultTimeout(25000);
  await tap('#group-4');
  await tap('#age-9');
  await tap('#btn-atlas');
  const before = await profile();
  const dialog = page.locator('#cutscene-dialog');
  await tap('#island-story');
  for (const [i, [w, h]] of [[360, 640], [640, 320], [320, 568], [844, 390]].entries()) {
    await dialog.waitFor();
    await size(w, h);
    await shot('story' + i, 750);
    const box = await dialog.boundingBox();
    assert(box.y >= 120 && box.y + box.height <= h && box.x >= 0 && box.x + box.width <= w);
    assert(await page.locator('#cutscene-skip').isVisible());
    if (i % 2) await page.keyboard.press('Space');
    else await dialog.tap();
    await page.waitForTimeout(140);
  }
  await page.locator('#btn-atlas').waitFor();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await tap('#btn-atlas');
  await tap('#island-story');
  await tap('#cutscene-skip');
  await page.locator('#btn-atlas').waitFor();
  const after = await profile();
  assert.equal(after.bananas, before.bananas);
  assert.equal(after.flags.firstQuest, before.flags.firstQuest);
  assert.deepEqual(after.groveLand, before.groveLand);
  assert.deepEqual(errors, []);
  console.log('Introduction played from the map, rotated, paged, skipped and returned without a payout.');
});
