import assert from 'node:assert/strict';
import { courseFor, loadCourse } from '../src/languageengine.js';
import { reader } from './book-reader.mjs';
import { chooseLanguage, playFromStart } from './phone.mjs';

export async function playLibrary({ id, lang, reference, trySpelling, draft, assisted, report }) {
  const course = await loadCourse(courseFor(lang));
  const tag = course.region.id;
  const years = course.region.years;
  const levels = [4, years.at(-2), years.at(-1)];
  return playFromStart(id, async phone => {
    const { page, tap, profile, errors } = phone;
    const player = reader(phone, course);
    const { press, snap, act, solve } = player;
    const state = async () => course.state((await profile()).language);
    await chooseLanguage(page, lang);
    await snap('entry');
    await tap('#reader-new');
    await page.locator('.lt-covers').waitFor();
    await snap('books');
    const before = await profile();
    await act('grade4', 'book0');
    await snap('forest');
    const first = course.current(await state(), 0);
    await trySpelling(page, snap);
    await page.reload();
    await tap('#start-books');
    await press('[data-reader="0"]');
    await act('book0');
    assert.equal(await page.locator('.lt-hint').innerText(), first.hint);
    assert.deepEqual(course.current(await state(), 0), first);
    await finishBooks(phone, player, reference, draft, levels);
    await act('journal');
    await snap('journal');
    assert.match(await page.locator('[data-course=' + tag + ']').innerText(), assisted);
    await act('home', 'grade' + years[0], 'studio');
    await snap('studio');
    await act('skill-spell', 'hint');
    await page.keyboard.press('Escape');
    await act('resume');
    await solve(-1);
    await act('studio', 'back', 'grade' + years.at(-1), 'studio', 'skill-harbour');
    for (let n = 0; n < 6; n++) {
      if (n === 0 || n === 3) await snap('sources-' + n);
      await solve(-1);
      if (n < 5) await act('next');
    }
    const earned = await profile();
    assert.equal(earned.groveLand.water, 5);
    assert.equal(earned.bananas, before.bananas + 22);
    await act('plant');
    await page.locator('#seed-6[aria-pressed=true]').waitFor();
    assert.equal(await page.locator('#garden-view').count(), 0);
    await tap('#flower-0');
    await phone.shot('planted');
    await tap('#atlas-close');
    await act('back');
    const done = await profile(), book = await state();
    assert.deepEqual(book.books.map(b => b.seen), [5, 4, 2]);
    assert.deepEqual(book.books.map(b => b.level), levels);
    assert.equal(book.log.length, 22);
    assert.equal(done.groveLand.plots.home.flowers[0], 6);
    assert.equal(done.flags.needsWelcome, true);
    assert.equal(book.log[0].solo, false);
    assert(!JSON.stringify(done).includes(draft));
    assert.deepEqual(done.math, before.math);
    assert.deepEqual(done.curriculum, before.curriculum);
    await press('#reader-leave');
    await chooseLanguage(page, 'nl');
    assert.equal(await page.locator('html').getAttribute('lang'), 'nl');
    await press('#btn-parents');
    await page.locator('[data-course=' + tag + ']').waitFor();
    assert.match(await page.locator('[data-course=' + tag + ']').innerText(), report);
    await press('#scr-back');
    await tap('#attract-start');
    await tap('#group-8');
    await tap('#age-12');
    await tap('#btn-atlas');
    await tap('#ck-on'); // The finished books light their hours first.
    await tap('#language');
    await act('grade7', 'book1', 'hint', 'back');
    const dutch = (await profile()).language.courses.NL_NL;
    assert(dutch.books[1].help);
    await chooseLanguage(page, lang);
    await snap('from-map');
    assert.deepEqual(await state(), book);
    await act('book1', 'back');
    await chooseLanguage(page, 'nl');
    await page.locator('.lt-screen[lang=nl] h2').waitFor();
    assert.deepEqual((await profile()).language.courses.NL_NL, dutch);
    await page.reload();
    await tap('#start-books');
    await chooseLanguage(page, lang);
    await press('#reader-new');
    await act('grade5', 'book2');
    const players = await page.evaluate(() => JSON.parse(localStorage.getItem('monkeygrove.save')).profiles);
    assert.equal(players.length, 2);
    assert.deepEqual(players[0].groveLand, done.groveLand);
    assert.equal(players[1].groveLand?.water ?? 0, 0);
    assert.deepEqual(players[1].language.gifts, [0, 0, 0]);
    assert.deepEqual(await state(), book);
    assert.deepEqual(errors, []);
    console.log(tag, 'stories, secret paths, journal, investigations, private writing, Dutch return and two profiles passed.');
  }, undefined, '#start-books');
}

async function finishBooks({ page, size }, { press, snap, act, solve, target }, reference, draft, levels) {
  for (const i of [0, 1, 2]) {
    if (i) {
      await size(...(i === 1 ? [320, 568] : [740, 360]));
      await act('grade' + levels[i], 'book' + i);
      await snap('book-' + i);
    }
    for (let n = 0; n < 4; n++) {
      await solve(i);
      assert.match(await page.locator('.lt-task [role=status]').innerText(), reference);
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
      await page.locator('textarea').fill(draft);
    }
    await act('home');
  }
  await size(390, 844);
  await act('book0', 'choose', 'secret');
  await solve(0);
  await act('next', 'end2', 'coda');
  await snap('door');
}
