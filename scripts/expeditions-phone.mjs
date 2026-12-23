import { rewardStory } from './reward-story.mjs';
import assert from 'node:assert/strict';
import { playFromFerry, failSave } from './phone.mjs';
import { mission } from '../src/expeditions/cases.js';
import { roles } from '../src/expeditions/book.js';

async function solveCase({ book, page, fit, act, shot, view }) {
  const d = (await book()).draft;
  const q = mission(d, 'nl');
  for (let i = d.index; i < q.stages.length; i++) {
    const item = q.stages[i];
    assert.equal(await page.locator('.ex-work h3').textContent(), item.prompt);
    await fit();
    const check = i === q.stages.length - 1 && q.role === 'restaurant';
    let submit;
    if (item.options) {
      const k = item.options.indexOf(item.answer);
      assert.equal(await page.locator('[data-ex=choice' + k + ']').textContent(), item.answer);
      submit = 'choice' + k;
    } else {
      for (const digit of String(item.answer)) await act('key' + digit);
      if (item.plot || (q.role === 'restaurant' && i === 4)) await shot(q.role + '-work');
      submit = 'submit';
    }
    if (check) {
      await failSave(page);
      await act(submit);
      await view('puzzle');
      assert.equal((await book()).draft.index, i);
      assert(await page.locator('.ex-tip').isVisible());
    }
    await act(submit);
  }
  await view('win');
  assert.match(await page.locator('.ex-prize').innerText(), /🌱.*💧/);
  await fit();
  console.log('Finished', d.role, d.grade, d.hard ? '1S' : '1F');
}

await playFromFerry('expeditions', async ({ page, tap, profile, shot, size, errors }) => {
  page.setDefaultTimeout(25000);
  const view = mode => page.locator('.expedition-screen[data-view=' + mode + ']').waitFor();
  const touch = async selector => {
    const b = page.locator(selector);
    await b.waitFor();
    await page.locator('#scene-transition').waitFor({ state: 'hidden' });
    await b.scrollIntoViewIfNeeded();
    await tap(selector);
  };
  const act = id => touch('[data-ex="' + id + '"]');
  const book = async () => (await profile()).expeditions;
  const fit = async () => assert.deepEqual(await page.locator('.expedition-screen button:visible').evaluateAll(nodes =>
    nodes.filter(el => {
      const r = el.getBoundingClientRect();
      return r.left < -1 || r.right > innerWidth + 1 || r.width < 47 || r.height < 47 || el.scrollWidth > el.clientWidth + 2;
    }).map(el => el.dataset.ex)), []);
  const solve = () => solveCase({ book, page, fit, act, shot, view });
  await touch('#trip-upper');
  await view('grades');
  await shot('welcome');
  await act('grade8');
  await shot('harbour');
  await fit();
  assert.equal((await profile()).curriculum.groep, 8);
  assert.equal((await profile()).curriculum.birthDate, null);
  const original = await profile();
  await act('job-restaurant');
  await shot('festival');
  await act('line');
  await act('hint');
  await shot('reading');
  const first = mission((await book()).draft, 'nl').stages[0];
  const right = first.options.indexOf(first.answer);
  await act('choice' + (1 - right));
  await act('choice' + right);
  assert.equal((await book()).draft.index, 1);
  await page.reload();
  await tap('#attract-start');
  await tap('#btn-villages');
  await touch('[data-do=expeditions]');
  await view('harbour');
  const onIsland = await profile();
  assert.equal(onIsland.bananas - original.bananas, 8); // daily island welcome
  await act('resume');
  assert.equal((await book()).draft.index, 1);
  await solve();
  assert.equal((await book()).rows.restaurant8F.solo, 0);
  await shot('result');
  await act('map');
  await act('track');
  await act('track');
  for (const id of roles.filter(id => id !== 'restaurant')) {
    if (id === 'weather') await size(390, 844);
    await act('job-' + id);
    if (['bridge', 'hotel', 'weather', 'architect'].includes(id)) await shot(id);
    await solve();
    assert.equal((await book()).rows[id + '8S'].solo, 1);
    await act('map');
  }
  await shot('all-lights');
  await act('job-architect');
  await shot('nets');
  await solve();
  assert.equal((await book()).rows.architect8S2.solo, 1);
  await act('map');
  await act('job-hotel');
  await shot('pie');
  await solve();
  assert.equal((await book()).rows.hotel8S2.solo, 1);
  await act('map');
  await act('grades');
  await act('grade6');
  await size(320, 568);
  await act('job-detective');
  await shot('small');
  await solve();
  await act('map');
  await act('grades');
  await act('grade7');
  await size(640, 360);
  await act('job-trade');
  await shot('sideways');
  await solve();
  const after = await profile();
  assert.equal(after.bananas, onIsland.bananas + 55);
  assert.equal(after.groveLand.water, onIsland.groveLand.water + 11);
  assert(after.groveLand.starSeeds >= 4);
  await rewardStory(page, '[data-ex=film]', profile);
  await page.locator('#seed-9').waitFor();
  assert.deepEqual(after.business, original.business);
  assert.equal(after.curriculum.groep, 8);
  await size(390, 844);
  await page.reload();
  await touch('#btn-parents');
  await page.locator('.family-details > summary').click();
  await page.locator('.ex-report').scrollIntoViewIfNeeded();
  await shot('parents');
  assert.equal(await page.locator('.ex-report tbody tr').count(), 4);
  assert.match(await page.locator('.ex-report').textContent(), /vraag begrijpen/);
  assert.deepEqual(errors, []);
  console.log('All seven lights, both levels, three groups, help, correction, progress, reload and parent summary passed.');
});
