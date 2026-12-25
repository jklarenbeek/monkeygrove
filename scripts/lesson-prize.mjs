import assert from 'node:assert/strict';

// Check the actual selection and the round trip, including closing without planting.
export async function visitPrize(page, profile, tap, seed, cell) {
  const paid = await profile();
  const text = () => page.locator('.at-receipt[role=status]').innerText();
  const receipt = await text();
  assert.match(receipt, /🍌.*\+2.*🌱.*💧.*\+1/u);
  const button = page.locator('#lesson-plant:focus');
  const selected = page.locator('#seed-' + seed + '[aria-pressed=true]');
  await button.waitFor();
  await page.keyboard.press('Enter');
  await selected.waitFor();
  await tap('#atlas-close');
  await button.waitFor();
  assert.deepEqual((await profile()).groveLand, paid.groveLand);
  if (cell !== undefined) {
    await button.tap();
    await selected.waitFor();
    await tap('#flower-' + cell);
    await tap('#atlas-close');
    await button.waitFor();
    paid.groveLand.plots.home.flowers[cell] = seed;
  }
  assert.equal(await text(), receipt);
  const after = await profile();
  for (const key of ['bananas', 'flags', 'groveLand', 'freight', 'coasts', 'town', 'business']) {
    assert.deepEqual(after[key], paid[key], key);
  }
  console.log('Selected seed', seed, 'and returned to the saved lesson.');
}
