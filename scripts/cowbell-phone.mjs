import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

await playFromStart('cowbell', async ({ page, tap, profile, shot, errors }) => {
  await tap('#group-8');
  await tap('#age-12');
  await tap('#btn-atlas');
  await tap('#strand');
  await tap('#house-crab');
  await page.waitForFunction(() => !document.querySelector('#btn-action').classList.contains('hidden'));
  await tap('#btn-action');
  await page.waitForFunction(() => document.querySelector('#game-canvas').dataset.weather === 'indoors');
  await tap('#btn-action');
  await tap('.hs-tile.level[aria-label="4 / 4"]');

  // The second round can ask to move or mirror the drum. Deal fresh games
  // through the normal menu until the reported mirror question appears.
  for (let attempt = 0; attempt < 12; attempt++) {
    await tap('#club-beat');
    while (!await page.locator('#house-next').isVisible()) {
      await tap('#house-hint');
      await tap('.hs-game button.look');
    }
    const drum = await page.locator('.cl-pad.on').evaluateAll(nodes => nodes.map(n => Number(n.dataset.step)));
    await tap('#house-next');
    await page.locator('.cl-reference').waitFor();
    assert.deepEqual(await page.locator('.cl-ref-tile.on').evaluateAll(nodes => nodes.map(n => Number(n.dataset.step))), drum);
    if (!(await page.locator('.hs-ask').innerText()).includes('spiegel')) {
      await tap('#house-back');
      continue;
    }

    const labels = await page.locator('.cl-pad').allInnerTexts();
    assert.deepEqual(labels, ['1', '2', '3', '4', '5', '6', '7', '8']);
    const goal = drum.map(x => 7 - x);
    const wrong = labels.map((_, x) => x).find(x => !goal.includes(x));
    const select = x => tap(`.cl-pad[data-step="${x}"]`);
    const before = await profile();
    await shot('mirror-question');
    await select(wrong);
    assert.equal((await profile()).bananas, before.bananas);
    await select(wrong);
    for (const x of goal) await select(x);
    await page.locator('#house-next').waitFor();
    assert.equal((await profile()).bananas, before.bananas + 1);
    await shot('mirror-solved');
    assert.deepEqual(errors, []);
    console.log('Mirrored the visible drum pattern without hints, corrected a wrong tile and earned the reward.');
    return;
  }
  assert.fail('No mirror round was dealt');
});
