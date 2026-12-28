import assert from 'node:assert/strict';
import { playFromStart, chooseLanguage } from './phone.mjs';
import { checkupNext } from '../src/curriculum/checkup.js';
import { CONFIRM_TARGET } from '../src/curriculum/placement.js';
import { nextProblem } from '../src/mathengine.js';
import { Rng } from '../src/rng.js';

// Use the real school selector and check. Only read the save, never inject
// a pack, year or answers. Production replays are offline after installation.
await playFromStart('maths', async ({ page, tap, profile, size, shot, errors }) => {
  page.setDefaultTimeout(30000);
  await chooseLanguage(page, 'en-US');
  await tap('#scr-back');
  await tap('#attract-start');
  await tap('#name-skip');
  const picker = page.locator('#math-school');
  assert.equal(await picker.inputValue(), 'US_MA');
  assert.equal(await picker.locator('option').count(), 9);
  await size(320, 568);
  const years = { NL_PO: '8', GB_ENG: 'Year 7', US_MA: 'Grade 6', NZ_NZ: 'Year 8', DE_BY: 'Year 6',
    RU_RU: 'Year 6', ES_ES: 'Year 6', PT_PT: 'Year 6', FR_FR: '6e' };
  for (const [region, year] of Object.entries(years)) {
    await picker.selectOption(region);
    assert.equal(await page.locator('#group-8').textContent(), year);
    const spill = await page.locator('.at-welcome').evaluate(root => [root, ...root.querySelectorAll('button,select')]
      .filter(el => el.offsetHeight < 44 || el.scrollWidth > el.clientWidth + 1)
      .map(el => [el.id, el.offsetHeight, el.scrollWidth, el.clientWidth]));
    if (spill.length) await shot('spill');
    assert.deepEqual(spill, [], region + ' readable targets');
  }
  await shot('years-fr');
  await picker.selectOption('US_MA');
  await tap('#group-8');
  await tap('#age-11');
  await tap('#btn-settings');
  await chooseLanguage(page, 'fr');
  const press = async sel => {
    await page.locator(sel).scrollIntoViewIfNeeded();
    await tap(sel);
  };
  // The developer tools draw the settings again a moment after a new language.
  await page.locator('#check-now', { hasText: 'Mimi jette un coup d’œil' }).waitFor();
  await press('#check-now');
  assert.equal(await page.locator('[data-groep="8"] .t-name').textContent(), 'Niveau 6');
  await press('[data-groep="8"]');
  await press('#checkup-bday-later');
  const submit = async answer => {
    if (await page.locator('#np-val').isVisible()) {
      for (const digit of String(answer)) await press(`[data-np="${digit}"]`);
      await press('[data-np=ok]');
    } else await press(`[data-value="${answer}"]`);
  };
  const [, a, b] = (await page.locator('.placement-eq').textContent()).match(/(\d+)\s*×\s*(\d+)/);
  await submit(a * b);
  for (let i = 1; i < 15; i++) {
    await page.waitForFunction(count =>
      JSON.parse(localStorage.getItem('monkeygrove.save')).profiles[0].curriculum.checkupDraft?.answers.length === count, i);
    await page.locator('.placement-card button:not(:disabled)').first().waitFor();
    const p = await profile(), machine = p.curriculum.checkupDraft;
    assert.equal(machine.packId, 'US_MA');
    const req = checkupNext(machine);
    if (i === 1) assert.equal(req.skillId, 'frac_equiv');
    const problem = nextProblem(p.math, {
      curriculum: p.curriculum, skill: req.skillId, kind: 'fetch',
      rng: new Rng(`checkup:${p.id}:${machine.runId}:${i}:${req.stepId}`),
      probe: { order: (req.stepId >> 3) + 1, targetSuccess: CONFIRM_TARGET,
        scaffold: req.scaffold ?? undefined, upper: req.stepId >= 40 && !req.unscored && req.scaffold !== 0 },
    });
    if (i === 1 || req.skillId === 'percent_of') await shot(req.skillId);
    await submit(problem.answer);
  }
  await page.locator('#checkup-done-play').waitFor();
  assert.match(await page.locator('.placement-step').innerText(), /🍌 \+10.*🌱.*💧\s\+1/s);
  await press('#checkup-done-play');
  const before = await profile();
  assert.equal(before.curriculum.checkup.itemsAsked, 13);
  assert(before.curriculum.checkup.allClear);
  await tap('#btn-home');
  await tap('#btn-parents');
  await tap('.family-details > summary');
  const select = page.locator('[data-pack]');
  assert.equal(await select.inputValue(), 'US_MA');
  const year = page.locator('[data-stage] option:checked');
  await select.selectOption('FR_FR');
  await page.waitForFunction(() => document.querySelector('[data-stage] option:checked')?.textContent === '6e');
  assert.equal((await profile()).curriculum.checkup.completed, false);
  // The page is drawn again from the saved profile before the next command runs.
  await page.locator('[data-stage]').selectOption('grade_6');
  assert.equal((await profile()).curriculum.confirmedStage, 'grade_6');
  assert.equal(await year.textContent(), 'CM1');
  await page.locator('[data-strictness]').selectOption('strict');
  assert.equal(await page.locator('[data-strictness]').inputValue(), 'strict');
  await select.scrollIntoViewIfNeeded();
  await shot('parent-fr');
  await select.selectOption('US_MA');
  await page.waitForFunction(() => document.querySelector('[data-stage] option:checked')?.textContent === 'Niveau 6');
  await page.reload();
  await tap('#attract-start');
  await tap('#btn-atlas');
  await tap('#more');
  await tap('#school');
  assert.equal(await picker.inputValue(), 'US_MA');
  assert.equal(await page.locator('#group-8').textContent(), 'Niveau 6');
  const after = await profile();
  assert.equal(after.lang, 'fr');
  assert.equal(after.curriculum.strictness, 'strict');
  assert.deepEqual(after.curriculum.checkup, before.curriculum.checkup);
  assert.deepEqual(after.math, before.math);
  assert.deepEqual(errors, []);
  console.log('Nine school choices, 13 Massachusetts probes in French, parent settings, return and reload passed.');
}, undefined, '#start-settings');
