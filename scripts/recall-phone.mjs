import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';

// Refuse the one save that brings a finished walk or check. The play time is saved
// every ten seconds as well, and must not use up the failure.
const refuseResult = page => page.evaluate(() => {
  const write = Storage.prototype.setItem;
  const kept = raw => JSON.stringify(JSON.parse(raw).profiles[0].memory);
  Storage.prototype.setItem = function (key, value) {
    if (key === 'monkeygrove.save' && kept(value) !== kept(localStorage.getItem(key))) {
      Storage.prototype.setItem = write;
      throw new DOMException('Storage full', 'QuotaExceededError');
    }
    return write.call(this, key, value);
  };
});

function controls({ page, tap, shot }) {
  page.setDefaultTimeout(20000);
  const press = async sel => {
    await page.locator('#scene-transition').waitFor({ state: 'hidden' });
    await page.locator(sel).tap();
  };
  const submit = async n => {
    for (const digit of String(n)) await press('[data-np="' + digit + '"]');
    await press('[data-np="ok"]');
  };
  const returnTo = async selector => {
    for (let i=0; i<40 && !await page.locator(selector).isVisible(); i++) {
      for (const id of ['cutscene-skip','story-next','hatch-egg']) {
        if (await page.locator('#' + id).isVisible()) await tap('#' + id);
      }
      await page.waitForTimeout(300);
    }
    await page.locator(selector).waitFor();
  };
  const go = async icon => {
    const action = page.locator('#btn-action').filter({ hasText: icon });
    await action.waitFor();
    await shot('walk-' + icon.codePointAt(0));
    await tap('#btn-action');
    await page.locator('#mem-walk-exit').waitFor({ timeout:45000 });
  };
  return { press, submit, returnTo, go };
}

await playFromStart('recall', async phone => {
  const { page, tap, profile, errors, shot, size } = phone;
  const { press, submit, returnTo, go } = controls(phone);
  try {
    await tap('#group-6');
    await tap('#age-10');
    await tap('#btn-atlas');
    assert.equal(await page.locator('#memory-grove').count(),0);
    await page.reload();
    await tap('#btn-parents');
    await press('.family-details > summary');
    await page.locator('select[data-memory]').selectOption('on');
    assert((await profile()).memory.enabled);
    await tap('#scr-back');
    await tap('#attract-start');
    await tap('#btn-atlas');
    await tap('#memory-grove');
    await shot('book');
    await press('[data-walk="2"]');
    const before = await profile();
    const icons = ['🌳','🪧','🥚','🐒'];
    for (const [i, icon] of icons.entries()) {
      await go(icon);
      if (i === 0) {
        await shot('stop');
        await submit(9);
        assert.equal((await profile()).bananas,before.bananas);
        assert.equal((await page.locator('#mem-np-val').textContent()).trim(),'');
      }
      if (i === 3) await refuseResult(page);
      await submit(2 * (i + 1));
    }
    await page.locator('#res-retry').waitFor();
    await shot('retry');
    const failed = await profile();
    assert.equal(failed.memory.walks['skip-2'],undefined);
    assert.deepEqual(failed.groveLand,before.groveLand);
    await refuseResult(page);
    await press('#res-retry');
    await page.locator('#res-retry').focus();
    await page.keyboard.press('Enter');
    await page.locator('#mem-garden').waitFor();
    await shot('done');
    const paid = await profile();
    const delta = paid.bananas - before.bananas;
    assert(delta >= 8 && delta <= 16);
    assert.equal(paid.egg.points - before.egg.points,4);
    assert.equal(paid.memory.walks['skip-2'].bestStreak,4);
    assert.equal(paid.groveLand.water,1);
    assert.equal(paid.groveLand.seedTypes,3);
    const card = await page.locator('.mem-done').innerText();
    for (const word of ['🍌 +' + delta,'🥚 +4','MW2-4','🌱','Zonnebloem','💧 +1']) assert(card.replaceAll('\u00a0',' ').includes(word),card);
    await press('#mem-more');
    await press('#mem-probe');
    await submit(0);
    await press('#mem-probe-exit');
    await returnTo('#btn-atlas');
    await tap('#btn-atlas');
    assert.equal((await profile()).memory.probes.length,0);
    assert.deepEqual((await profile()).groveLand,paid.groveLand);
    await tap('#memory-grove');
    await press('#mem-probe');
    for (let i=0; i<8; i++) {
      const [a,b] = (await page.locator('.placement-eq').textContent()).match(/\d+/g).map(Number);
      if (i===7) await refuseResult(page);
      await submit(i===0 ? 0 : a*b);
    }
    await page.locator('#res-retry').waitFor();
    assert.deepEqual((await profile()).memory,paid.memory);
    await press('#res-retry');
    await page.locator('#mem-probe-home').waitFor();
    await size(568,320);
    await shot('check');
    const checked = await profile();
    assert.equal(checked.memory.probes.length,1);
    assert.equal(checked.memory.probes[0].phase,'pre');
    assert.equal(checked.memory.probes[0].ok,7);
    assert.equal(checked.bananas,paid.bananas);
    assert.equal(checked.groveLand.water,2);
    assert.equal(checked.groveLand.seedTypes,7);
    assert.match(await page.locator('#mem-prize').textContent(),/🌱.*💧/);
    await press('#mem-garden');
    await size(320,568);
    await returnTo('#seed-3[aria-pressed=true]');
    await tap('#flower-0');
    await shot('planted');
    await page.reload();
    await page.locator('#attract-start').waitFor();
    const saved = await profile();
    assert.equal(saved.groveLand.plots.home.flowers[0],3);
    assert.equal(saved.groveLand.water,2);
    assert.equal(saved.bananas,paid.bananas);
    assert.deepEqual(saved.memory,checked.memory);
    assert.deepEqual(errors,[]);
    console.log('Walk, correction, four landmarks, save retries, partial and full recall, two seeds and reload passed.');
  } catch (error) {
    await shot('failure');
    console.log(errors);
    throw error;
  }
});
