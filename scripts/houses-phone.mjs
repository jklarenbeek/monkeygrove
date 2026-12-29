// Plays every game on Music Beach by touch on the installed build, and reads only what is on the screen.
import assert from 'node:assert/strict';
import { failSave, playFromStart, refusePayouts } from './phone.mjs';
import { rounds as houseRounds } from '../src/houses/games.js';
import { rounds as clubRounds } from '../src/houses/club/puzzles.js';

const ids = ['crab', 'mango', 'goat', 'hammock', 'pier', 'boats', 'coconut'];

function houseSolver(page, tap) {
  const won = () => page.locator('#house-next,#house-retry').isVisible();
  const touch = async target => {
    const box = await target.boundingBox();
    assert.ok(box && box.width >= 43 && box.height >= 43, 'large enough to tap');
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  };
  const tiles = page.locator('.hs-game button.hs-tile');
  const numbers = async where => (await page.locator(where).allInnerTexts()).map(x => Number(x.match(/\d+/)?.[0]));
  const combination = (values, goal, again) => {
    const look = (from, left) => {
      if (!left) return [];
      for (let i = from; i < values.length; i++) {
        const rest = values[i] <= left && look(again ? i : i + 1, left - values[i]);
        if (rest) return [i, ...rest];
      }
      return null;
    };
    return look(0, goal);
  };
  const any = async () => {
    for (let i = 0; !await won(); i++) if (await tiles.nth(i).isEnabled()) await touch(tiles.nth(i));
  };
  const hints = async () => {
    while (!await won()) {
      await tap('#house-hint');
      await touch(page.locator('.hs-game button.look').first());
    }
  };
  const solve = {
    beat: hints,
    rhythm: any,
    song: any,
    async party() {
      while (!await page.locator('#club-drop').isEnabled()) {
        await tap('#house-hint');
        await touch(page.locator('.hs-game button.look').first());
      }
      await tap('#club-drop');
    },
    async chord() {
      while (!await won()) {
        await tap('#house-hint');
        const home = page.locator('#club-home');
        if (await home.count() && await home.isEnabled() && await page.locator('.hs-game button.look[aria-pressed=true]').count()) await tap('#club-home');
        else await touch(page.locator('.hs-game button.look').first());
      }
    },
    goat: any,
    pier: hints,
    hammock: hints,
    async mango() {
      const [goal] = await numbers('.hs-pan b');
      const chosen = combination(await numbers('.hs-fruit button'), goal);
      assert(chosen, 'the fruit can balance the scales');
      for (const i of chosen) await touch(tiles.nth(i));
    },
    async boats() {
      while (!await won()) {
        await tap('#house-hint');
        const colour = await page.locator('.hs-game span.look').getAttribute('class').then(c => c.match(/c(\d)/)[1]);
        const cell = tiles.nth(await tiles.evaluateAll(all => all.findIndex(b => b.matches('.look'))));
        while (!(await cell.getAttribute('class')).includes('c' + colour)) await touch(cell);
      }
    },
    async coconut() {
      const [goal] = await numbers('.hs-ask');
      for (const i of combination(await numbers('.hs-game .scoop'), goal, true)) await touch(tiles.nth(i));
    },
  };
  return { solve, touch };
}

await playFromStart('houses', async ({ page, tap, shot, profile, errors, size }) => {
  page.setDefaultTimeout(25000);
  const { solve, touch } = houseSolver(page, tap);
  await tap('#group-4');
  await tap('#age-9');
  await page.locator('#btn-atlas').waitFor();
  for (const [i, id] of ids.entries()) {
    // The welcome gift reaches the save a moment after the island appears.
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('monkeygrove.save')).profiles[0].bananas === Number(document.querySelector('#banana-count').textContent));
    const before = await profile();
    await tap('#btn-atlas');
    await tap('#strand');
    await tap('#house-' + id);
    // The button opens the house, and the same button starts its game.
    await page.waitForFunction(() => !document.querySelector('#btn-action').classList.contains('hidden'));
    await page.locator('#scene-transition').waitFor({ state: 'hidden' });
    if (id === 'mango') await shot('beach', 900);
    await tap('#btn-action');
    await page.waitForFunction(() => document.querySelector('#game-canvas').dataset.weather === 'indoors');
    await page.locator('#scene-transition').waitFor({ state: 'hidden' });
    await page.waitForTimeout(600);
    await shot('room-' + id);
    await tap('#btn-action');
    const list = id === 'crab' ? ['beat', 'party', 'chord', 'rhythm', 'song'] : [id];
    const rounds = id === 'crab' ? clubRounds : houseRounds[id];
    for (const game of list) {
      if (id === 'crab' && game === 'beat') await shot('menu-crab');
      await tap(id === 'crab' ? '#club-' + game : '#house-play');
      for (let round = 0; !await page.locator('#house-again').isVisible(); round++) {
        assert(round < 4, id + ' ends');
        if (!round) await shot('game-' + game);
        const prior = await profile(), wallet = prior.bananas;
        const retry = game === 'coconut' && round + 1 === rounds;
        if (retry) await refusePayouts(page, wallet);
        await solve[game]();
        if (retry) await retryHouse({ page, profile, tap, shot, prior });
        await page.locator('#house-next').waitFor();
        const paid = wallet + 1 + (round + 1 === rounds ? 3 : 0);
        assert.equal((await profile()).bananas, paid, 'each right round is paid before pressing Next');
        assert.match(await page.locator('.hs-tell').innerText(), /🍌 \+/);
        if (!round) await shot('won-' + game, 250);
        await tap('#house-next');
      }
      const finished = await profile();
      assert.equal(finished.groveLand.water, before.groveLand.water + list.indexOf(game) + 1);
      assert.match(await page.locator('#house-seed').innerText(), /🌱\s.*💧\s\+1/s);
      assert.match(await page.locator('.hs-cheer').innerText(), new RegExp('🍌 \\+' + (rounds + 3)));
      if (game === 'beat') {
        const earned = await profile();
        await tap('#club-keep');
        assert.deepEqual((await profile()).groveLand, earned.groveLand);
        assert.equal((await profile()).bananas, earned.bananas);
      }
      if (game !== list.at(-1)) await tap('#house-done');
    }
    const after = await profile();
    assert.deepEqual(after.beach.plays.map((n, k) => n - (before.beach?.plays[k] || 0)), ids.map((_, k) => (k === i ? list.length : 0)), 'one play for every game of ' + id);
    assert.equal(after.bananas, before.bananas + (rounds + 3) * list.length);
    if (id === 'coconut') {
      assert.equal(after.groveLand.seedTypes, 255);
      await tap('#house-garden');
      await page.locator('#seed-9[aria-pressed=true]').waitFor();
      await tap('#flower-0');
      assert.equal((await profile()).groveLand.plots.home.flowers[0], 9);
      assert.equal((await profile()).groveLand.starSeeds, after.groveLand.starSeeds);
      assert.equal(await page.locator('.at-flower-grid button').count(), 25);
      await size(320, 568);
      const design = [7, 6, 2, 6, 7, 5, 1, 3, 1, 5, 2, 4, 8, 4, 2, 5, 1, 3, 1, 5, 7, 6, 2, 6, 7];
      const wallet = (await profile()).bananas;
      for (let seed = 1; seed <= 8; seed++) {
        await tap('#seed-' + seed);
        for (const [i, plant] of design.entries()) if (plant === seed) await tap('#flower-' + i);
      }
      await shot('garden-small');
      await size(390, 844);
      await page.locator('.flower-garden').evaluate(el => { el.scrollTop = 0; });
      await shot('my-flower-garden');
      assert.deepEqual((await profile()).groveLand.plots.home.flowers, design);
      assert.equal((await profile()).bananas, wallet, 'rearranging collected varieties is free');
      await tap('#garden-view');
      await page.locator('#btn-atlas').waitFor();
      await shot('garden-island');
      continue;
    }
    await tap('#house-done');
    if (id === 'crab') {
      assert.deepEqual(after.beach.club.games, [1, 1, 1, 1, 1]);
      assert.equal(after.beach.club.rhythms.toString(2).replaceAll('0', '').length, 4, 'four rhythms were named');
      await studio({ page, tap, shot, profile, after, touch });
    }
    await tap('#btn-home');
    await page.locator('#btn-atlas').waitFor();
    console.log('Played', id);
  }
  await page.reload();
  await tap('#attract-start');
  await page.locator('#btn-atlas').waitFor();
  const { beach, groveLand } = await profile();
  assert.deepEqual(beach.plays, [5, 1, 1, 1, 1, 1, 1]);
  assert.deepEqual(beach.club.beat, [0, 0, 255, 0]);
  assert.equal(groveLand.plots.home.flowers[0], 7);
  assert.equal(groveLand.plots.home.flowers[12], 8);
  assert.equal(groveLand.plots.home.flowers[24], 7);
  assert.deepEqual(errors, []);
});

async function studio({ page, tap, shot, profile, after, touch }) {
  // The studio: another song, a bass on every step, and keep it.
  await tap('#club-studio');
  await tap('#song-next');
  await tap('#tool-empty');
  await touch(page.locator('.cl-tabs button').nth(2));
  for (const pad of await page.locator('.cl-pad').all()) await touch(pad);
  await tap('#tool-mixer');
  await touch(page.locator('.cl-notch').nth(10));
  await shot('mixer');
  await tap('#tool-mixer');
  for (let retry = 0; retry < 2; retry++) {
    await failSave(page);
    await tap('#club-keep');
    await page.locator('.hs-panel [role=alert]').waitFor();
    // A regular play-time checkpoint may land during the mixer steps.
    const current = await profile();
    assert(current.stats.msPlayed >= after.stats.msPlayed);
    assert.deepEqual(current, { ...after, stats: { ...after.stats, msPlayed: current.stats.msPlayed } });
  }
  await shot('studio-retry');
  await tap('#club-keep');
  const saved = await profile();
  assert.equal(saved.bananas, after.bananas + 1);
  assert.equal(saved.groveLand.water, after.groveLand.water + 1);
  assert.match(await page.locator('.hs-tell.won').innerText(), /🍌 \+1.*🌱.*💧\s\+1/);
  assert.deepEqual(saved.beach.club.beat, [0, 0, 255, 0]);
  await shot('studio');
  await tap('#club-plant');
  await page.locator('#seed-7[aria-pressed=true]').waitFor();
  await tap('#flower-0');
  await shot('studio-plant');
  await page.reload();
  await tap('#attract-start');
  assert.equal((await profile()).groveLand.plots.home.flowers[0], 7);
  await tap('#btn-atlas');
  await tap('#strand');
  await tap('#house-crab');
  await page.waitForFunction(() => !document.querySelector('#btn-action').classList.contains('hidden'));
  await tap('#btn-action');
  await page.waitForFunction(() => document.querySelector('#game-canvas').dataset.weather === 'indoors');
  await page.locator('#scene-transition').waitFor({ state: 'hidden' });
  await page.waitForTimeout(600);
  await tap('#btn-action');
  await tap('#club-studio');
  assert.equal(await page.locator('#club-keep,#club-plant').count(), 0);
  // Save a preset, then recreate the first bass line. Neither pays.
  await tap('#tool-dice');
  await tap('#club-keep');
  await tap('#tool-empty');
  await touch(page.locator('.cl-tabs button').nth(2));
  for (const pad of await page.locator('.cl-pad').all()) await touch(pad);
  await tap('#club-keep');
  assert.deepEqual((await profile()).beach.club.beat, [0, 0, 255, 0]);
  assert.equal((await profile()).bananas, saved.bananas);
  assert.equal((await profile()).groveLand.water, saved.groveLand.water);
  assert.equal(await page.locator('#club-plant').count(), 0);
  // Step on the dance floor and stamp.
  await tap('#tool-walk');
  await page.waitForTimeout(1500);
  const { width, height } = page.viewportSize();
  await page.touchscreen.tap(width / 2, height / 2);
  await page.locator('#btn-action', { hasText: '👣' }).waitFor();
  await shot('stamp');
  await tap('#btn-action');
}

async function retryHouse({ page, profile, tap, shot, prior }) {
  for (let n = 1; n <= 2; n++) {
    await page.locator('#house-retry:focus').waitFor();
    assert.equal(await page.evaluate(() => window.refused.length), n);
    const current = await profile();
    for (const key of ['beach', 'egg', 'groveLand', 'bananas']) assert.deepEqual(current[key], prior[key]);
    if (n === 1) await tap('#house-retry');
  }
  await shot('coconut-retry');
  await page.keyboard.press('Enter');
}
