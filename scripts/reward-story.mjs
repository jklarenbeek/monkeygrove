import assert from 'node:assert/strict';

// Follow the optional movie exit from a saved prize, never grant it here.
export async function rewardStory(page, selector, profile, skip = false) {
  const prior = await profile();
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
  await page.locator('#flower-0').waitFor();
  const after = await profile();
  assert.equal(after.bananas, prior.bananas);
  assert.deepEqual(after.groveLand, prior.groveLand);
  console.log(selector, first, skip ? 'skipped' : 'completed', 'and entered garden with exact prize.');
}
