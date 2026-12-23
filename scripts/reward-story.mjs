import assert from 'node:assert/strict';

// Follow the optional movie exit from a saved prize, never grant it here.
export async function rewardStory(page, selector, profile, seed, skip = false) {
  const prior = await profile();
  const direct = process.argv.includes('--direct') && selector !== '#kt-film';
  if (direct) await page.locator(selector.replace('film', 'garden')).tap();
  else await film(page, selector, skip);
  await page.locator('#flower-0').waitFor();
  assert.equal(await page.locator('[id^=seed-][aria-pressed=true]').getAttribute('id'), 'seed-' + seed);
  const after = await profile();
  assert.equal(after.bananas, prior.bananas);
  assert.deepEqual(after.groveLand, prior.groveLand);
  console.log(selector, direct ? 'direct' : skip ? 'skipped' : 'completed', 'and entered garden with seed', seed);
}

async function film(page, selector, skip) {
  const button = page.locator(selector);
  await button.scrollIntoViewIfNeeded();
  await button.tap();
  const dialog = page.locator('#cutscene-dialog');
  await dialog.waitFor();
  const first = await page.locator('#cutscene-text').innerText();
  assert(first && !first.includes('tale.'));
  if (skip) await page.locator('#cutscene-skip').tap();
  else {
    await page.waitForTimeout(380);
    await page.keyboard.press('Space');
    await page.waitForFunction(line => {
      const text = document.getElementById('cutscene-text')?.innerText;
      return text && text !== line && !text.includes('tale.');
    }, first);
    await dialog.waitFor();
    await page.waitForTimeout(380);
    await dialog.tap();
  }
}
