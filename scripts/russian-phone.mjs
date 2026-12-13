import assert from 'node:assert/strict';
import { playLibrary } from './reader-journey.mjs';

await playLibrary({
  id: 'russian', lang: 'ru', reference: /ФРП · [467] класс · /, trySpelling: tryRussianSpelling,
  draft: 'Моё пропавшее письмо', assisted: /с помощью/, report: /Russisch · Rusland/,
});

async function tryRussianSpelling(page, snap) {
  const input = page.locator('.lt-task input');
  await page.locator('.lt-task summary').tap();
  assert.equal(await page.locator('[data-lt=letter]').count(), 33);
  await input.fill('яще');
  await input.evaluate(el => el.setSelectionRange(2, 3));
  for (const name of ['и', 'к', 'ё']) await page.getByRole('button', { name, exact: true }).tap();
  assert.equal(await input.inputValue(), 'ящикё');
  await page.locator('[data-lt=erase]').tap();
  assert.equal(await input.inputValue(), 'ящик');
  await snap('keyboard');
  await input.fill('ящикe'); // Latin e
  await page.keyboard.press('Enter');
  assert.match(await page.locator('.lt-hint').innerText(), /русскую клавиатуру/);
}
