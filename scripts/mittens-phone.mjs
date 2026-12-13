import assert from 'node:assert/strict';
import { chooseLanguage, playFromStart } from './phone.mjs';

// A fixed island day gives a new explorer the same six numbers on all builds.
// Only the test browser sees these dates and synthetic voices.
function winter() {
  const Real = Date;
  const offset = new Real('2026-12-13T13:18:00').getTime() - Real.now();
  window.Date = class extends Real {
    constructor(...args) { super(...(args.length ? args : [Real.now() + offset])); }
    static now() { return Real.now() + offset; }
  };
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  const output = Object.assign(new EventTarget(), {
    getVoices: () => ['nl-NL', 'en-GB'].map(lang => ({ lang, localService: true })),
    speak: u => { window.heard = { lang: u.voice.lang, text: u.text }; },
    cancel: () => { window.heard = null; },
  });
  Object.defineProperty(window, 'speechSynthesis', { value: output });
}

async function sizes({ page, size, shot }, name) {
  for (const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]) {
    await size(w,h);
    const problems = await page.evaluate(() => {
      const root = document.documentElement;
      const issues = [];
      for (const large of [true,false]) {
        root.style.setProperty('--text-scale', large ? '1.3' : '1');
        root.classList.toggle('high-contrast', large);
        root.classList.toggle('reduce-motion', large);
        const box = document.querySelector('.village-screen');
        for (const el of box.querySelectorAll('button,.v-note,.v-cue')) {
          const r = el.getBoundingClientRect();
          if (r.x < 0 || r.y < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 ||
            el.scrollWidth > el.clientWidth + 1 || (el.matches('button') && (r.width < 48 || r.height < 48 ||
              !el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2))))) {
            issues.push([innerWidth, large, el.dataset.do || el.className, r.toJSON()]);
          }
        }
      }
      return issues;
    });
    if (problems.length || w === 568) await shot(name + '-' + w);
    assert.deepEqual(problems, []);
  }
  await size(360,640);
}

await playFromStart('mittens', async phone => {
  const { page, tap, profile, errors, shot } = phone;
  page.setDefaultTimeout(25000);
  const act = id => tap(`[data-do="${id}"]`);
  const cue = page.locator('.v-cue > div');
  const note = page.locator('.v-note');
  const checkLanguage = async lang => {
    await page.locator(`html[lang="${lang}"][translate="no"]`).waitFor({ state: 'attached' });
    assert.equal(await page.locator('meta[name=google][content=notranslate]').count(), 1);
    assert.equal(await page.title(), 'Monkey Grove 🍌');
  };
  const read = async (re, lang = 'nl-NL') => {
    await page.evaluate(() => { window.heard = null; });
    await act('read');
    const said = await page.evaluate(() => window.heard);
    assert.equal(said.lang, lang);
    assert.equal(said.text, await page.locator('.village-screen [role=status]').textContent());
    assert.match(said.text, re);
    assert.doesNotMatch(said.text, /[+=✓★]|undefined/);
    console.log(lang, said.text);
  };
  const open = async () => {
    await tap('#btn-atlas');
    await tap('#btn-villages');
    await act('daily');
    await page.locator('[data-toy=mittens][data-mode=today]').waitFor();
  };
  await checkLanguage('nl');
  await tap('#group-6');
  await tap('#age-10');
  await open();
  await shot('intro');
  await read(/wanten van de waslijn.*Op elke want staat een getal/);
  await act('startjob');
  await shot('numbers');
  await read(/Tik op twee getallen die samen 17 zijn/);
  const buttons = page.locator('.v-actions button');
  assert.deepEqual(await buttons.allInnerTexts(), ['6','3','14','5','12','11']);
  assert.equal(await buttons.locator('.v-mitten').count(), 6);
  await act('pick0');
  await act('pick5');
  await read(/6 plus 11 is 17/);
  await act('pick2');
  await shot('first');
  assert.equal(await note.innerText(), '14 + ? = 17');
  await read(/Je hebt 14.*17/);
  await act('pick4');
  await shot('miss');
  await read(/14 plus 12 is 26.*kleiner dan 12/);
  assert.equal(await buttons.nth(2).getAttribute('aria-pressed'), 'true');
  await act('help');
  await read(/Tel van 14 door tot 17/);
  assert.equal(await page.locator('.v-mark').innerText(), '3');
  await shot('help');
  await sizes(phone, 'nl');
  await act('pick1');
  assert.match(await note.innerText(), /14 \+ 3 = 17/);
  await act('pick3');
  await act('pick4');
  await page.locator('[data-mode=gift]').waitFor();
  const saved = await profile();
  assert.equal(saved.starTree.stars, 1);
  assert.equal(saved.trail.mittens.done, 1);
  assert.equal(saved.trail.mittens.solo, 0);
  await page.reload();
  await chooseLanguage(page, 'en-GB');
  await checkLanguage('en-GB');
  await page.reload();
  await tap('#attract-start');
  await checkLanguage('en-GB');
  await open();
  await act('level');
  await act('startjob');
  await shot('english');
  assert.match(await cue.innerText(), /Tap two numbers that add up to/);
  assert.equal(await buttons.count(), 8);
  await act('pick0');
  await act('help');
  await read(/How many more.*Count up from/, 'en-GB');
  await sizes(phone, 'en');
  await act('pick0');
  assert.equal(await page.locator('.v-actions [aria-pressed=true]').count(), 0);
  assert.deepEqual((await profile()).starTree, saved.starTree);
  assert.deepEqual(errors, []);
  console.log('Winter story, number pairs, retained pick, spoken hints, touch layouts, language switch and saved star passed');
}, winter);
