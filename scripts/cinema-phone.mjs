import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

// The shelf with stories on the map: what was played can be watched again, what is
// still to come keeps its secret, and nothing is paid or changed.
await playFromStart('cinema', async ({ page, tap, profile, size, shot, errors }) => {
  page.setDefaultTimeout(25000);
  await tap('#group-4');
  await tap('#age-9');
  const dialog = page.locator('#cutscene-dialog');
  await tap('#btn-atlas');
  await tap('#island-story');
  await page.locator('#film-intro').waitFor();
  await shot('shelf', 700);
  assert.equal(await page.locator('button.film').count(), 1);
  assert.equal(await page.locator('.film-hidden').count(), 17);
  assert.equal(await page.locator('.film-new').count(), 0, 'the opening has been seen, even when skipped');
  const before = await profile();
  assert.deepEqual(before.films, ['intro']);
  await tap('#film-intro');
  for (const [i, [w, h]] of [[360, 640], [640, 320], [320, 568], [844, 390], [360, 640], [640, 320], [360, 640]].entries()) {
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
  // Back on the shelf, ready for the next one. In calm mode nothing moves.
  await page.locator('#film-intro').waitFor();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await tap('#film-intro');
  await tap('#cutscene-skip');
  await page.locator('#film-intro').waitFor();
  const after = await profile();
  assert.equal(after.bananas, before.bananas);
  assert.equal(after.flags.firstQuest, before.flags.firstQuest);
  assert.deepEqual(after.groveLand, before.groveLand);
  assert.deepEqual(after.films, before.films);
  // An explorer from an older version finds the friends who already came home.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('monkeygrove.save')), p = save.profiles[0];
    delete p.films;
    p.created = Date.UTC(2026, 0, 1);
    p.story.lines = [true, true, true, false, false, false];
    localStorage.setItem('monkeygrove.save', JSON.stringify(save));
    Storage.prototype.setItem = () => {};
  });
  await page.reload();
  await tap('#attract-start');
  await tap('#btn-atlas');
  assert.match(await page.locator('#island-story').innerText(), /✨ 4/);
  await tap('#island-story');
  await page.locator('#film-kiki').waitFor();
  assert.equal(await page.locator('.film-new').count(), 4);
  await tap('#film-kiki');
  await dialog.waitFor();
  await tap('#cutscene-skip');
  await page.locator('#film-kiki').waitFor();
  assert.equal(await page.locator('.film-new').count(), 3);
  for (const [w, h] of [[320, 568], [640, 320], [1024, 768]]) {
    await size(w, h);
    await shot('shelf' + w, 400);
    assert(await page.locator('.films').evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'fits ' + w);
  }
  await tap('#scr-back');
  await page.locator('#island-story').waitFor();
  assert.deepEqual(errors, []);
  console.log('Opening watched again from the map, rotated, paged and skipped without a payout; older saves find their stories.');
});
