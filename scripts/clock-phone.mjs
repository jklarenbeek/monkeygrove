// The island clock on the installed build: read the time, light the hours, turn the star wheels and
// walk to the island of the thirteenth hour. The stories themselves have journeys of their own.
import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

await playFromStart('clock', async ({ page, tap, shot, size, profile, errors }) => {
  page.setDefaultTimeout(25000);
  // A synthetic explorer has finished these stories, counted from one o'clock.
  const finish = async hours => {
    await page.evaluate(hours => {
      const save = JSON.parse(localStorage.getItem('monkeygrove.save')), p = save.profiles[0];
      const told = i => hours.includes(i + 1);
      p.voyage = { v: 1, chapters: Array.from({ length: 8 }, (_, i) => told(i) ? { seen: 1, last: 1, step: 0 } : { seen: 0, last: 0, step: 0 }), recent: [] };
      p.language = { v: 2, gifts: [8, 9, 10].map(i => told(i) ? 1 : 0), courses: { NL_NL: { v: 1, course: 'NL_NL', grade: 6, skills: {}, log: [],
        books: [8, 9, 10].map(i => ({ level: 6, seed: 7, at: 0, last: told(i) ? 1 : 0, seen: told(i) ? 1 : 0 })) } } };
      if (told(11)) p.chorus = { v: 1, plays: Array(7).fill(1), solo: [], bar: [1, 1, 2, 4], tune: [0, 1, 2, 3, 4, 3, 2, 0] };
      // The game writes its own copy while the page closes. Put this one back as the next page opens.
      sessionStorage.setItem('clock-journey', JSON.stringify(save));
    }, hours);
    await page.reload();
    await tap('#attract-start');
    await page.locator('#btn-atlas').waitFor();
    await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  };
  const lit = () => page.locator('.at-chart .lit').count();
  const solve = async () => {
    for (let i = 0; i < 12 && !await page.locator('#ck-next').isVisible(); i++) {
      await tap('#ck-hint');
      await tap('.ck-wheels .look');
    }
    await page.locator('#ck-next').waitFor();
  };
  await tap('#group-6');
  await tap('#age-10');
  await page.locator('#btn-atlas').waitFor();
  await tap('#btn-atlas');
  await shot('dial');
  assert.equal(await page.locator('.at-chart [data-hour]').count(), 12);
  assert.equal(await lit(), 0);
  // Twelve islands, each large enough for a finger, also on the smallest phone.
  for (const [w, h] of [[320, 568], [390, 780]]) {
    await size(w, h);
    const sizes = await page.locator('.at-chart circle[data-trip]:not([data-trip=clock])').evaluateAll(all => all.map(c => c.getBoundingClientRect().width));
    assert.equal(sizes.length, 12);
    assert(sizes.every(n => n >= 43), `${w} px: ${Math.min(...sizes)}`);
  }
  // A tap on a village sets the explorer down there.
  await tap('[data-trip="walk-bloom"]');
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  await shot('bloom', 1200);
  await tap('#btn-atlas');
  await tap('#clock');
  await shot('clock');
  assert(await page.locator('#ck-wheels').isDisabled());
  const now = await page.evaluate(() => [new Date().getHours(), Math.floor(new Date().getMinutes() / 5) * 5].map(n => String(n).padStart(2, '0')).join(''));
  if (await page.locator('#time-' + now).count()) {
    await tap('#time-' + now);
    await page.locator('.ck-ask output').waitFor();
  }
  await finish([1, 2, 9]);
  await tap('#btn-atlas');
  await page.locator('#ck-on').waitFor();
  await shot('three', 1400);
  await tap('#ck-wheels');
  assert.equal(await page.locator('.ck-wheels button:enabled').count(), 4);
  for (let i = 0; i < 3; i++) {
    await solve();
    if (!i) await shot('star');
    await tap('#ck-next');
  }
  assert.equal((await profile()).clock.stars.length, 3);
  await tap('#atlas-close');
  assert.equal(await lit(), 3);
  await finish([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  await tap('#btn-atlas');
  await shot('thirteen', 1800);
  await tap('#ck-go');
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  await page.locator('#btn-action').filter({ hasText: '✨' }).waitFor();
  await shot('island', 1200);
  await tap('#btn-action');
  await page.locator('.ck-pages li').first().waitFor();
  assert.equal(await page.locator('.ck-pages li').count(), 11);
  await shot('hour');
  await tap('#ck-tune');
  await tap('#atlas-close');
  await tap('#btn-atlas');
  assert.equal(await lit(), 12);
  assert.equal(await page.locator('[data-trip="walk-hour"]').count(), 1);
  await shot('whole');
  const { clock } = await profile();
  assert.equal(clock.seen, 8191);
  assert.equal(clock.stars.length, 3);
  assert.deepEqual(errors, []);
  console.log('Twelve hours, the time, star wheels, saved stars, the thirteenth chime and the unwritten hour passed');
}, () => {
  const save = sessionStorage.getItem('clock-journey');
  if (!save) return;
  sessionStorage.removeItem('clock-journey');
  localStorage.setItem('monkeygrove.save', save);
});
