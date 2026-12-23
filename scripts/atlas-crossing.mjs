import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';
import { clear, tapStone } from './solve-chamber.mjs';

const guided = process.argv.includes('--guided');
await playFromStart(guided ? 'first-adventure' : 'crossing', async ({ page, tap, shot, profile, errors, production, size }) => {
  page.setDefaultTimeout(25000);
  await tap('#group-4');
  await tap('#age-8');
  await tap('#btn-atlas');
  await tap('#wardrobe');
  await tap('#looks-2');
  await tap('#wear');
  assert.equal((await profile()).avatar.creature, 'dragon');
  await tap('#btn-atlas');
  if (!production) {
    const paths = await page.evaluate(() => {
      const { player, place, world } = window.__game;
      if (player.mesh !== world.followObj) throw new Error('Dressed player lost the camera');
      return Object.values(place.portals).map(({ x, z }) => {
        const path = player._findPathTo(x, z);
        return path && path.filter(s => place.cellAt(s.x, s.z)?.ch === 'V').length;
      });
    });
    console.log('Continuous paths from home, plank counts', paths);
    assert.equal(paths.length, 4);
    assert(paths.every(n => n >= 3));
  }
  if (guided) {
    await tap('#atlas-close');
    await size(320, 568);
    await shot('mimi-welcome');
    await tap('#btn-first-quest');
  } else await tap('[data-trip="sail-tide"]');
  await shot('cross', 1250);
  await page.locator('#btn-action').filter({ hasText: '🌊' }).waitFor();
  await shot('gate', 1300);
  await tap('#btn-action');
  await page.locator('#hud[data-task="fetch"]').waitFor({ state: 'attached' });
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  if (guided) {
    for (let i = 0; i < 10 && !(await profile()).math.log.length; i++) {
      if (await page.locator('#bubble-next').isVisible()) await tap('#bubble-next');
      if (!await tapStone(page, 'wrong')) await tapStone(page, 'altar');
      await page.waitForTimeout(1000);
      await tapStone(page, 'altar');
      await page.waitForTimeout(1000);
    }
    assert.equal((await profile()).math.log[0]?.ok, false);
    await shot('correction');
  }
  await clear(page, shot);
  if (guided) {
    const log = (await profile()).math.log;
    const firstSolved = log.findIndex(row => row.ok);
    assert(firstSolved > 0);
    assert(log.slice(0, firstSolved).every(row => !row.ok && !row.solo));
    assert.equal(log[firstSolved].exercise, log[0].exercise);
    assert.equal(log[firstSolved].support, 'correction');
    assert.equal(log[firstSolved].solo, false);
    assert(log.slice(firstSolved + 1).some(a => a.solo));
  }
  await tap('#result-chest');
  await shot('treasure');
  const treasure = await page.locator('#reward-row').innerText();
  assert.match(treasure,/🌱/);
  assert.equal(treasure.match(/💧/gu)?.length, 1);
  assert.equal((await profile()).groveLand.water, 1);
  assert((await profile()).groveLand.seedTypes & 2);
  assert(await page.locator('#res-garden').isVisible());
  assert.equal((await profile()).groveLand.plots.tide.flags, 1);
  assert(await page.locator('#res-home').evaluate(el => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }));
  await tap('#res-home');
  for (let n = 0; n < 20 && !await page.locator('#btn-atlas').isVisible(); n++) {
    if (await page.locator('#story-next').isVisible()) await tap('#story-next');
    else if (await page.locator('#cutscene-skip').isVisible()) await tap('#cutscene-skip');
    else if (await page.locator('#hatch-egg').isVisible()) await tap('#hatch-egg');
    await page.waitForTimeout(600);
  }
  await page.locator('#btn-action').filter({ hasText: '🌷' }).waitFor();
  await shot('flag', 1200);
  await tap(guided ? '#btn-first-quest' : '#btn-action');
  await tap('#plant-0');
  await tap('#water-1');
  if (guided) {
    await tap('#garden-story');
    await page.locator('#cutscene-dialog').waitFor();
    await shot('homecoming', 1200);
    await page.keyboard.press('Escape');
    await page.locator('#flower-0').waitFor();
    await tap('#garden-view');
  } else await tap('#view');
  await shot('bloom', 1100);
  await page.reload();
  await tap('#attract-start');
  await tap('#btn-atlas');
  await shot('return');
  const p = await profile();
  assert.equal(p.groveLand.plots.tide.flags, 1);
  assert.equal(p.groveLand.plots.tide.watered, true);
  assert.equal(p.groveLand.water, 0);
  assert.equal(p.stats.chambers, 1);
  if (guided) assert.equal(p.flags.firstQuest, undefined);
  assert.deepEqual(errors, []);
  console.log('Across the bridge, three problems, chest, flag, planting, watering and saved return passed');
});
