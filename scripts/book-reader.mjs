import assert from 'node:assert/strict';

// Real touchscreen and keyboard, actual saves, no hooks or seeded profiles.
// The practice engine is only used as an answer key by this player.
export function reader({ page, profile, tap, shot, errors }, course) {
  page.setDefaultTimeout(18000);
  const target = key => '[data-lt="' + key + '"]';
  async function press(selector) {
    await page.locator(selector).evaluate(el => el.scrollIntoView({ block: 'nearest', behavior: 'instant' }));
    await tap(selector);
  }
  async function act(...keys) {
    for (const key of keys) await press(target(key));
  }
  async function snap(name) {
    await page.locator('.lt-wrap h2').waitFor();
    await shot(name);
    assert.equal(await page.locator('.lt-screen').getAttribute('lang'), course.region.lang === 'nl' ? 'nl' : course.region.locale);
    const text = await page.locator('.lt-screen').innerText();
    if (['es', 'pt', 'fr'].includes(course.region.lang)) {
      assert.doesNotMatch(text, /All books|English practice|Read on|Secret path|Ending|Check|Your turn|Deutsch üben|[а-яё]/i);
    }
    if (course.region.lang === 'ru') assert.doesNotMatch(text, /[a-z]/i, name);
    else if (course.region.lang === 'de') assert.doesNotMatch(text, /Taal oefenen|English practice|Read on|All books|\bHint\b|Groep |Lees verder|Geheim pad|Einde |Alle boeken|Vertel verder|De achtste|Zet de|Controleer|Secret path|Ending|Check|Your turn/);
    else assert.doesNotMatch(text, course.region.lang === 'nl' ? /English practice|Read on|New Zealand|Put the pieces|All books/ :
      /Taal oefenen|Groep |Lees verder|Geheim pad|Einde |Alle boeken|Vertel verder|De achtste|Zet de|Controleer/);
    assert.equal(await page.locator('#screens .screen').count(), 1);
    assert(await page.locator('.lt-screen').evaluate(el => el.scrollWidth <= el.clientWidth + 1), name);
    assert.deepEqual(errors, []);
  }
  async function solve(i) {
    const before = await profile();
    const q = course.current(course.state(before.language), i);
    assert.equal(await page.locator('#lt-prompt').innerText(), q.prompt);
    if (q.options) await act('opt' + q.options.indexOf(q.answer));
    else if (q.parts) {
      await act('tile0', 'undo');
      let rest = q.answer;
      while (rest) {
        const part = q.parts.find(v => rest.startsWith(v));
        assert(part);
        await act('tile' + q.parts.indexOf(part));
        rest = rest.slice(part.length).trim();
      }
      await press('.lt-task button[type=submit]');
    } else {
      await page.locator('.lt-task input').fill(q.answer);
      await page.keyboard.press('Enter');
    }
    await page.locator('.lt-task [role=status]').waitFor();
    const after = await profile();
    assert.equal(course.state(after.language).log.at(-1).id, q.id);
    assert.equal(after.bananas, before.bananas + 1);
    const complete = i < 0 && (!q.sources || q.step + 1 === (q.total ?? course.harbour.length));
    assert.equal(after.groveLand?.water ?? 0, (before.groveLand?.water ?? 0) + Number(complete));
    assert.match(await page.locator('.lt-prize').innerText(), /🍌 .1/);
    assert.equal(await page.locator(target('plant')).count(), Number(complete));
  }

  return { press, snap, act, solve, target };
}
