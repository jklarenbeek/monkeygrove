import assert from 'node:assert/strict';
import { current } from '../src/language/journey.js';
import { playFromStart } from './phone.mjs';

// Real touchscreen and keyboard, actual saves, no hooks or seeded profiles.
// The practice engine is only used as an answer key by this player.
function reader({ page, profile, tap, shot, errors }) {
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
    await shot(name);
    assert.equal(await page.locator('#screens .screen').count(), 1);
    assert(await page.locator('.lt-screen').evaluate(el => el.scrollWidth <= el.clientWidth + 1), name);
    assert.deepEqual(errors, []);
  }
  async function solve(i) {
    const q = current((await profile()).language, i);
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
    assert.equal((await profile()).language.log.at(-1).id, q.id);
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
  const first = current((await profile()).language, 0);
  await act('opt' + ((first.options.indexOf(first.answer) + 1) % 3));
  assert.equal((await profile()).language.log.length, 0);
  await snap('retry');
  await page.reload();
  await tap('#attract-start');
  await tap('#btn-atlas');
  await tap('#language');
  await act('book0');
  assert.deepEqual(current((await profile()).language, 0), first);
  assert.equal(await page.locator('.lt-hint').innerText(), first.hint);
  await solve(0);
  assert.equal((await profile()).language.skills.read.solo, 0);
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
  assert.deepEqual(after.language.books.map(b => b.seen), [5, 4, 2]);
  assert.equal(after.language.grade, 6);
  assert.equal(after.language.log.length, 28);
  assert(!JSON.stringify(after).includes('onbewaarde'));
  assert.equal(after.bananas, before.bananas);
  assert.deepEqual(after.math, before.math);
  assert.deepEqual(after.curriculum, before.curriculum);
  await act('back', 'back', 'back');
  await press('[data-song-act=back]');
  await tap('#more');
  await tap('#title');
  await checkFamily(phone, { press, snap, act });
  console.log('All books, replay, locked routes, visitors, concert, save/reload, practice, parent report and Dutch/English isolation passed.');
});

async function switchLanguage(page, lang) {
  // The title menu reflows after the report closes, especially with large type.
  // Wait for a stable touch target and for the newly rendered, selected flag.
  const flag = `.attract-menu [data-lang="${lang}"]`;
  await page.locator(flag).tap();
  await page.locator(`html[lang="${lang}"] ${flag}.active`).waitFor();
}

async function checkFamily({ page, tap, size, shot, errors, profile }, { press, snap, act }) {
  const saved = (await profile()).language;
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
  assert.equal(await page.locator('#language').count(), 0);
  await shot('english-map');
  await tap('#chorus');
  await page.locator('.mc-list').waitFor();
  assert.equal(await page.locator('[data-song-act=tales]').count(), 0);
  await shot('english-concert');
  await press('[data-song-act=back]');
  await tap('#more');
  await tap('#title');
  await size(390, 844);
  await press('#btn-parents');
  await press('[data-language-report] summary');
  assert.match(await page.locator('[data-language-report]').innerText(), /assisted/);
  assert.doesNotMatch(await page.locator('[data-language-report]').innerText(), /met hulp|Nederlands|vaardigheid/);
  await tap('#scr-back');
  await switchLanguage(page, 'nl');
  await tap('#attract-start');
  await tap('#btn-atlas');
  await tap('#language');
  await size(320, 568);
  await snap('dutch-restored');
  assert.equal(await page.locator('.lt-wrap h2').innerText(), 'De achtste tik');
  assert.deepEqual((await profile()).language, saved);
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
