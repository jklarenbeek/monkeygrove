// A parent removes one of two explorers under "For parents". Going back changes nothing,
// the other explorer keeps everything, and the last one can go too.
import assert from 'node:assert/strict';
import { playFromFerry } from './phone.mjs';

await playFromFerry('remove', async ({ page, tap, shot, errors }) => {
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('monkeygrove.save')));
  const names = async () => (await saved()).profiles.map(p => p.id);
  const button = page.locator('#parent-remove'), question = page.locator('dialog.profile-confirm');
  const choose = async value => {
    await button.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await tap('#parent-remove');
    await question.waitFor();
    await shot('question-' + value);
    await question.locator(`[value=${value}]`).tap();
    await question.waitFor({ state: 'detached' });
  };

  await tap('#trip-home');
  await page.locator('#btn-atlas').waitFor();
  await tap('#btn-home');
  await page.locator('#attract-start').waitFor();
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('monkeygrove.save')), second = structuredClone(save.profiles[0]);
    delete second.aliasNumber;
    save.profiles.push({ ...second, id: 'invented-second', name: 'Tweede', bananas: 77 });
    localStorage.setItem('monkeygrove.save', JSON.stringify(save));
  });
  await page.reload();
  const [first] = await names();

  await tap('#btn-parents');
  await tap(`[data-parent-profile="${first}"]`);
  await choose('back');
  assert.deepEqual(await names(), [first, 'invented-second'], 'going back removes nobody');
  await choose('delete');
  assert.deepEqual(await names(), ['invented-second']);
  const left = await saved();
  assert.deepEqual([left.activeProfile, left.profiles[0].bananas], ['invented-second', 77]);

  // The start screen comes back for the explorer who stays.
  await page.locator('#attract-start').waitFor();
  assert.match(await page.locator('#attract-start').innerText(), /Tweede/);
  await tap('#btn-parents');
  await choose('delete');
  await page.locator('#attract-start').waitFor();
  assert.deepEqual(await names(), []);
  await page.reload();
  await tap('#attract-start');
  await page.locator('#name-skip').waitFor();
  assert.deepEqual(errors, []);
  console.log('Going back kept both explorers. One left, the other kept 77 bananas, and a new one can begin.');
});
