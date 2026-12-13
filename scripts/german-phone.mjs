import assert from 'node:assert/strict';
import { playLibrary } from './reader-journey.mjs';

await playLibrary({
  id: 'german', lang: 'de', reference: /D(3\/4|6|7) [234]\.\d/, trySpelling: tryGermanSpelling,
  draft: 'Mein verschwundener Brief', assisted: /mit Hilfe/, report: /Duits · Beieren/,
});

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
