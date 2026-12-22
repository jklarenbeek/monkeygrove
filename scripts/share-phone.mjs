import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

// The development journey pins the exact 7 ÷ 3 case. On installed builds,
// prime only prerequisite skills on a disposable profile. Take the normal
// island route and solve the exercise displayed by the production game.
async function enterIsland({ page, tap }) {
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('monkeygrove.save'));
    const skills = save.profiles[0].math.skills;
    for (const id of ['div_facts','share']) skills[id] = { r: 1200, n: 10, hist: Array(10).fill(1) };
    localStorage.setItem('monkeygrove.save', JSON.stringify(save));
  });
  // The adaptive picker can lead with a review of a different skill.
  for (let tries = 0; tries < 10; tries++) {
    await page.reload();
    await tap('#attract-start');
    await tap('#btn-atlas');
    await tap('#sail-stump');
    await page.locator('#btn-action').filter({ hasText: '🥥' }).waitFor();
    await tap('#btn-action');
    await page.locator('#banner-equation').waitFor();
    await page.locator('#scene-transition').waitFor({ state: 'hidden' });
    const text = await page.locator('#banner-equation').innerText();
    console.log('Sharing Stump', text);
    if (!await page.locator('.undo-share').isVisible()) continue;
    const [total, size] = text.split(' ÷ ').map(Number);
    if (total % size) return;
  }
  assert.fail('No remainder chamber reached');
}

async function startRoom(page, seed, skill, lang) {
  await page.evaluate(async ({ seed, skill, lang }) => {
    const { Rng } = await import('./src/rng.js');
    const { setLang } = await import('./src/i18n.js');
    const g = window.__game;
    setLang(lang);
    g.rng = new Rng(seed);
    g.debugChamber(skill, 'share');
  }, { seed, skill, lang });
}

async function checkLayout(page) {
  const issues = await page.evaluate(() => {
    const banner = document.querySelector('#banner').getBoundingClientRect();
    const missed = [];
    for (const b of document.querySelectorAll('#touch-board button, #btn-action, #btn-hint')) {
      const r = b.getBoundingClientRect();
      const center = document.elementFromPoint(r.x+r.width/2, r.y+r.height/2);
      if (r.width < 48 || r.height < 48 || !b.contains(center) ||
          (r.top < banner.bottom && r.right > banner.left && r.left < banner.right)) {
        missed.push({ size: [innerWidth, innerHeight], label: b.ariaLabel, rect: r.toJSON(), banner: banner.toJSON(),
          hit: center?.outerHTML.slice(0,60) });
      }
    }
    if (banner.right > innerWidth || banner.left < 0 || banner.height > innerHeight*.3) missed.push('banner');
    return missed;
  });
  assert.deepEqual(issues, []);
}

async function checkSizes({ page, size }) {
  for (const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]) {
    for (const large of [true,false]) {
      await page.evaluate(on => {
        const root = document.documentElement;
        root.classList.toggle('high-contrast', on);
        root.classList.toggle('reduce-motion', on);
        root.style.setProperty('--text-scale', on ? '1.3' : '1');
      }, large);
      await size(w,h);
      await page.locator('#banner-instruction').waitFor();
      await checkLayout(page);
    }
  }
  await size(320,568);
}

await playFromStart('share', async phone => {
  const { page, tap, profile, errors, shot, production } = phone;
  page.setDefaultTimeout(25000);
  await tap('#group-6');
  await tap('#age-10');
  await page.locator('#btn-atlas').waitFor();
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  if (production) await enterIsland(phone);
  else await startRoom(page, 4, 'div_remainder', 'nl');
  const equation = page.locator('#banner-equation');
  const cue = page.locator('#banner-instruction');
  const bubble = page.locator('#bubble-text');
  const dismiss = async () => {
    while (await page.locator('#bubble-next').isVisible()) await tap('#bubble-next');
  };
  const deal = i => tap('#touch-board button:nth-child(' + (i+1) + ')');
  await shot('intro', 850);
  await dismiss();
  await cue.waitFor();
  await shot('problem');
  await checkLayout(page);
  assert.match(await cue.innerText(), /rest.*stronk/);
  const [total, groups] = (await equation.innerText()).split(' ÷ ').map(Number);
  const left = total % groups, each = Math.floor(total/groups);
  if (!production) assert.deepEqual([total,groups], [7,3]);
  assert(left > 0);
  assert.equal(await page.locator('#touch-board button:not(.undo-share)').count(), groups);
  if (!production) await checkSizes(phone);
  const before = await profile();
  for (let i = 0; i < total - left; i++) await deal(i % groups);
  await page.locator('#btn-action.ready').waitFor();
  await shot('ready');
  assert.match(await cue.innerText(), new RegExp(each + ' per mandje, ' + left + ' over.*✅'));
  assert.equal((await profile()).stats.correct, before.stats.correct);
  await tap('#btn-hint');
  await shot('hint');
  assert.match(await bubble.innerText(), /over.*✅/);
  await deal(0);
  await shot('extra');
  assert.match(await cue.innerText(), /↶/);
  assert.equal(await page.locator('#btn-action.ready').count(), 0);
  await tap('#btn-action');
  assert.match(await bubble.innerText(), /↶/);
  await tap('.undo-share');
  await page.locator('#btn-action.ready').waitFor();
  await tap('#btn-action');
  await shot('solved', 350);
  assert.equal(await equation.innerText(), `${total} = ${groups} × ${each} + ${left}`);
  await page.waitForFunction(count => JSON.parse(localStorage.getItem('monkeygrove.save')).profiles[0].stats.correct > count, before.stats.correct);
  const after = await profile();
  assert.equal(after.stats.correct, before.stats.correct + 1);
  assert.equal(after.stats.wrong, before.stats.wrong + 1);
  assert.equal(after.stats.berries, before.stats.berries + left);
  const row = after.math.log.at(-1);
  assert.equal(row.skill, 'div_remainder');
  assert(row.ok && row.hint);
  assert.equal(row.solo, false);
  assert.equal(row.support, 'correction');
  assert.equal(row.observation.hintId, 'share_ready');
  assert.deepEqual(row.observation.pattern, Array(groups).fill(each));
  await page.locator('#banner:not(.solved)').waitFor();
  assert.equal(await page.locator('#btn-action.ready').count(), 0);
  if (!production) {
    await startRoom(page, 2, 'div_remainder', 'en');
    await dismiss();
    assert.equal(await equation.innerText(), '11 ÷ 3');
    await checkSizes(phone);
    for (let i = 0; i < 9; i++) await deal(i%3);
    await shot('english');
    assert.match(await cue.innerText(), /3 in each basket, 2 left over/);
    await page.keyboard.press('Backspace');
    assert.equal(await page.locator('#btn-action.ready').count(), 0);
    await deal(2);
    // Enter activates the focused control, including a basket after a tap.
    await page.locator('#btn-action').press('Enter');
    await shot('two-left', 400);
    assert.equal(await equation.innerText(), '11 = 3 × 3 + 2');
    await page.locator('#banner:not(.solved)').waitFor();
    await startRoom(page, 11, 'share', 'nl');
    await dismiss();
    await cue.waitFor();
    assert.match(await cue.innerText(), /Verdeel 12 kokosnoten eerlijk over 3 mandjes/);
    const [n,k] = (await equation.innerText()).split(' ÷ ').map(Number);
    for (let i = 0; i < n; i++) await deal(i%k);
    await tap('#btn-action');
    await shot('exact', 350);
    assert.equal(await equation.innerText(), `${n} ÷ ${k} = ${n/k}`);
  }
  assert.deepEqual(errors, []);
  console.log('Remainder cue, last round, hint, overshoot, undo, result, one reward and next problem passed.');
});
