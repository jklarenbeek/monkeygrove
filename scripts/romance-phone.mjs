import assert from 'node:assert/strict';
import { playLibrary } from './reader-journey.mjs';

const routes = [
  ['spanish', 'es', /LCL · [23]/, 'arañazo', /tilde/, 'Mi carta', /con ayuda/, /Spaans · Spanje/],
  ['portuguese', 'pt', /AE · [456]/, 'mão', /acentos/, 'A minha carta', /com ajuda/, /Portugees · Portugal/],
  ['french', 'fr', /Cycle 3 ·/, 'étiquette', /accents/, 'Ma lettre', /avec aide/, /Frans · Frankrijk/],
];

for (const [id, lang, reference, word, cue, draft, assisted, report] of routes) {
  await playLibrary({ id, lang, reference, draft, assisted, report,
    async trySpelling(page, snap) {
      const field = page.locator('.lt-task input');
      const plain = word.normalize('NFD').replace(/\p{M}/gu, '');
      const pos = [...word].findIndex((c, i) => c !== plain[i]);
      await page.locator('.lt-task summary').tap();
      await field.fill(plain);
      await field.evaluate((el, n) => el.setSelectionRange(n, n + 1), pos);
      await page.getByRole('button', { name: word[pos], exact: true }).tap();
      assert.equal(await field.inputValue(), word);
      await snap('keyboard');
      await field.fill(plain);
      await page.keyboard.press('Enter');
      await page.locator('.lt-hint').waitFor();
      assert.match(await page.locator('.lt-hint').innerText(), cue);
    },
  });
}
