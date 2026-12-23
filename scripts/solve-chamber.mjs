import assert from 'node:assert/strict';

export async function tapStone(page, which) {
  // Read only the choice attached to the visible touch-board button. Use its
  // screen position, so picking it, walking and delivering all go through play.
  const pos = await page.locator('#touch-board button:visible').evaluateAll((buttons, kind) => {
    const b = buttons.find(n => kind === 'altar' ? n.innerText === '✨' : n.cell?.choice &&
      (kind === 'stone' ? n.cell.choice.tag === 'correct' : n.cell.choice.tag !== 'correct'));
    if (!b) return null;
    const r = b.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }, which);
  if (!pos) return false;
  await page.touchscreen.tap(...pos);
  return true;
}

export async function clear(page, shot, target = '#result-chest') {
  const end = Date.now() + 140000;
  let last = '';
  for (let tries = 0; Date.now() < end; tries++) {
    if (await page.locator(target).isVisible()) return;
    if (await page.locator('#bubble-next').isVisible()) {
      await page.locator('#bubble-next').evaluate(e => e.click());
      continue;
    }
    const eq = await page.locator('#banner-equation').textContent();
    if (eq !== last) console.log('Chamber', eq);
    last = eq;
    if (!await tapStone(page, 'stone')) await tapStone(page, 'altar');
    if (tries === 0) await shot('problem');
    await page.waitForTimeout(1450);
  }
  await shot('stuck');
  assert.fail('The chamber did not reach ' + target);
}
