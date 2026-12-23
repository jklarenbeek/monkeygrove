import { playFromStart } from './phone.mjs';
import assert from 'node:assert/strict';

// Development-only direction review. Enter later scenes without changing progression.
await playFromStart('cinema-layout', async ({ page, tap, size, shot, errors }) => {
  page.setDefaultTimeout(25000);
  await tap('#group-4');
  await tap('#age-9');
  await page.locator('#btn-atlas').waitFor();
  const dialog = page.locator('#cutscene-dialog');
  const pages = { bakery: 2, pizzeria: 2, echo: 2, beacon: 2, splash: 2, refund: 2,
    intro: 4, reveal: 2, sighting: 2, homecoming: 2, sprig: 1, finale: 4 };
  for (const [id, n] of Object.entries(pages)) {
    if (id === 'intro') {
      await tap('#btn-settings');
      await page.locator('#watch-intro').scrollIntoViewIfNeeded();
      await tap('#watch-intro');
    } else {
      await page.evaluate(id => {
        const g = window.__game;
        g.playCutscene(id, () => { if (id !== 'finale') g.startHub(); });
      }, id);
    }
    for (let i = 1; i <= n; i++) {
      if (i === 2 && ['bakery','pizzeria','echo','splash','beacon','refund'].includes(id)) {
        await page.waitForFunction(() => window.__game.place.group.getObjectByName('story-heart'));
        await shot(id + '-reaction', 710);
      }
      await dialog.waitFor();
      await shot(id + i, 1100);
      if (i === 1 || id === 'intro' && i === 3) {
        await size(640, 320);
        await shot(id + i + 'wide', 450);
        await size(360, 640);
      }
      if (i === n) {
        await page.evaluate(() => document.documentElement.style.setProperty('--text-scale', '2'));
        await page.waitForTimeout(300);
        const box = await dialog.boundingBox();
        assert(box.x >= 0 && box.x + box.width <= 361 && box.y > 160 && box.y + box.height <= 641);
        assert(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
        await page.evaluate(() => document.documentElement.style.removeProperty('--text-scale'));
      }
      await page.keyboard.press('Space');
      await page.waitForTimeout(140);
    }
    await page.locator('#cutscene-ui').waitFor({ state: 'hidden' });
    await page.locator('#btn-atlas').waitFor();
    await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  }
  assert.deepEqual(errors, []);
  console.log('Twelve scenes returned to play with rotation, large text and keyboard input.');
});
