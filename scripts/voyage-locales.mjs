import assert from 'node:assert/strict';
import { playFromStart, chooseLanguage } from './phone.mjs';
import { languages, baseLanguage } from '../src/locales.js';

await playFromStart('voyage-locales', async ({ page, tap, size, shot, errors, profile }) => {
  page.setDefaultTimeout(25000);
  await tap('#group-8');
  await tap('#age-12');
  await page.locator('#btn-atlas').waitFor();
  const close = () => tap('#atlas-close');
  async function check(lang, word) {
    const body = page.locator('.vz');
    await body.waitFor();
    const text = await body.innerText();
    assert(text.includes(word), lang + ' · ' + word);
    assert(await body.evaluate(el => el.clientWidth + 1 >= el.scrollWidth), lang);
    assert(!/undefined|NaN|\{\w+\}/.test(text));
    assert.deepEqual(errors, []);
  }
  for (const lang of Object.keys(languages)) {
    const { default: w } = await import('../src/voyage/text/' + baseLanguage(lang) + '.js');
    await page.reload();
    await chooseLanguage(page, lang);
    await tap('#attract-start');
    await tap('#btn-atlas');
    await tap('#vz-open');
    await page.locator('#vz-chart').waitFor();
    await check(lang, w.sea);
    await check(lang, lang === 'en-US' ? 'Math studio' : w.math);
    await tap('#vz-chart');
    await check(lang, w.t1);
    await tap('#vz-book0');
    await check(lang, w.a0);
    await size(390, 775);
    await shot('mystery-' + lang, 150);
    await close();
    await close();
    await tap('#vz-math');
    await tap('#coordinates');
    await check(lang, '?');
    await close();
    await tap('#quotient');
    await check(lang, w.quotient);
    await close();
    await close();
    await tap('#vz-write');
    await tap('#vz-case1');
    await check(lang, w.compare);
    await close();
    await close();
    await tap('#vz-mixed');
    await tap('#vz-begin');
    await check(lang, w.read);
    await close();
    await tap('#vz-pilot');
    await check(lang, w.pilot0);
    await close();
    await close();
    await tap('#language');
    await page.locator('.lt-wrap').waitFor();
    assert.equal((await profile()).lang, lang);
    if (lang.startsWith('en-')) await shot('books-' + lang);
    console.log('Verified', lang);
  }
  assert.deepEqual(errors, []);
});
