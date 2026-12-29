import assert from 'node:assert/strict';
import { chooseLanguage, playFromStart } from './phone.mjs';

// No developer hooks. Repeat the same taps on the installed public game.
await playFromStart('weave', async ({ page, tap, profile, errors, size, shot }) => {
  page.setDefaultTimeout(22000);
  const steps = async (...keys) => {
    for (const id of keys) {
      const button = page.locator('#' + id);
      await button.waitFor();
      await button.evaluate(el => el.scrollIntoView({ block: 'nearest', behavior: 'instant' }));
      await tap('#' + id);
    }
  };
  const links = async () => (await profile()).coasts[0].links;
  const balance = async () => (await profile()).bananas;
  const at = async i => page.locator('#hx-cell-' + i).getAttribute('aria-label');
  await tap('#group-6');
  await steps('age-10', 'btn-atlas', 'town');
  const start = await balance();
  await steps('bt-tab-2','bt-pick-spa','bt-lot-17','bt-lot-17','bt-tint-3','bt-cycle');
  assert.equal(await page.locator('#bt-link').count(), 0);
  await steps('bt-save');
  await shot('saved');
  assert.equal(await balance(), start - 4);
  await steps('bt-link');
  await shot('place');
  assert.equal((await profile()).coasts, undefined);
  await steps('hx-cell-10');
  assert.deepEqual(await links(), [[10,17]]);
  await steps('hx-edit','bt-tint-2','bt-move','bt-lot-18','bt-save','bt-link');
  assert.deepEqual(await links(), [[10,18]]);
  assert.deepEqual((await profile()).town.districts[0][18], { id: 'spa', paint: 2, style: 1 });
  await steps('hx-designs');
  await shot('book');
  await fits(page);
  await steps('hx-pick-district','hx-cell-4');
  await shot('district');
  await steps('hx-designs','hx-pick-garden','hx-cell-15','hx-edit','plant-1','answer-12');
  assert.equal(await balance(), start - 7);
  await steps('flower-garden','seed-8','flower-0','atlas-close');
  assert.equal((await profile()).groveLand.plots.home.flowers[0], 8, 'growing carrots discovers a reusable seed');
  assert.equal(await balance(), start - 7, 'decorative planting is free');
  await steps('coast-garden');
  await shot('ripe');
  assert.match(await at(15), /Mijn tuin/);
  const saved = await profile();
  await size(844,390);
  await shot('wide');
  await fits(page);
  await steps('hx-visit');
  await page.locator('#btn-action[aria-label="Mijn tuin"]').waitFor();
  await shot('walk', 1100);
  await steps('btn-atlas');
  const inlet = page.locator('[data-trip="coast"]');
  await inlet.waitFor();
  await shot('atlas');
  const pin = await page.locator('.at-chart .at-pin circle').boundingBox();
  const box = await inlet.boundingBox();
  assert(pin.x > box.x && pin.x < box.x + box.width && pin.y > box.y && pin.y < box.y + box.height);
  await tap('[data-trip="coast"]');
  await steps('hx-back','atlas-close');
  await page.locator('#btn-action[aria-label="Mijn tuin"]').waitFor();
  await steps('btn-action','hx-edit');
  await page.locator('#trade-0').waitFor();
  assert.match(await page.locator('#trade-0').innerText(), /6 × 🍌2 = 🍌12/);
  assert.match(await page.locator('#trade-1').innerText(), /3 × 🍌2 = 🍌6\s+🎁 3 🥕/);
  await page.reload();
  await steps('attract-start','btn-atlas','my-plot','trade-0','answer-9','coast-garden');
  assert.equal(await balance(), start + 5);
  assert.deepEqual(await links(), [[10,18],[4,'district'],[15,'garden']]);
  assert.match(await page.locator('.hx-chosen').innerText(), /Kies zaad/);
  await size(320,568);
  await steps('hx-move');
  await shot('small');
  await fits(page);
  await steps('hx-cell-3','hx-back');
  await shot('coast');
  await fits(page);
  assert.match(await at(10), /Bubbelbad/);
  assert.match(await at(3), /Mijn tuin/);
  await steps('hx-trade');
  await shot('trade');
  await steps('hx-back','hx-cell-3','hx-move','hx-unlink');
  assert.deepEqual(await links(), [[10,18],[4,'district']]);
  await steps('hx-designs', 'hx-pick-garden','hx-cell-15','hx-back','hx-undo');
  const home = await profile();
  assert.deepEqual(home.coasts, saved.coasts);
  assert.equal(home.groveLand.plots.home.harvests, 1);
  assert.equal(home.groveLand.plots.home.crop, 0);
  assert.equal(home.groveLand.plots.home.flowers[0], 8, 'the home harvest preserves the linked decorative garden');
  assert.equal(home.bananas, start + 5);
  await size(568,320);
  await page.reload();
  await chooseLanguage(page, 'en-GB');
  await steps('attract-start','btn-atlas','coast','hx-designs');
  await shot('english');
  await fits(page);
  await steps('hx-pick-garden');
  await fits(page);
  assert.match(await at(15), /My garden/);
  assert.deepEqual(await links(), saved.coasts[0].links);
  assert.deepEqual(errors, []);
  console.log('One paid build, move, district, garden, walk, single harvest, trade map, undo and bilingual reload passed.');
});

async function fits(page) {
  const problems = await page.locator('.hx-screen').evaluate(el => {
    const bad = [];
    if (el.scrollWidth > el.clientWidth + 1) bad.push('horizontal overflow');
    for (const button of el.querySelectorAll('button')) {
      const r = button.getBoundingClientRect();
      if (r.x < 0 || r.right > innerWidth + 1 || r.width < 47.99 || r.height < 47.99 ||
        button.scrollWidth > button.clientWidth + 2 || button.scrollHeight > button.clientHeight + 2) bad.push(button.id);
    }
    return bad;
  });
  assert.deepEqual(problems, []);
}
