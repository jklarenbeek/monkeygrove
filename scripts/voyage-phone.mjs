import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { playFromStart, chooseLanguage } from './phone.mjs';
import { loadCourse } from '../src/language/course.js';
import { GB, NL } from '../src/language/curricula.js';
import { reader } from './book-reader.mjs';

const dutch = await loadCourse(NL);
const gb = await loadCourse(GB);
const all = process.argv.includes('--all');

async function solve({ page, tap }) {
  // The text of the question is the only input to the answer key.
  if (await page.locator('.vz input[type=text]').count()) {
    const body = await page.locator('.vz').innerText();
    const q = [...dutch.bank, ...dutch.harbour].find(q => body.includes(q.prompt) && !q.options);
    assert(q, body);
    await page.locator('.vz input').fill(q.answer);
    await tap('#vz-send');
  } else {
    const count = await page.locator('.vz-options button').count();
    for (let i = 0; i < count && !await page.locator('#vz-next').count(); i++) await tap('#vz-a' + i);
  }
  await tap('#vz-next');
}

async function tours(phone) {
  const { page, tap, profile, shot, size } = phone;
  await tap('#vz-chart');
  await shot('chart');
  assert(await page.locator('#vz-book7').isDisabled());
  const close = () => tap('#atlas-close');
  for (let i = 0; i < (all ? 8 : 2); i++) {
    await tap('#vz-book' + i);
    if (!i) await shot('midnight');
    await solve(phone);
    if (!i) {
      await close();
      await tap('#vz-book0');
      assert.equal((await profile()).voyage.chapters[0].step, 1);
      await shot('bookmark');
    }
    await solve(phone);
    await solve(phone);
    await tap('#vz-hear');
    if (!i) await shot('music');
    for (let j = 0; j < (i === 7 ? 7 : 4); j++) {
      const current = await page.locator('.vz-path b').innerText();
      const n = ['☀️', '🌙', '⭐'].indexOf(current);
      assert(n >= 0);
      await tap('#vz-note' + n);
    }
    const ending = await page.locator('#vz-end3').count() ? 3 : 1;
    if (i === 1) {
      assert.equal(ending, 3);
      await size(320, 568);
      await shot('secret');
    }
    await tap('#vz-end' + ending);
    assert.equal((await profile()).voyage.chapters[i].last, ending);
    await tap('#vz-finish');
  }
  await close();
}

async function studios(phone) {
  const { page, tap, shot } = phone;
  await tap('#vz-math');
  await tap('#volume');
  await shot('box');
  await solve(phone);
  await tap('#atlas-close');
  await tap('#quotient');
  await shot('division');
  for (let i = 0; i < 10 && !await page.locator('#vz-walk').count(); i++) await solve(phone);
  await tap('#vz-walk');
  await tap('#atlas-close');
  await tap('#atlas-close');
  await tap('#vz-write');
  await tap('#vz-dict');
  await tap('#vz-show');
  const word = await page.locator('.vz-card strong').innerText();
  await tap('#vz-hide');
  assert(!(await page.locator('.vz').innerText()).includes(word));
  await page.locator('.vz input').fill(word);
  await tap('#vz-send');
  await tap('#vz-next');
  await tap('#atlas-close');
  await tap('#vz-case0');
  await solve(phone);
  await solve(phone);
  await page.locator('.vz textarea').fill('Pip, kom bij de molen. De brug is dicht.');
  await tap('#vz-review');
  const contrast = await page.locator('.vz .at-note:visible').evaluate(el => {
    const luminance = colour => colour.match(/\d+/g).slice(0, 3).reduce((sum, n, i) => {
      const c = n / 255;
      return sum + [0.2126, 0.7152, 0.0722][i] * (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
    }, 0);
    const css = getComputedStyle(el);
    const a = luminance(css.backgroundColor), b = luminance(css.color);
    return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  });
  assert(contrast >= 4.5, 'Writing advice contrast ' + contrast);
  await shot('sources');
  await tap('#atlas-close');
  await tap('#atlas-close');
  await tap('#vz-mixed');
  await tap('#vz-begin');
  for (let i = 0; i < 12; i++) await solve(phone);
  await page.locator('#vz-again').waitFor();
  await shot('mixed');
  await tap('#atlas-close');
  await tap('#vz-focus');
  await page.locator('#vz-verbal').waitFor();
  await tap('#atlas-close');
}

async function transfer({ page, tap, shot, profile }) {
  await tap('#btn-parents');
  await tap('#vz-family');
  await tap('#vz-months');
  await tap('#vz-verbal');
  await shot('progress');
  await tap('#vz-transfer');
  const ready = page.waitForEvent('download');
  await tap('#vz-export');
  const raw = readFileSync(await (await ready).path());
  assert(!raw.includes('Pip, kom bij'));
  const load = buffer => page.locator('input[type=file]').setInputFiles({ name: 'grove.json', mimeType: 'application/json', buffer });
  await load(Buffer.from('{}'));
  await page.locator('.at-note:visible').waitFor();
  await load(raw);
  await tap('#vz-add');
  const copy = await page.evaluate(() => JSON.parse(localStorage.getItem('monkeygrove.save')).profiles[1]);
  assert.deepEqual(copy.voyage, (await profile()).voyage);
  assert.notEqual(copy.id, (await profile()).id);
}

await playFromStart('voyage', async phone => {
  const { tap, page, errors, shot, profile } = phone;
  page.setDefaultTimeout(22000);
  await tap('#group-8');
  await tap('#age-12');
  await tap('#btn-atlas');
  await tap('#vz-open');
  await page.locator('#vz-chart').waitFor();
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.vz')).opacity === '1');
  await shot('first');
  await tap('#vz-pilot');
  await tap('#vz-audio');
  await page.locator('.vz select').first().selectOption({ index: 1 });
  const result = page.waitForEvent('download');
  await tap('#vz-notes');
  assert.equal(readFileSync(await (await result).path(), 'utf8'), 'Muziek bij start · Ja');
  await tap('#atlas-close');
  await tours(phone);
  await studios(phone);
  await tap('#atlas-close');
  // The finished mystery lights its hour before the map opens again.
  await tap('#ck-on');
  assert(await page.locator('.at-chart .lit').count() > 0);
  await tap('#atlas-close');
  await tap('#btn-home');
  await tap('#start-settings');
  await page.locator('#tg-retro').tap();
  assert(await page.locator('html').evaluate(el => el.classList.contains('retro')));
  await page.locator('#scr-back').tap();
  await page.locator('#attract-start').waitFor();
  await chooseLanguage(page, 'en-GB');
  await tap('#attract-start');
  await tap('#btn-atlas');
  await tap('#language');
  const { act, snap, solve: read } = reader(phone, gb);
  await snap('england');
  await act('book0');
  await read(0);
  assert((await profile()).language.courses.EN_GB);
  assert(!(await profile()).language.courses.EN_NZ);
  await page.reload();
  await chooseLanguage(page, 'nl');
  await transfer(phone);
  assert.deepEqual(errors, []);
  console.log('Voyage, guided maths, comparison, dictation, mixed practice, English and transfer passed');
});
