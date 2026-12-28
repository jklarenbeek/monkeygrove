import assert from 'node:assert/strict';
import { readGrove } from '../src/atlas/grove.js';
import { playFromFerry, refusePayouts } from './phone.mjs';
import { Rng } from '../src/rng.js';
import { checkupNext } from '../src/curriculum/checkup.js';
import { CONFIRM_TARGET, functioneringsniveau, curriculumStage } from '../src/curriculum/placement.js';
import { nextProblem } from '../src/mathengine.js';

// The unscored welcome is answered from the visible multiplication.
// Reconstruct subsequent seeded items from the saved draft and use the real
// number pad or tile. This never changes the profile behind the UI.
await playFromFerry('upper-check', async ({ page, tap, profile, errors, shot }) => {
  page.setDefaultTimeout(25000);
  const press = async selector => {
    await page.locator(selector).scrollIntoViewIfNeeded();
    await tap(selector);
  };
  const submit = async answer => {
    if (await page.locator('#np-val').isVisible()) {
      for (const n of String(answer)) await press(`[data-np="${n}"]`);
      await press('[data-np=ok]');
    } else await press(`[data-value="${answer}"]`);
  };
  await tap('#trip-home');
  await tap('#btn-settings');
  await press('#check-now');
  await press('[data-groep="8"]');
  await press('#checkup-bday-later');
  const equation = await page.locator('.placement-eq').textContent();
  const [, a, b] = equation.match(/(\d+)\s*×\s*(\d+)/);
  const start = await profile();
  await submit(a * b);
  for (let i = 1; i < 17; i++) {
    await page.locator('.placement-card button:not(:disabled)').first().waitFor();
    if (await page.locator('#checkup-retry,#checkup-done-play').isVisible()) break;
    await page.waitForFunction(count =>
      JSON.parse(localStorage.getItem('monkeygrove.save')).profiles[0].curriculum.checkupDraft?.answers.length === count, i);
    if (i === 2) {
      const first = (await profile()).curriculum.checkupDraft;
      await press('#checkup-stop');
      await page.waitForFunction(() => JSON.parse(localStorage.getItem('monkeygrove.save'))
        .profiles[0].curriculum.checkupDraft?.calibratedUpTo === 2);
      assert.equal((await profile()).bananas, start.bananas);
      await tap('#btn-settings');
      await press('#check-now');
      await page.locator('#checkup-stop').waitFor();
      assert.equal((await profile()).curriculum.checkupDraft.runId, first.runId);
    }
    const p = await profile(), machine = p.curriculum.checkupDraft;
    machine.flags.quit = false;
    const req = checkupNext(machine);
    if (req.purpose === 'bookend') await refusePayouts(page, p.bananas);
    assert.equal(req.type, 'item');
    const problem = nextProblem(p.math, {
      curriculum: p.curriculum, skill: req.skillId, kind: 'fetch', rng: new Rng(`checkup:${p.id}:${machine.runId}:${i}:${req.stepId}`),
      probe: { order: (req.stepId >> 3) + 1, targetSuccess: CONFIRM_TARGET, scaffold: req.scaffold ?? undefined,
        upper: req.stepId >= 40 && !req.unscored && req.scaffold !== 0 },
    });
    console.log(req.skillId, await page.locator('.placement-eq').textContent(), req.unscored ? 'warm' : 'scored');
    if (['percent_adv', 'scale'].includes(req.skillId)) await shot(req.skillId);
    await submit(problem.answer);
  }
  await page.locator('#checkup-retry').waitFor();
  await shot('retry');
  const unpaid = await profile();
  for (let i = 1; i <= 2; i++) {
    assert.equal(await page.evaluate(() => window.refused.length), i);
    assert.equal(await page.locator('#checkup-done-play,#checkup-plant').count(), 0);
    assert.equal(await page.locator('#checkup-retry:focus').count(), 1);
    const p = await profile();
    for (const key of ['bananas', 'math', 'curriculum', 'groveLand']) assert.deepEqual(p[key], unpaid[key]);
    assert.equal(p.bananas, start.bananas);
    assert.deepEqual(p.groveLand, start.groveLand);
    assert.equal(p.curriculum.checkup.completed, false);
    await page.keyboard.press('Enter');
  }
  await page.locator('#checkup-done-play').waitFor();
  const paid = await profile(), c = paid.curriculum;
  for (const attempt of await page.evaluate(() => window.refused)) {
    for (const key of ['bananas', 'math', 'curriculum', 'groveLand']) assert.deepEqual(attempt[key], paid[key]);
  }
  assert.equal(paid.bananas, start.bananas + 10);
  assert.equal(paid.groveLand.water, readGrove(start.groveLand).water + 1);
  assert.match(await page.locator('.placement-step').innerText(), /🍌 \+10.*🌱.*💧\s\+1/s);
  await shot('receipt');
  assert.equal(c.birthDate, null);
  assert.equal(c.groep, 8);
  assert.equal(curriculumStage(c), 'grade_8');
  assert.equal(c.checkup.itemsAsked, 13);
  assert.equal(functioneringsniveau(c).label, 'E8+');
  await press('#checkup-plant');
  await page.locator('#seed-2[aria-pressed=true]').waitFor();
  await tap('#flower-0');
  await shot('planted', 600);
  await page.reload();
  await tap('#attract-start');
  await page.locator('#btn-atlas').waitFor();
  const saved = await profile();
  assert.equal(saved.groveLand.plots.home.flowers[0], 2);
  assert.equal(saved.bananas, paid.bananas);
  assert.deepEqual(saved.math, paid.math);
  assert.deepEqual(saved.curriculum.checkup, c.checkup);
  assert.deepEqual(errors, []);
  console.log('Resumed after stopping, refused two payouts, retried by keyboard and planted one sunflower.');
  console.log('13 scored items and a warm-up and bookend passed. No birthday required.');
});
