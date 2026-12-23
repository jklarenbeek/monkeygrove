import { retryWin } from './village-retry.mjs';
import assert from 'node:assert/strict';
import { playFromFerry, failSave } from './phone.mjs';
import { dailyRound, nextPiece, tryPiece, completeTask, invitation } from '../src/villages/daily.js';
import { islandDay, seasons, phases } from '../src/seasons.js';

await playFromFerry('daily', async ({ page, tap, profile, size, shot, errors }) => {
  const act = (id) => tap(`[data-do="${id}"]`);
  const scene = (mode) => page.locator(`.village-screen[data-mode="${mode}"]`).waitFor();
  await tap('#trip-home');
  await page.locator('#btn-settings').waitFor();
  await setVisitTime(page);
  const firstDay = islandDay(new Date('2027-01-03T04:59'));
  const before = await profile();
  for (const [i, season] of seasons.entries()) {
    const phase = phases[i];
    await tap('#btn-settings');
    await page.locator('#sky-season').selectOption(season);
    await page.locator('#sky-phase').selectOption(phase);
    await tap('#scr-back');
    await tap('#btn-villages');
    await scene('map');
    if (!i) await shot('map');
    if (i !== 1) {
      await act(['mill', 'bloom', 'bloom', 'cape'][i]);
      await scene('town');
      await shot(season + '-town');
    }
    await act('daily');
    await scene('today');
    await shot(season + '-story');
    const day = firstDay + (i > 1 ? 1 : 0);
    const p = await profile();
    const visit = invitation(p, { season, day, phase });
    const { value: b } = dailyRound(p, visit, p.post?.level ?? 1);
    await act('startjob');
    await scene('task');
    const screen = page.locator('.village-screen');
    assert.equal(await screen.getAttribute('data-toy'), b.id);
    await shot(season + '-task');
    if (i === 0) {
      await act('pick0');
      await act('undo');
      await act('help');
      await shot('help');
      assert.equal(await page.locator('.v-mark').count(), 1);
    }
    if (i === 1) {
      const current = await page.locator('.v-cue').textContent();
      await page.evaluate(() => window.visitAt('2027-01-03T05:00'));
      await page.waitForTimeout(800);
      assert.equal(await page.locator('.v-cue').textContent(), current);
    }
    await size(320, 568);
    await shot(season + '-small');
    await size(568, 320);
    await shot(season + '-wide');
    await size(360, 640);
    for (let j = 0; j < 20 && !completeTask(b); j++) {
      const k = nextPiece(b);
      assert(Number.isInteger(k));
      assert(tryPiece(b, k));
      if (b.id === 'mittens' && completeTask(b)) await failSave(page);
      await act('pick' + k);
      if (j === 1) await shot(season + '-move');
    }
    assert(completeTask(b));
    if (b.id !== 'mittens') {
      await failSave(page);
      await act('check');
    }
    await retryWin({ page, profile, shot }, b.id, p, i === 0 || i === 2);
    await scene('gift');
    await shot(season + '-gift');
    const message = await page.locator('.v-note').textContent();
    if (i % 2) assert.match(message, /volgende ster.*zaadje/);
    await act('dance');
    await shot(season + '-dance', 950);
    assert.notEqual(await page.locator('.v-note').textContent(), message);
    const saved = await profile();
    checkPrize(saved, p, await page.locator('.v-prize').innerText(), i === 0 || i === 2);
    assert.deepEqual(saved.starTree, { last: day, stars: i > 1 ? 2 : 1 });
    assert.equal(saved.trail[b.id].solo, i ? 1 : 0);
    const story = await page.locator('.v-cue').textContent();
    await act('daily');
    await scene('today');
    assert.notEqual(await page.locator('.v-cue').textContent(), story);
    await act('back');
    await scene(i === 1 ? 'map' : 'town');
    await act('home');
  }
  const done = await profile();
  assert.deepEqual(done.math, before.math);
  await page.reload();
  await tap('#attract-start');
  await tap('#btn-villages');
  await act('daily');
  await scene('today');
  assert.deepEqual((await profile()).starTree, done.starTree);
  assert.deepEqual((await profile()).trail, done.trail);
  await act('startjob');
  await page.locator('.village-screen').focus();
  await page.keyboard.press('1');
  await page.keyboard.press('e');
  await page.locator('.v-mark').waitFor();
  await page.keyboard.press('Escape');
  await scene('today');
  await shot('returned');
  assert.deepEqual(errors, []);
  console.log('Four seasonal jobs, touch, help, undo, keyboard, 05:00, one star per day and saved progress passed');
});

function checkPrize(saved, before, receipt, first) {
  assert.equal(saved.bananas, before.bananas + 2);
  assert.equal(saved.groveLand.water, before.groveLand.water + Number(first));
  if (first) assert(saved.groveLand.seedTypes > before.groveLand.seedTypes);
  else assert.equal(saved.groveLand.seedTypes, before.groveLand.seedTypes);
  assert.match(receipt, /🍌 \+2/);
  assert.equal(receipt.includes('💧'), first);
}

async function setVisitTime(page) {
  await page.evaluate(() => {
    const Real = window.Date;
    let instant;
    window.visitAt = (iso) => { instant = new Real(iso).getTime(); };
    window.visitAt('2027-01-03T04:59');
    window.Date = class extends Real {
      constructor(...args) { super(...(args.length ? args : [instant])); }
      static now() { return instant; }
    };
  });
}
