import assert from 'node:assert/strict';
import { playFromStart, chooseLanguage } from './phone.mjs';

// Start on the main island. Save a Sun Pier neighbourhood with a forest
// at the water's edge and walk there using the public controls.
await playFromStart('forest', async ({ page, tap, size, profile, shot, errors }) => {
  page.setDefaultTimeout(28000);
  const steps = async (...ids) => { for (const id of ids) await tap('#' + id); };
  await steps('group-6', 'age-10', 'btn-atlas', 'town', 'bt-lot-13', 'bt-lot-14',
    'bt-pick-shop', 'bt-lot-18', 'bt-pick-wind', 'bt-lot-2', 'bt-tab-1', 'bt-lot-15', 'bt-save');
  await page.reload();
  await chooseLanguage(page, 'en-GB');
  await steps('attract-start', 'btn-atlas', 'town', 'bt-walk');
  await size(652,603);
  await page.locator('#btn-action').filter({ hasText:'✉' }).waitFor();
  const prior = await profile();
  for (const dir of [...Array(8).fill('Right'), ...Array(3).fill('Up'), 'Right']) {
    await page.keyboard.press('Arrow' + dir);
    await page.waitForTimeout(850);
  }
  const action = page.locator('#btn-action[aria-label="Forest"]');
  await action.waitFor();
  await shot('forest');
  const mouse = async () => {
    await action.waitFor();
    const box = await action.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { delay: 100 });
  };
  const details = async () => {
    await page.locator('#walk-back').waitFor();
    assert.equal(await page.locator('.at-orders h2').innerText(), 'Forest');
    assert.match(await page.locator('.at-card').innerText(), /Green .*\/25.*blue flag/);
  };
  await mouse();
  await details();
  await shot('inspect');
  await tap('#walk-back');
  await action.waitFor();
  await tap('#proximity-prompt');
  await details();
  await tap('#walk-back');
  await action.waitFor();
  await page.keyboard.press('Space');
  await details();
  await tap('#improve');
  await page.locator('#bt-lot-4[aria-pressed=true]').waitFor();
  await shot('selected');
  await steps('bt-close', 'bt-back');
  await action.waitFor();
  assert.deepEqual((await profile()).town, prior.town);
  assert.equal((await profile()).bananas, prior.bananas);

  // A second tab changes an outfit under the same explorer. The old
  // magnifier must respond without overwriting the newer save.
  // Headless Chrome keeps both tabs visible. Open the wardrobe just after
  // the walking tab's play-time save so that it is the older tab as intended.
  const played = (await profile()).stats.msPlayed;
  await page.waitForFunction(previous =>
    JSON.parse(localStorage.getItem('monkeygrove.save')).profiles[0].stats.msPlayed > previous, played);
  await changeOutfit(page);
  const newer = await profile();
  assert.notDeepEqual(newer.avatar, prior.avatar);
  await mouse();
  await page.locator('#town-reload').waitFor();
  assert.equal(await page.locator('.at-paper h2').innerText(), 'Forest');
  assert.equal(await page.locator('#order-0,#improve').count(), 0);
  await shot('changed');
  assert.deepEqual(await profile(), newer);
  await tap('#town-reload');
  await page.locator('#attract-start').waitFor();
  assert.deepEqual((await profile()).avatar, newer.avatar);
  assert.deepEqual((await profile()).town, prior.town);
  await steps('attract-start','btn-atlas','town-walk');
  await page.locator('#btn-action').filter({ hasText:'✉' }).waitFor();
  await tap('#btn-action');
  await page.locator('#order-0').waitFor();
  assert.deepEqual(errors, []);
  console.log('Sun Pier forest, mouse, touch label, Space, editing the selected plot, second tab, safe reload and return passed');
});

async function changeOutfit(page) {
  const opened = page.waitForEvent('popup');
  await page.evaluate(() => { window.open(location.href, '_blank'); });
  const other = await opened;
  for (const id of ['attract-start', 'btn-atlas', 'wardrobe', 'looks-2', 'wear']) {
    const button = other.locator('#' + id);
    await button.waitFor();
    await other.locator('#scene-transition').waitFor({ state:'hidden' });
    await button.evaluate(b => b.click());
  }
  await other.locator('#btn-atlas').waitFor();
  await other.waitForTimeout(550);
  await other.close();
  await page.bringToFront();
}
