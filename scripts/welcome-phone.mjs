// A new explorer gives a name, answers two questions and picks an animal in the dressing room.
import assert from 'node:assert/strict';
import { chooseLanguage, playFromStart, skipOpening } from './phone.mjs';

await playFromStart('welcome', async ({ page, shot, size, profile, errors }) => {
  page.setDefaultTimeout(25000);
  // The shared `tap` walks through these screens by itself, so this journey taps directly.
  const tap = async sel => {
    await page.locator(sel).waitFor();
    await page.locator('#scene-transition').waitFor({ state: 'hidden' });
    // The start button never stands still, so tap where it is.
    await page.locator(sel).evaluate(e => e.scrollIntoView({ block: 'nearest', behavior: 'instant' }));
    const { x, y, width, height } = await page.locator(sel).boundingBox();
    await page.touchscreen.tap(x + width / 2, y + height / 2);
  };
  const all = () => page.evaluate(() => JSON.parse(localStorage.getItem('monkeygrove.save')).profiles);
  const name = page.locator('#explorer-name'), wear = page.locator('#wear'), title = page.locator('#dr-title');
  assert.equal(await name.inputValue(), '');
  assert.equal(await name.getAttribute('placeholder'), 'Ontdekker 1');
  await shot('name');
  // Nothing on this screen may be taken for markup. 16 characters is the limit.
  await name.fill('<b>Kokos</b>');
  await page.keyboard.press('Enter');
  await page.locator('#group-5').waitFor();
  await tap('#atlas-close');
  assert.equal(await name.inputValue(), '<b>Kokos</b>');
  await name.fill('  Kokosnoot  ');
  await tap('#name-next');
  assert.equal((await profile()).name, 'Kokosnoot');
  await shot('group');
  await tap('#group-5');
  await shot('age');
  await tap('#age-8');
  await wear.waitFor();
  await shot('dress', 1000);
  assert.equal(await title.innerText(), 'Hoi Kokosnoot! Welk dier ben jij?');
  assert.equal(await page.locator('#dr-purse').innerText(), '🍌 0');
  assert.equal(await page.locator('.dress nav button').count(), 6);
  // Back to a question and forward again.
  await tap('#atlas-close');
  await tap('#age-9');
  // A closed tab returns to the same step.
  await page.reload();
  await tap('#attract-start');
  await wear.waitFor();
  await tap('#part-fur');
  assert(await page.locator('.dr-cards small').count() > 0);
  await tap('#tab-creature');
  await page.locator('.dr-cards button').nth(3).tap();
  const animal = await title.innerText();
  // Look at everything. What costs bananas waits until they have been earned.
  await tap('#tab-hat');
  const priced = page.locator('.dr-cards button:has(small)').first();
  await priced.scrollIntoViewIfNeeded();
  await priced.tap();
  assert(await wear.isDisabled());
  assert.equal(await title.innerText(), 'Bananen verdien je door te spelen!');
  await shot('too-expensive', 800);
  await tap('#dr-undo');
  assert(await wear.isEnabled());
  await shot('animal', 800);
  await priced.tap();
  assert(await page.locator('#dr-free').isVisible());
  await tap('#dr-free');
  // The story opens by itself. A tab that closes halfway opens on it again.
  const words = page.locator('#cutscene-text'), chapter = page.locator('#cutscene-title');
  await chapter.waitFor({ timeout: 30000 });
  await shot('chapter', 300);
  assert.match(await chapter.innerText(), /\S+ 1\n+De gestolen getallen/i);
  await page.locator('#cutscene-dialog').waitFor();
  assert.equal((await profile()).flags.introDue, true);
  await page.reload();
  await tap('#attract-start');
  await chapter.waitFor({ timeout: 30000 });
  const told = [];
  while (told.length < 7) {
    await page.locator('#cutscene-dialog').waitFor({ timeout: 30000 });
    told.push(await words.innerText());
    await shot('opening' + told.length, 600);
    await page.locator('#cutscene-dialog').tap();
    await page.waitForTimeout(200);
  }
  assert.equal(new Set(told).size, 7, 'seven different pages');
  assert(told.every(line => line && !/story\.|film\./.test(line)));
  await page.locator('#btn-atlas').waitFor();
  assert.equal((await profile()).flags.introDue, undefined);
  assert.equal((await profile()).flags.introSeen, true);
  assert.deepEqual((await profile()).films, ['intro']);
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  await shot('island', 1000);
  const p = await profile();
  assert.equal(p.name, 'Kokosnoot');
  assert.equal(p.curriculum.groep, 5);
  assert.equal(p.curriculum.ageAtStart, 9);
  assert.equal(p.avatar.creature, 'duckling');
  assert.equal(p.avatar.pet, 'monkey', 'a duckling is not followed by itself');
  assert.equal(p.avatar.hat ?? null, null);
  assert(!('needsWelcome' in p.flags) && !('aliasNumber' in p));
  console.log('Plays as', animal, p.avatar.creature);
  // The same room stays on the map, and nobody is asked again.
  await tap('#btn-atlas');
  await tap('#wardrobe');
  await page.locator('#looks-0').waitFor();
  await tap('#atlas-close');
  await page.reload();
  await page.locator('#attract-start').filter({ hasText: 'Kokosnoot' }).waitFor();
  await tap('#attract-start');
  await page.locator('#btn-atlas').waitFor();
  assert.equal(await page.locator('#cutscene-ui:not(.hidden)').count(), 0, 'the opening plays once');
  // A second explorer skips every question, in landscape and another language.
  await page.reload();
  await chooseLanguage(page, 'fr');
  await size(568, 320);
  await tap('#switch-explorer');
  await tap('#tile-new');
  await shot('name-wide');
  await tap('#name-skip');
  await tap('#group-skip');
  await tap('#age-skip');
  await wear.waitFor();
  await shot('dress-wide', 900);
  await wear.tap();
  await skipOpening(page);
  await page.locator('[data-load]').first().waitFor();
  const [first, second] = await all();
  assert.equal(first.name, 'Kokosnoot');
  assert.equal(second.aliasNumber, 1);
  assert(!second.flags.needsWelcome);
  assert.deepEqual(errors, []);
  console.log('Name, group, age, full dressing room, reload, prices, animal, island and a skipped start passed');
});
