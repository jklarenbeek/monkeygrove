import { rewardStory } from './reward-story.mjs';
import assert from 'node:assert/strict';
import { playFromStart, failSave } from './phone.mjs';

// Independent routes, played through real touch controls. The phone harness
// verifies the package label and disables the network before touching Play.
await playFromStart('splash', async ({ page, tap, profile, shot, errors, size }) => {
  page.setDefaultTimeout(22000);
  const steps = async path => {
    for (const k of path) await tap('#sp-d' + 'URDL'.indexOf(k));
  };
  const map = async () => {
    await tap('#btn-atlas');
    await page.locator('#wardrobe').waitFor();
  };
  const open = async () => {
    await tap('#splash');
    await page.locator('#sp-reset').waitFor();
  };
  const change = async group => {
    await tap('#more');
    await tap('#school');
    await tap('#group-' + group);
    await tap('#age-12');
  };
  await verifyInvitation(page, tap, map, change);
  const wallet = (await profile()).bananas;
  await shot('map');
  await open();
  const before = await tryFirst({ page, shot, tap, steps, profile, wallet });
  const garden = (await profile()).groveLand;
  assert.equal(garden.water, before.groveLand.water + 1);
  await tap('#sp-retry');
  await steps('UR');
  assert.equal((await profile()).bananas, wallet + 8);
  await page.locator('#sp-next').waitFor();
  assert.deepEqual((await profile()).groveLand, garden);
  assert.equal(await page.locator('#sp-garden').count(), 0);
  await tap('#sp-next');
  await steps('L');
  await tap('#sp-reset');
  await steps('UUL');
  await rewardStory(page, '#sp-film', profile, true);
  await page.locator('#flower-0').waitFor();
  await shot('gap');
  await page.reload();
  await tap('#attract-start');
  await map();
  await open();
  assert.match(await page.locator('.sp-clue strong').textContent(), /3\/8/);
  await size(844, 390);
  await shot('wide');
  await fits(page);
  await steps('RULU');
  await tap('#sp-next');
  await size(320, 568);
  await shot('small');
  await fits(page);
  await steps('URULU');
  await shot('photo-four', 1300);
  assert(await page.locator('#sp-next').evaluate(b => {
    const r = b.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= innerHeight;
  }), 'Next must fit on a 320 × 568 phone');
  await tap('#sp-next');
  await steps('URUUL');
  await shot('photo-five', 1300);
  assert(await page.locator('#sp-next').evaluate(b => {
    const r = b.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= innerHeight;
  }), 'Next must fit on a 320 × 568 phone');
  await tap('#sp-next');
  await shot('minutes');
  await fits(page);
  await steps('ULLUUR');
  await tap('#sp-next');
  await size(390, 844);
  await steps('UURULDD');
  await tap('#sp-next');
  await shot('final');
  await steps('URUUDRDU');
  await shot('graduation', 2000);
  await classParty(page, tap, shot);
  await tap('#sp-book');
  await shot('album');
  await fits(page);
  assert.equal(await page.locator('.sp-card').count(), 8);
  const completed = await profile();
  assert.deepEqual(completed.splash.best, [2, 3, 4, 5, 5, 6, 7, 8]);
  assert.equal(completed.splash.solo, 254);
  assert.equal(completed.bananas, wallet + 64);
  assert.equal(completed.groveLand.water, garden.water + 7);
  assert(completed.groveLand.starSeeds > 0);
  await tap('#sp-level-2');
  await tap('#sp-book');
  await tap('#sp-continue');
  await encore({ page, profile, tap, shot, completed });
  await page.reload();
  await tap('#attract-start');
  await map();
  await change(6);
  assert.equal(await page.locator('#splash').count(), 0);
  await change(8);
  await open();
  assert.equal((await profile()).splash.best.length, 8);
  await tap('#sp-exit');
  await tap('#atlas-close');
  assert.equal(await page.locator('.sp-screen').count(), 0);
  assert.deepEqual(errors, []);
  console.log('Grade gate, eight rounds, support, par, replay, reload, daily encore, album and return passed');
});

async function fits(page) {
  const bad = await page.evaluate(() => {
    const root = document.querySelector('.sp-screen');
    const issues = [];
    if (root.scrollWidth > root.clientWidth + 1) issues.push('horizontal overflow');
    for (const b of root.querySelectorAll('button')) {
      const r = b.getBoundingClientRect();
      if (r.x < 0 || r.right > innerWidth + 1 || r.width < 47.99 || r.height < 47.99
        || b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 2) issues.push(b.id);
    }
    return issues;
  });
  assert.deepEqual(bad, []);
}

async function verifyInvitation(page, tap, map, change) {
  await tap('#group-7');
  await tap('#age-12');
  await map();
  assert.equal(await page.locator('#splash').count(), 0);
  await change(8);
}

async function classParty(page, tap, shot) {
  await tap('#sp-next');
  await shot('party');
  assert.equal(await page.locator('.sp-pal').count(), 8);
  await fits(page);
  await tap('#sp-chaos');
  await shot('flip', 1850);
  assert.equal(await page.locator('.sp-wet').count(), 1);
  await tap('#sp-chaos');
  assert.equal(await page.locator('.sp-wet').count(), 0);
}

async function tryFirst({ page, shot, tap, steps, profile, wallet }) {
  await shot('start');
  await fits(page);
  assert.equal(await page.locator('#screens .screen').count(), 1);
  await steps('U');
  await shot('pair');
  assert.match(await page.locator('.sp-status').textContent(), /2 \+ 4/);
  await tap('#sp-undo');
  assert(await page.locator('#sp-undo').isDisabled());
  await steps('U');
  await tap('#sp-help');
  await tap('#sp-help');
  assert(await page.locator('#sp-d1').evaluate(b => b.classList.contains('sp-lit')));
  const before = await profile();
  await failSave(page);
  await steps('R');
  await page.locator('.sp-save').waitFor();
  assert.equal((await profile()).bananas, wallet);
  assert.deepEqual((await profile()).splash, before.splash);
  assert.deepEqual((await profile()).groveLand, before.groveLand);
  await steps('R');
  await page.locator('#sp-next').waitFor();
  await shot('duck', 1400);
  await fits(page);
  assert.equal((await profile()).splash.solo, 0);
  assert.match(await page.locator('#sp-garden').innerText(), /🍌.*🌱.*💧/);
  return before;
}

async function encore({ page, profile, tap, shot, completed }) {
  for (let replay = 0; replay < 2; replay++) {
    await tap('#sp-help');
    await tap('#sp-help');
    if (!replay) await shot('encore');
    for (let i = 0; i < 8 && await page.locator('.sp-lit').count(); i++) await tap('.sp-lit');
    await page.locator('#sp-next').waitFor();
    assert.equal((await profile()).groveLand.starSeeds, completed.groveLand.starSeeds + 1);
    assert((await profile()).splash.dailyBest);
    assert.equal((await profile()).bananas, completed.bananas);
    if (!replay) {
      await tap('#sp-book');
      await tap('#sp-book');
      assert.match(await page.locator('#sp-garden').innerText(), /Sterbloem/);
      await tap('#sp-retry');
    } else assert.equal(await page.locator('#sp-garden').count(), 0);
  }
  await tap('#sp-book');
  await tap('#sp-level-0');
  await tap('#sp-exit');
}
