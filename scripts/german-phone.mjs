import assert from 'node:assert/strict';
import { courseFor, loadCourse } from '../src/languageengine.js';
import { reader } from './book-reader.mjs';
import { playFromStart } from './phone.mjs';

const de = await loadCourse(courseFor('de'));

await playFromStart('german', async phone => {
  const { page, tap, size, profile, errors } = phone;
  const { press, snap, act, solve, target } = reader(phone, de);
  const state = async () => de.state((await profile()).language);
  await snap('entry');
  await tap('#de-new');
  await page.locator('.lt-covers').waitFor();
  await snap('books');
  const before = await profile();
  await act('grade4', 'book0');
  await snap('forest');
  const first = de.current(await state(), 0);
  await tryGermanSpelling(page);
  await page.reload();
  await press('[data-reader="0"]');
  await act('book0');
  assert.equal(await page.locator('.lt-hint').innerText(), first.hint);
  assert.deepEqual(de.current(await state(), 0), first);
  for (const i of [0, 1, 2]) {
    if (i) {
      await size(...(i === 1 ? [320, 568] : [740, 360]));
      await act('grade' + (i === 1 ? 6 : 7), 'book' + i);
      await snap('book-' + i);
    }
    for (let n = 0; n < 4; n++) {
      await solve(i);
      assert.match(await page.locator('.lt-task [role=status]').innerText(), /D(3\/4|6|7) [234]\.\d/);
      await act('next');
    }
    if (!i) assert(!await page.locator(target('secret')).count());
    else {
      await snap('visitor-' + i);
      await act('secret');
      await snap('tiles-' + i);
      await solve(i);
      await act('next');
    }
    await act(['end0', 'end2', 'end1'][i]);
    await snap('ending-' + i);
    if (!i) {
      await press('.lt-paper summary');
      await page.locator('textarea').fill('Mein verschwundener Brief');
    }
    await act('home');
  }
  await size(390, 844);
  await act('book0', 'choose', 'secret');
  await solve(0);
  await act('next', 'end2', 'coda');
  await snap('door');
  await act('music');
  await snap('journal');
  assert.match(await page.locator('[data-course=DE_BY]').innerText(), /mit Hilfe/);
  await act('home', 'grade3', 'studio');
  await snap('studio');
  await act('skill-spell', 'hint');
  await page.keyboard.press('Escape');
  await act('resume');
  await solve(-1);
  await act('studio', 'back', 'grade7', 'studio', 'skill-harbour');
  for (let n = 0; n < 6; n++) {
    if (n === 0 || n === 3) await snap('sources-' + n);
    await solve(-1);
    if (n < 5) await act('next');
  }
  await act('studio', 'back', 'back');
  const done = await profile(), book = await state();
  assert.deepEqual(book.books.map(b => b.seen), [5, 4, 2]);
  assert.deepEqual(book.books.map(b => b.level), [4, 6, 7]);
  assert.equal(book.log.length, 22);
  assert.equal(book.log[0].solo, false);
  assert(!JSON.stringify(done).includes('verschwundener'));
  assert.deepEqual(done.math, before.math);
  assert.deepEqual(done.curriculum, before.curriculum);
  await press('#de-leave');
  assert.equal(await page.locator('html').getAttribute('lang'), 'nl');
  await press('#btn-parents');
  await page.locator('[data-course="DE_BY"]').waitFor();
  assert.match(await page.locator('[data-course="DE_BY"]').innerText(), /Duits · Beieren/);
  await press('#scr-back');
  await tap('#attract-start');
  await tap('#group-8');
  await tap('#age-12');
  await tap('#btn-atlas');
  await tap('#language');
  await act('grade7', 'book1', 'hint', 'back');
  const dutch = (await profile()).language.courses.NL_NL;
  assert(dutch.books[1].help);
  await act('german');
  await snap('from-map');
  assert.deepEqual(await state(), book);
  await act('book1', 'back', 'back');
  await page.locator('.lt-screen[lang=nl] h2').waitFor();
  assert.deepEqual((await profile()).language.courses.NL_NL, dutch);
  await page.reload();
  await tap('#start-german');
  await press('#de-new');
  await act('grade5', 'book2');
  const players = await page.evaluate(() => JSON.parse(localStorage.getItem('monkeygrove.save')).profiles);
  assert.equal(players.length, 2);
  assert.deepEqual(players[1].language.gifts, [0, 0, 0]);
  assert.deepEqual(await state(), book);
  assert.deepEqual(errors, []);
  console.log('German stories, secret paths, journal, investigations, private writing, Dutch return and two profiles passed.');
}, undefined, '#start-german');

async function tryGermanSpelling(page) {
  const input = page.locator('.lt-task input');
  await input.fill('Slder');
  await input.evaluate(el => el.setSelectionRange(1, 2));
  await page.getByRole('button', { name: 'ä', exact: true }).tap();
  assert.equal(await input.inputValue(), 'Säder');
  await input.fill('schilder');
  await page.keyboard.press('Enter');
  assert.match(await page.locator('.lt-hint').innerText(), /Groß- und Kleinschreibung/);
}
