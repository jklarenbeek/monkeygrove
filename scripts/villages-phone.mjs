import assert from 'node:assert/strict';
import { failSave, playFromFerry } from './phone.mjs';
import { route } from '../src/villages/airmail.js';
import { games, suggest, solved, move } from '../src/villages/boards.js';
import { quiz } from '../src/villages/quiz.js';

await playFromFerry('villages', async ({ page, profile, size, tap, shot, load, savedSharing, production, portable, errors }) => {
  const act = (id) => tap(`[data-do="${id}"]`);
  const scene = (id) => page.locator(`.village-screen[data-mode="${id}"]`).waitFor();
  await load('010101');
  await savedSharing(6);
  await tap('#trip-villages');
  await scene('map');
  await shot('map', 900);
  if (!production && process.argv.includes('--layout')) {
    const { inspectVillages } = await import('./village-layout.mjs');
    await inspectVillages(page, size, shot);
    assert.deepEqual(errors, []);
  } else {
    await flight();
    await garden();
    await journey({ page, profile, size, tap, shot, act, scene, production, portable, errors });
  }

  async function flight() {
    const before = await profile();
    await act('flight');
    await scene('flight');
    await shot('flight');
    const { legs } = route(1, 0);
    await act('pick' + legs[0].options.findIndex((v) => v !== legs[0].answer));
    assert.equal((await profile()).bananas, before.bananas);
    assert.equal(await page.locator('.v-prize').count(), 0);
    await shot('flight-help');
    for (const leg of legs) {
      const pick = leg.options.indexOf(leg.answer);
      await page.locator(`.v-ring[data-do="pick${pick}"][aria-disabled=false]`).waitFor();
      await act('pick' + pick);
    }
    await scene('delivered');
    assert.equal((await profile()).post.flights, 1);
    assert.deepEqual((await profile()).post.plays, Array(9).fill(0));
    assert.equal((await profile()).bananas, before.bananas + 2);
    assert.equal((await profile()).groveLand.water, before.groveLand.water + 1);
    assert.equal((await profile()).groveLand.seedTypes, 7);
    assert.match(await page.locator('.v-prize').innerText(), /🍌 \+2/);
    await act('again');
    assert.equal(await page.locator('.v-prize').count(), 0);
    assert.equal((await profile()).bananas, before.bananas + 2);
    await act('explore');
    await shot('flight-map');
  }

  async function garden() {
    await act('mill');
    await shot('mill');
    await act('garden');
    await act('roof');
    await act('water');
    await act('water');
    await act('water');
    await shot('gardening');
    await act('water');
    await act('back');
    await act('home');
    await page.locator('#btn-atlas').waitFor();
    await shot('south', 1150);
    // Re-enter via the resident beside the explorer, without the shortcut.
    await tap('#btn-action');
    await scene('town');
    await page.locator('nav strong', { hasText: 'Rietdam' }).waitFor();
    await act('home');
    await page.locator('#btn-atlas').waitFor();
    await tap('#btn-villages');
    await scene('map');
    await size(640, 360);
    await shot('wide-map', 720);
  }
});

async function journey({ page, profile, size, tap, shot, act, scene, production, portable, errors }) {
  const before = await profile();
  for (const [i, id] of ['mill', 'bloom', 'cape'].entries()) {
    await size(360, 640);
    await act(id);
    await shot(id + '-welcome');
    await act('game');
    await scene('play');
    const board = games[id](1, 0);
    await shot(id + '-game');
    await act('help');
    await size(568, 320);
    await shot(id + '-side');
    await size(320, 568);
    while (!solved(board)) {
      const index = suggest(board);
      assert(move(board, index));
      if (!i && solved(board)) await failSave(page);
      await act('pick' + index);
    }
    if (!i) await retry({ page, profile, shot }, 'game', before);
    await scene('won');
    assert.match(await page.locator('[data-do=plant]').innerText(), /🍌 \+2.*💧 \+1/);
    await shot(id + '-won');
    for (const kind of ['letter', 'riddle']) {
      await act('next');
      await scene('quiz');
      const prior = await profile();
      const q = quiz(kind, id, 1, 0);
      await shot(id + '-' + kind);
      if (kind === 'letter') {
        await act('sentence');
        const line = await page.locator('.v-cue mark').textContent();
        await act('sentence');
        assert.notEqual(await page.locator('.v-cue mark').textContent(), line);
        await shot(id + '-line');
        if (id === 'bloom') assert(line.includes('14 bloemen'));
      }
      await act('pick' + q.stages[0].options.findIndex((v) => v !== q.stages[0].answer));
      assert.equal((await profile()).post.plays[i * 3 + (kind === 'letter' ? 1 : 2)], 0);
      await shot(id + '-' + kind + '-tip');
      if (kind === 'letter' && id === 'bloom') {
        const first = await page.locator('.v-guide').textContent();
        assert.match(first, /Meer geplukt dan/);
        await act('another');
        assert.notEqual(await page.locator('.v-guide').textContent(), first);
        await shot('mimi-switch');
        await act('help');
        assert.equal(await page.locator('.v-guide').count(), 0);
        await act('help');
      }
      for (const stage of q.stages) {
        if (stage.plan) {
          await act('help');
          await page.locator('.v-bars').waitFor();
          if (id === 'bloom') {
            assert.equal(await page.locator('.v-bunch i').count(), 20);
            assert.equal(await page.locator('.v-gap').textContent(), '?');
          }
          await shot(id + '-model');
        }
        if (kind === 'letter' && stage.expression && id === 'bloom') {
          await act('pick' + stage.options.indexOf(stage.answer + 1));
          assert.match(await page.locator('.v-guide').textContent(), /te hoog/i);
          await shot('mimi-count');
        }
        if (!i && stage === q.stages.at(-1)) await failSave(page);
        await act('pick' + stage.options.indexOf(stage.answer));
      }
      if (!i) await retry({ page, profile, shot }, kind, prior);
      await scene('won');
      assert.match(await page.locator('.v-prize').innerText(), /🍌 \+2/);
      if (kind === 'letter') {
        const memory = (await profile()).post.mimi;
        assert.equal(memory.used, id === 'bloom' ? 7 : 3);
        assert(memory.weights.some((w) => w > 10));
        await shot(id + '-answer');
      }
    }
    await shot(id + '-stamp');
    if (!i) {
      await act('plant');
      await page.locator('#seed-6[aria-pressed=true]').waitFor();
      await tap('#flower-0');
      assert.equal((await profile()).groveLand.plots.home.flowers[0], 6);
      await shot('mill-planted');
      await tap('#garden-view');
      await tap('#btn-villages');
    } else await act('next');
    await scene(i < 2 ? 'map' : 'ending');
  }
  await coveAndReload({ page, profile, size, tap, shot, act, scene, before });
  assert.deepEqual(errors, []);
  console.log('Three villages, tutor, nine stamps, garden, alternate endings and reload passed', { production, portable });
}

async function retry({ page, profile, shot }, kind, prior) {
  const button = page.locator('[data-do=retrywin]');
  for (let n = 0; n < 2; n++) {
    await button.waitFor();
    assert(await button.evaluate(el => el === document.activeElement));
    assert.equal(await page.locator('.v-prize,[data-do=next],[data-do=again]').count(), 0);
    const unsaved = await profile();
    for (const key of ['post', 'bananas', 'trail', 'groveLand']) assert.deepEqual(unsaved[key], prior[key]);
    if (!n) {
      await shot('mill-retry-' + kind);
      await failSave(page);
    }
    await page.keyboard.press('Enter');
  }
  await page.locator('[data-do=plant]').waitFor();
  const saved = await profile();
  assert.equal(saved.bananas, prior.bananas + 2);
  assert.equal(saved.groveLand.water, prior.groveLand.water + 1);
  assert.equal(saved.groveLand.seedTypes, prior.groveLand.seedTypes * 2 + 1);
  assert.equal(saved.trail['mill' + kind].done, 1);
}

async function coveAndReload({ page, profile, size, tap, shot, act, scene, before }) {
  await size(390, 844);
  await shot('secret');
  for (const gift of ['song', 'picnic', 'kite']) {
    await act(gift);
    await scene('party');
    for (const i of gift === 'song' ? [0, 1, 2, 1] : gift === 'picnic' ? [0, 2, 1] : [2, 0]) await act('pick' + i);
    if (gift === 'song') {
      const leave = await page.locator('[data-do=ending]').elementHandle();
      await page.locator('[data-do=pick1].v-highlight').waitFor();
      assert(await leave.evaluate((button) => button.isConnected), 'echo replaced the control under a finger');
    }
    await shot(gift);
    if (gift !== 'kite') await act('ending');
  }
  const after = await profile();
  assert.equal(after.bananas, before.bananas + 18);
  assert.equal(after.groveLand.water, before.groveLand.water + 9);
  assert.equal(after.groveLand.seedTypes, 255);
  assert.equal(after.groveLand.starSeeds, 4);
  assert.equal(after.groveLand.plots.home.flowers[0], 6);
  assert.deepEqual(after.post.plays, Array(9).fill(1));
  assert.equal(after.post.gift, 'kite');
  assert.equal(after.post.yards[0].water, 4);
  for (const key of ['math', 'grove', 'island', 'story']) assert.deepEqual(after[key], before[key]);
  await page.reload();
  await tap('#attract-start');
  await tap('#btn-villages');
  await scene('map');
  await shot('restored', 850);
  assert.equal((await profile()).bananas, after.bananas);
  assert.deepEqual((await profile()).groveLand, after.groveLand);
  await act('bloom');
  await act('letter');
  await page.locator('.v-cue').getByText(/meer dan Pip/).waitFor();
  await shot('twin');
  const twin = quiz('letter', 'bloom', 1, 1);
  await act('pick' + twin.stages[0].options.indexOf(twin.stages[0].answer));
  await act('help');
  assert.equal(await page.locator('.v-bunch i').count(), 34);
  assert.equal(await page.locator('.v-extra').count(), 6);
  await shot('twin-model');
  await act('back');
  await act('home');
  await shot('bloom-hub', 1300);
  assert.deepEqual((await profile()).post, after.post);
  await tap('#btn-home');
  await tap('#btn-parents');
  await page.locator('.family-summary').getByText(/Laatste brief/).waitFor();
  await shot('mimi-parents');
  await tap('.family-details summary');
  const clear = page.locator('[data-clear-guide]');
  await clear.scrollIntoViewIfNeeded();
  await tap('[data-clear-guide]');
  const { mimi, ...kept } = after.post;
  assert(mimi);
  assert.deepEqual((await profile()).post, kept);
}
