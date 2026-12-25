import { playFromStart } from './phone.mjs';
import assert from 'node:assert/strict';
import { CUTSCENES } from '../src/cutscene/scenes.js';

// Development-only direction review. Enter later scenes without changing progression.
// `node scripts/cinema-layout.mjs dot,kiki` reviews only those.
const wanted = process.argv[2]?.match(/^[a-z,]+$/)?.[0].split(',');
await playFromStart('cinema-layout', async ({ page, tap, size, shot, errors }) => {
  page.setDefaultTimeout(30000);
  await tap('#group-4');
  await tap('#age-9');
  await page.locator('#btn-atlas').waitFor();
  const dialog = page.locator('#cutscene-dialog'), chapter = page.locator('#cutscene-title');
  const scenes = Object.values(CUTSCENES).filter(s => !wanted || wanted.includes(s.id));
  const large = on => page.evaluate(on => document.documentElement.style[on ? 'setProperty' : 'removeProperty']('--text-scale', '2'), on);
  for (const { id, beats } of scenes) {
    const n = beats.filter(b => b.say).length;
    await page.evaluate(id => { window.__game.playCutscene(id, () => window.__game.startHub()); }, id);
    await chapter.waitFor();
    // The longest name of a scene fits next to Skip, also at twice the letter size.
    await size(320, 568);
    await large(true);
    const title = await chapter.locator('b').boundingBox();
    assert(title.x >= 0 && title.x + title.width <= 321 && title.y > 40 && title.y + title.height <= 568, id);
    await large(false);
    await size(360, 640);
    for (let i = 1; i <= n; i++) {
      await dialog.waitFor();
      await shot(id + i, 800);
      if (i === 1) {
        await size(640, 320);
        await shot(id + i + 'wide', 450);
        await size(360, 640);
      }
      if (i === n) {
        await large(true);
        await page.waitForTimeout(300);
        const box = await dialog.boundingBox();
        assert(box.x >= 0 && box.x + box.width <= 361 && box.y > 160 && box.y + box.height <= 641);
        assert(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
        await large(false);
      }
      await page.keyboard.press('Space');
      await page.waitForTimeout(140);
    }
    await page.locator('#cutscene-ui').waitFor({ state: 'hidden' });
    await page.locator('#btn-atlas').waitFor();
    await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  }
  assert.deepEqual(errors, []);
  console.log(scenes.length + ' scenes returned to play with rotation, large text and keyboard input.');
});
