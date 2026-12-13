import assert from 'node:assert/strict';
import { playFromFerry } from './phone.mjs';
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
  await submit(a * b);
  for (let i = 1; i < 17; i++) {
    await page.locator('.placement-card button:not(:disabled)').first().waitFor();
    if (await page.locator('#checkup-done-play').isVisible()) break;
    await page.waitForFunction(count =>
      JSON.parse(localStorage.getItem('monkeygrove.save')).profiles[0].curriculum.checkupDraft?.answers.length === count, i);
    const p = await profile(), machine = p.curriculum.checkupDraft;
    const req = checkupNext(machine);
    assert.equal(req.type, 'item');
    const problem = nextProblem(p.math, {
      skill: req.skillId, kind: 'fetch', rng: new Rng(`checkup:${p.id}:${machine.runId}:${i}:${req.stepId}`),
      probe: { targetSuccess: CONFIRM_TARGET, scaffold: req.scaffold ?? undefined,
        upper: req.stepId >= 40 && !req.unscored && req.scaffold !== 0 },
    });
    console.log(req.skillId, await page.locator('.placement-eq').textContent(), req.unscored ? 'warm' : 'scored');
    if (['percent_adv', 'scale'].includes(req.skillId)) await shot(req.skillId);
    await submit(problem.answer);
  }
  await page.locator('#checkup-done-play').waitFor();
  const c = (await profile()).curriculum;
  assert.equal(c.birthDate, null);
  assert.equal(c.groep, 8);
  assert.equal(curriculumStage(c), 'grade_8');
  assert.equal(c.checkup.itemsAsked, 13);
  assert.equal(functioneringsniveau(c).label, 'E8+');
  assert.deepEqual(errors, []);
  console.log('13 scored items and a warm-up and bookend passed. No birthday required.');
});
