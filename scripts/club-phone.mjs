import assert from 'node:assert/strict';
import { playFromStart, refusePayouts } from './phone.mjs';
import { rounds } from '../src/houses/club/puzzles.js';

const progress = ({ bananas, beach, egg, groveLand }) => ({ bananas, beach, egg, groveLand });

await playFromStart('club', async ({ page, tap, profile, size, shot, errors }) => {
  page.setDefaultTimeout(25000);
  const steps = async (...ids) => { for (const id of ids) await tap('#' + id); };
  const button = async selector => {
    await page.locator(selector).evaluate(el => el.scrollIntoView({ block: 'nearest', behavior: 'instant' }));
    await tap(selector);
  };
  const enter = async () => {
    await steps('btn-atlas', 'strand', 'house-crab', 'btn-action');
    await page.waitForFunction(() => document.querySelector('#game-canvas').dataset.weather === 'indoors');
    await steps('btn-action', 'club-rhythm');
  };
  const solve = async () => {
    await steps('house-hint', 'house-hint');
    await button('.hs-game button.look');
  };
  const failed = async (before, name) => {
    await refusePayouts(page, before.bananas);
    await solve();
    for (let i = 1; i <= 2; i++) {
      if (i === 2) await button('#house-retry');
      await page.locator('#house-retry:focus').waitFor();
      assert.equal(await page.evaluate(() => window.refused.length), i);
      assert.equal(await page.locator('#house-next,#house-again,#house-garden,#house-hint').count(), 0);
      assert(await page.locator('.hs-game').evaluate(el => el.inert));
      assert(!/🍌|🌱/.test(await page.locator('.hs-tell[role=alert]').innerText()));
      assert.deepEqual(progress(await profile()), progress(before));
    }
    await shot('retry-' + name);
  };

  await steps('group-4', 'age-9');
  await enter();
  const first = await profile();
  await failed(first, 'abandon');
  await button('#house-back');
  await page.reload();
  await steps('attract-start');
  await enter();
  assert.deepEqual(progress(await profile()), progress(first));

  for (let i = 1; i <= rounds; i++) {
    const before = await profile();
    const last = i === rounds;
    if (i === 1 || last) {
      await failed(before, String(i));
      await page.keyboard.press('Enter');
    } else await solve();
    await page.locator('#house-next:focus').waitFor();
    const paid = await profile();
    if (i === 1 || last) {
      const both = await page.evaluate(() => window.refused);
      for (const attempt of both) assert.deepEqual(progress(attempt), progress(paid));
    }
    assert.equal(paid.bananas, first.bananas + i + (last ? 3 : 0));
    assert.equal(paid.beach.club.rhythms.toString(2).replaceAll('0', '').length, i);
    assert.deepEqual(paid.beach.club.games, [0, 0, 0, last ? 1 : 0, 0]);
    assert.equal(paid.beach.plays[0], last ? 1 : 0);
    assert.equal(paid.egg.points, first.egg.points + Number(last));
    assert.equal(paid.groveLand.water, first.groveLand.water + Number(last));
    if (last) await shot('last');
    await button('#house-next');
  }

  await page.locator('#house-again').waitFor();
  assert.match(await page.locator('.hs-cheer').innerText(), /🍌 \+7/);
  assert.match(await page.locator('#house-seed').innerText(), /🌱\s.*💧\s\+1/s);
  await size(320, 568);
  await shot('party');
  await button('#house-garden');
  await page.locator('#seed-2[aria-pressed=true]').waitFor();
  await tap('#flower-0');
  await shot('sunflower');
  await page.reload();
  await steps('attract-start');
  await page.locator('#btn-atlas').waitFor();
  const planted = await profile();
  assert.equal(planted.groveLand.plots.home.flowers[0], 2);
  assert.equal(planted.bananas, first.bananas + 7);
  assert.equal(planted.beach.club.games[3], 1);
  assert.deepEqual(errors, []);
  console.log('Rhythm book, abandoned attempt, repeated write failures, keyboard retry, seven bananas, sunflower and reload passed');
});
