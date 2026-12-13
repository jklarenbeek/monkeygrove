import assert from 'node:assert/strict';
import { courseFor, loadCourse } from '../src/languageengine.js';
import { playFromStart } from './phone.mjs';

const dutch = await loadCourse(courseFor('nl'));
const english = await loadCourse(courseFor('en'));
const american = await loadCourse(courseFor('en', { id: 'EN_US_MA' }));

// Real touchscreen and keyboard, actual saves, no hooks or seeded profiles.
// The practice engine is only used as an answer key by this player.
function reader({ page, profile, tap, shot, errors }, course = dutch) {
  page.setDefaultTimeout(18000);
  const target = key => '[data-lt="' + key + '"]';
  async function press(selector) {
    await page.locator(selector).evaluate(el => el.scrollIntoView({ block: 'nearest', behavior: 'instant' }));
    await tap(selector);
  }
  async function act(...keys) {
    for (const key of keys) await press(target(key));
  }
  async function snap(name) {
    await page.locator('.lt-wrap h2').waitFor();
    await shot(name);
    assert.equal(await page.locator('.lt-screen').getAttribute('lang'), course === dutch ? 'nl' : course.region.locale);
    const text = await page.locator('.lt-screen').innerText();
    assert.doesNotMatch(text, course === dutch ? /English practice|Read on|New Zealand|Put the pieces|All books/ :
      /Taal oefenen|Groep |Lees verder|Geheim pad|Einde |Alle boeken|Vertel verder|De achtste|Zet de|Controleer/);
    assert.equal(await page.locator('#screens .screen').count(), 1);
    assert(await page.locator('.lt-screen').evaluate(el => el.scrollWidth <= el.clientWidth + 1), name);
    assert.deepEqual(errors, []);
  }
  async function solve(i) {
    const q = course.current(course.state((await profile()).language), i);
    assert.equal(await page.locator('#lt-prompt').innerText(), q.prompt);
    if (q.options) await act('opt' + q.options.indexOf(q.answer));
    else if (q.parts) {
      await act('tile0', 'undo');
      let rest = q.answer;
      while (rest) {
        const part = q.parts.find(v => rest.startsWith(v));
        assert(part);
        await act('tile' + q.parts.indexOf(part));
        rest = rest.slice(part.length).trim();
      }
      await press('.lt-task button[type=submit]');
    } else {
      await page.locator('.lt-task input').fill(q.answer);
      await page.keyboard.press('Enter');
    }
    await page.locator('.lt-task [role=status]').waitFor();
    assert.equal(course.state((await profile()).language).log.at(-1).id, q.id);
  }

  return { press, snap, act, solve, target };
}

await playFromStart('language', async phone => {
  const { page, tap, size, profile } = phone;
  const { press, snap, act, solve, target } = reader(phone);
  await tap('#group-8');
  await tap('#age-12');
  await tap('#btn-atlas');
  const before = await profile();
  await tap('#language');
  await snap('books');
  assert.equal(await page.locator(target('grade8')).getAttribute('aria-pressed'), 'true');
  await act('book0');
  await snap('forest');
  const first = dutch.current(dutch.state((await profile()).language), 0);
  await act('opt' + ((first.options.indexOf(first.answer) + 1) % 3));
  assert.equal(dutch.state((await profile()).language).log.length, 0);
  await snap('retry');
  await page.reload();
  await tap('#attract-start');
  await tap('#btn-atlas');
  await tap('#language');
  await act('book0');
  assert.deepEqual(dutch.current(dutch.state((await profile()).language), 0), first);
  assert.equal(await page.locator('.lt-hint').innerText(), first.hint);
  await solve(0);
  assert.equal(dutch.state((await profile()).language).skills.read.solo, 0);
  await snap('found');
  await act('next');
  for (const i of [0, 1, 2]) {
    if (i) await act('book' + i);
    for (let n = i ? 0 : 1; n < 4; n++) {
      if (n === 1) await snap('page-' + i);
      await solve(i);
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
      await page.locator('textarea').fill('Mijn onbewaarde boodschap');
      await act('music');
      assert(!await page.locator('[data-song-act=open-2]').isDisabled());
      assert(await page.locator('[data-song-act=open-3]').isDisabled());
      await press('[data-song-act=tales]');
      await size(320, 568);
    } else if (i === 1) {
      await act('home');
      await size(740, 360);
    }
  }
  await act('coda');
  await snap('coda');
  await concert(phone, { act, press, snap });
  await size(1024, 740);
  await act('home');
  await snap('shelf');
  await act('book0', 'choose', 'secret');
  await snap('return');
  await solve(0);
  await act('next', 'end2', 'home', 'grade6', 'studio');
  await size(360, 640);
  await snap('studio');
  await act('skill-verb', 'hint');
  await page.keyboard.press('Escape');
  await act('resume');
  await solve(-1);
  await act('next');
  await solve(-1);
  await act('studio', 'skill-order');
  await solve(-1);
  await act('studio', 'mix');
  await solve(-1);
  await act('studio', 'skill-harbour');
  for (let k = 0; k < 9; k++) {
    if (k === 0 || k === 7) await snap('sources-' + k);
    await solve(-1);
    if (k !== 8) await act('next');
  }
  const after = await profile();
  assert.deepEqual(after.language.courses.NL_NL.books.map(b => b.seen), [5, 4, 2]);
  assert.equal(after.language.courses.NL_NL.grade, 6);
  assert.equal(after.language.courses.NL_NL.log.length, 28);
  assert(!JSON.stringify(after).includes('onbewaarde'));
  assert.equal(after.bananas, before.bananas);
  assert.deepEqual(after.math, before.math);
  assert.deepEqual(after.curriculum, before.curriculum);
  await act('back', 'back', 'back');
  await press('[data-song-act=back]');
  await tap('#more');
  await tap('#title');
  await checkFamily(phone, { press, snap, act });
  console.log('All books, replay, locked routes, visitors, concert, save/reload, practice, parent report and Dutch/NZ/US isolation passed.');
});

async function switchLanguage(page, lang) {
  // The title menu reflows after the report closes, especially with large type.
  // Wait for a stable touch target and for the newly rendered, selected flag.
  const flag = `.attract-menu [data-lang="${lang}"]`;
  await page.locator(flag).tap();
  await page.locator(`html[lang="${lang}"] ${flag}.active`).waitFor();
}

async function checkFamily(phone, { press, snap, act }) {
  const { page, tap, size, shot, errors, profile } = phone;
  const saved = (await profile()).language.courses.NL_NL;
  await tap('#btn-parents');
  await press('[data-language-report] summary');
  assert.match(await page.locator('[data-language-report]').innerText(), /met hulp/);
  await shot('parents');
  await tap('#scr-back');
  await switchLanguage(page, 'en');
  await tap('#start-settings');
  for (const id of ['tg-contrast', 'tg-textsize', 'tg-textsize', 'tg-motion']) await press('#' + id);
  await tap('#scr-back');
  await tap('#attract-start');
  await tap('#btn-atlas');
  await size(320, 568);
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  assert.match(await page.locator('#language').innerText(), /English adventures · 0\/3/);
  await shot('english-map');
  await tap('#chorus');
  await page.locator('.mc-list').waitFor();
  assert.match(await page.locator('[data-song-act=tales]').innerText(), /The Eighth Tick/);
  await shot('english-concert');
  await press('[data-song-act=tales]');
  await readEnglish(phone);
  assert.deepEqual((await profile()).language.courses.NL_NL, saved);
  await press('[data-song-act=back]');
  await tap('#more');
  await tap('#title');
  await size(390, 844);
  await press('#btn-parents');
  for (const id of ['NL_NL', 'EN_NZ', 'EN_US_MA']) {
    await press('[data-course=' + id + '] summary');
    assert.match(await page.locator('[data-course=' + id + ']').innerText(), /assisted/);
  }
  assert.match(await page.locator('[data-course=EN_NZ]').innerText(), /New Zealand English · 3\/3/);
  assert.match(await page.locator('[data-course=EN_US_MA]').innerText(), /US English · Massachusetts · 3\/3/);
  await page.locator('[data-course=EN_US_MA]').evaluate(el => el.scrollIntoView({ block: 'start' }));
  await shot('english-parents');
  assert.doesNotMatch(await page.locator('[data-language-report]').innerText(), /met hulp|Nederlands|vaardigheid/);
  await press('#scr-back');
  await switchLanguage(page, 'nl');
  await tap('#attract-start');
  await tap('#btn-atlas');
  await tap('#language');
  await size(320, 568);
  await snap('dutch-restored');
  assert.equal(await page.locator('.lt-wrap h2').innerText(), 'De achtste tik');
  assert.deepEqual((await profile()).language.courses.NL_NL, saved);
  await act('book2', 'replay');
  await snap('dutch-tower');
  assert.equal(await page.locator('.lt-screen').getAttribute('lang'), 'nl');
  assert.doesNotMatch(await page.locator('.lt-screen').innerText(), /English summary|The thirteenth|Page |Group |Hint|Read on/);
  assert.equal(await page.locator('#lt-prompt').getAttribute('lang'), 'nl');
  assert.deepEqual(errors, []);
}

// Use the three secret music entrances before earning the first two
// instruments, then bring the composed song back through the door.
async function concert({ page, profile }, { act, press, snap }) {
  const song = async key => press('[data-song-act="' + key + '"]');
  await act('music');
  assert(await page.locator('[data-song-act=open-6]').isDisabled());
  for (const [id, input] of [[2, [20]], [3, [0, 1, 2, 3]], [4, [4, 2, 3, 0]],
    [0, [0, 2, 1]], [1, [2, -2, 1, 1, 2]], [5, [30]], [6, [0, 2, 2]]]) {
    await song('open-' + id);
    if (id === 2) assert.match(await page.locator('.mc-clue').innerText(), /inktmot/);
    for (const v of input) await song('key-' + v);
    await song('check');
    await page.locator('[data-song-act=next]').waitFor();
    if (id === 6) assert.match(await page.locator('.mc-deck').innerText(), /achtste tik/);
    await song('next');
  }
  assert.deepEqual((await profile()).chorus.tune, [1, 2, -1, 4, 3, 2, 1, 0]);
  await song('tales');
  await act('coda', 'song');
  await snap('song');
}

async function readEnglish(phone) {
  const { page, profile, size } = phone;
  const { act, snap, solve, press } = reader(phone, english);
  await snap('english-shelf');
  assert.match(await page.locator('.lt-wrap header').innerText(), /0\/3/);
  await act('coda');
  await snap('english-shared-door');
  await act('home', 'grade5', 'book0', 'hint');
  await snap('english-forest');
  const first = english.current(english.state((await profile()).language), 0);
  assert.equal(first.grade, 5);
  await act('back', 'grade6', 'book0');
  assert.equal(await page.locator('.lt-hint').innerText(), first.hint);
  for (const i of [0, 1, 2]) {
    if (i) {
      await size(i === 1 ? 740 : 390, i === 1 ? 360 : 844);
      await act('home', 'grade' + (i + 6), 'book' + i);
      await snap('english-book-' + i);
    }
    for (let k = 0; k < 4; k++) {
      await solve(i);
      await act('next');
    }
    await act('secret');
    await snap('english-path-' + i);
    await solve(i);
    await act('next', i === 1 ? 'end2' : 'end1');
    await snap('english-end-' + i);
  }
  await act('coda');
  await snap('english-coda');
  await act('song', 'home', 'grade6', 'studio', 'skill-verb');
  await solve(-1);
  await act('studio', 'skill-harbour');
  for (let k = 0; k < 9; k++) {
    if (!k || k === 7) await snap('english-sources-' + k);
    await solve(-1);
    if (k < 8) await act('next');
  }
  const done = english.state((await profile()).language);
  assert.deepEqual(done.books.map(b => b.level), [5, 7, 8]);
  assert.equal(done.log.length, 25);
  await act('back', 'back', 'back');
  await page.locator('.mc-list').waitFor();
  await press('[data-song-act=back]');
  await phone.tap('#language');
  await snap('english-return');
  assert.match(await page.locator('.lt-wrap header').innerText(), /3\/3/);
  await readAmerica(phone);
  await act('music');
  await page.locator('.mc-list').waitFor();
}

async function readAmerica(phone) {
  const { page, profile, size, tap } = phone;
  const { act, snap, solve, target } = reader(phone, american);
  const old = await profile();
  await size(320, 568);
  await act('region-EN_US_MA');
  await page.locator('.lt-screen[lang="en-US"] h2').waitFor();
  await snap('us-shelf');
  const line = await page.locator('.lt-years button').evaluateAll(nodes => nodes.map(n => n.offsetTop));
  assert.equal(line.length, 5);
  assert.equal(new Set(line).size, 1, 'keep five grades together on a small screen');
  assert.match(await page.locator('.lt-wrap header').innerText(), /0\/3/);
  assert.equal(await page.locator(target('grade7')).getAttribute('aria-pressed'), 'true');
  await act('coda', 'home', 'grade4', 'book0', 'hint');
  await snap('us-forest-help');
  await page.reload();
  await tap('#attract-start');
  await tap('#btn-atlas');
  await tap('#language');
  await act('book0');
  assert.equal(await page.locator('.lt-hint').innerText(), american.tales[0].pages[0].tasks[0].hint);
  for (const i of [0, 1, 2]) {
    if (i) {
      await size(i === 1 ? 740 : 390, i === 1 ? 360 : 844);
      await act('home', 'grade' + (i + 5), 'book' + i);
      await snap('us-book-' + i);
    }
    for (let k = 0; k < 4; k++) {
      await solve(i);
      await page.locator('.lt-task [role=status] small').waitFor();
      assert.match(await page.locator('.lt-task [role=status]').innerText(), /[A-Z]+\.[4-8]\.\d/);
      await act('next');
    }
    await act('secret');
    await solve(i);
    await act('next', i === 1 ? 'end2' : 'end1');
    await snap('us-end-' + i);
  }
  await act('coda');
  await snap('us-coda');
  await act('home', 'grade5', 'studio', 'skill-verb');
  await solve(-1);
  await act('studio', 'back', 'grade8', 'studio', 'skill-harbour');
  for (let n = 0; n < 6; n++) {
    if (n === 0 || n === 3) await snap('us-sources-' + n);
    await solve(-1);
    if (n < 5) await act('next');
  }
  await act('studio', 'back');
  const done = await profile();
  assert.deepEqual(done.language.courses.NL_NL, old.language.courses.NL_NL);
  assert.deepEqual(done.language.courses.EN_NZ, old.language.courses.EN_NZ);
  assert.deepEqual(done.language.courses.EN_US_MA.books.map(b => b.level), [4, 6, 7]);
  assert.equal(done.language.courses.EN_US_MA.log.length, 22);
  assert.deepEqual(done.math, old.math);
  assert.deepEqual(done.curriculum, old.curriculum);
  await act('region-EN_NZ');
  await page.locator('.lt-screen[lang="en-NZ"] h2').waitFor();
  await reader(phone, english).snap('nz-restored');
  assert.deepEqual((await profile()).language.courses, done.language.courses);
}
