// A parent opens Help under "For parents", turns the last steps on, reads them after
// the child walked on, and turns them off again. Nothing leaves the phone.
import assert from 'node:assert/strict';
import { playFromFerry } from './phone.mjs';

await playFromFerry('help', async ({ page, tap, shot, errors }) => {
  // What the page itself loads. The installed game also keeps a copy of every file for playing without a connection.
  const loaded = () => page.evaluate(() => performance.getEntriesByType('resource').filter(entry => /steps-recorder/.test(entry.name)).length);
  // The browser keeps the first 250 entries and drops the rest, unless it is asked for more.
  await page.evaluate(() => performance.setResourceTimingBufferSize(4000));
  const entry = () => page.evaluate(() => localStorage.getItem('monkeygrove.steps'));
  const card = page.locator('[data-help]'), steps = page.locator('#help-steps'), lines = card.locator('ol li');
  const toParents = async () => {
    await page.locator('#btn-atlas').waitFor();
    await tap('#btn-home');
    await tap('#btn-parents');
    await card.waitFor();
    await card.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  };

  await tap('#trip-home');
  await toParents();
  // Off until a parent turns it on: nothing kept, and the page never loaded the recorder.
  assert.deepEqual([await entry(), await loaded(), await lines.count()], [null, 0, 0]);
  assert.equal(await card.locator('details.help-subject').count(), 6);
  assert.equal(await card.locator('button').count(), 1, 'no button to ask without a help desk');
  await card.locator('summary').first().click();
  assert.equal(await card.locator('details[open] p').innerText(), 'In deze browser, op dit apparaat. Er is geen account en er wordt niets verstuurd. '
    + 'Een ander apparaat of een andere browser begint opnieuw, en wie de gegevens van de browser wist, wist ook de voortgang.');
  await shot('help');
  assert.equal(await steps.innerText(), 'Bewaar de laatste stappen');
  await steps.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await steps.click();
  await page.waitForFunction(() => document.querySelector('#help-steps').textContent === 'Stop, en verwijder ze');
  assert.equal(await loaded(), 1);
  assert.ok(await card.getByText('Nog geen stappen.').isVisible());
  assert.notEqual(await entry(), null);

  // The child plays on. Afterwards the parent reads where it went, newest first.
  await tap('#scr-back');
  await tap('#attract-start');
  await toParents();
  assert.equal(await lines.first().innerText(), 'Het eiland: geopend');
  await steps.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await shot('steps');
  const kept = JSON.parse(await entry());
  assert.deepEqual([kept.counts, kept.days, kept.latest.every(([name]) => name === 'place.island')], [false, [], true]);

  // Off removes them, and the entry in the browser with them.
  await steps.click();
  await page.waitForFunction(() => document.querySelector('#help-steps').textContent === 'Bewaar de laatste stappen');
  assert.deepEqual([await entry(), await lines.count()], [null, 0]);
  assert.deepEqual(errors, [], 'nothing was asked outside the game');
  console.log('help: a parent read the answers, kept the last steps, read them and removed them');
});
