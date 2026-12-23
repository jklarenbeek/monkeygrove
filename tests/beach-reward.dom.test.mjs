// @vitest-environment happy-dom
import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { saveBeachRound } from '../src/houses/reward.js';
import { play } from '../src/houses/play.js';
import { closeScreen } from '../src/screens/core.js';
import { readClub } from '../src/houses/ledger.js';
import { BALANCE } from '../src/config.js';

afterEach(() => { if (document.getElementById('screens')) closeScreen(); });

for (const [index, game, rhythm] of [[0, 0, 0], [0, 3, 16], [6, undefined, 0]]) {
  test(`house ${index}, game ${game} saves the last solution with its Starflower and egg exactly once`, () => {
    const profile = {
      bananas: 13, egg: { points: 2, goal: 30 },
      beach: { plays: [1, 0, 0, 0, 0, 0, 2], club: { games: [1, 0, 0, 0, 0], rhythms: 1, beat: [1, 2, 4, 8] } },
      groveLand: { seedTypes: 255, water: 3, starSeeds: 2 },
    };
    const prior = structuredClone(profile), original = { ...profile };
    const attempt = { done: true, rhythm };
    const commit = vi.fn(() => false);
    for (let n = 0; n < 2; n++) {
      assert.equal(saveBeachRound(profile, index, game, attempt, commit), null);
      assert.deepEqual(profile, prior);
      for (const key of Object.keys(original)) assert.equal(profile[key], original[key]);
    }
    commit.mockReturnValue(true);
    assert.deepEqual(saveBeachRound(profile, index, game, attempt, commit), {
      plays: prior.beach.plays[index] + 1, prize: { bananas: 4, seed: 8, water: 1 },
    });
    assert.equal(saveBeachRound(profile, index, game, attempt, commit), null);
    assert.equal(commit.mock.calls.length, 3);
    assert.equal(profile.bananas, 17);
    assert.equal(profile.groveLand.water, 4);
    assert.equal(profile.groveLand.starSeeds, 3);
    assert.deepEqual(profile.egg, { points: 3, goal: 30 });
    const expected = prior.beach;
    expected.plays[index]++;
    if (game != null) expected.club.games[game]++;
    expected.club.rhythms |= rhythm;
    assert.deepEqual(profile.beach, expected);
  });
}

test('round credit and a named rhythm stay together even without a prior beach record', () => {
  const profile = { bananas: 0 };
  const attempt = { rhythm: 64, done: false };
  assert.equal(saveBeachRound(profile, 0, 3, attempt, () => false), null);
  assert.deepEqual(profile, { bananas: 0 });
  assert.deepEqual(saveBeachRound(profile, 0, 3, attempt, () => true).prize, { bananas: 1, water: 0, seed: null });
  assert.equal(readClub(profile).rhythms, 64);
  assert.equal(profile.beach.plays[0], 0);
  assert(!profile.egg);
  assert(!profile.groveLand);
  const win = saveBeachRound(profile, 0, 3, { done: true, rhythm: 8 }, () => true);
  assert.equal(win.prize.seed, 1);
  assert.equal(profile.bananas, 5);
  assert.equal(readClub(profile).rhythms, 72);
  assert.deepEqual(profile.egg, { points: 1, goal: BALANCE.eggGoal });
});

function session() {
  document.body.innerHTML = '<div id="screens"></div>';
  const won = [], onDone = vi.fn(), onWin = vi.fn(() => null);
  play({ id: 'test', name: ['Spel', 'Game'], icon: '🎵' }, {
    rounds: 2, onWin, onDone, onBack: closeScreen, deal: () => ({}),
    make: (_, { win, draw }) => {
      won.push(() => { win('Bravo!', 4); draw(); });
      return { ask: () => '?', body: () => [], hint: () => {} };
    },
  });
  return { won, onWin, onDone };
}

test('a late beat, duplicate answer and repaint cannot skip a retry or advance the next puzzle', async () => {
  const { won, onWin, onDone } = session();
  const el = id => document.getElementById('house-' + id);
  won[0]();
  won[0]();
  await Promise.resolve();
  assert.equal(onWin.mock.calls.length, 1);
  assert.equal(document.activeElement, el('retry'));
  assert(document.querySelector('[role=alert]'));
  assert(!el('next'));
  el('retry').click();
  onWin.mockReturnValue('🍌 +1');
  el('retry').click();
  assert.equal(onWin.mock.calls.length, 3);
  assert.equal(onWin.mock.calls[0][0], onWin.mock.calls[2][0]);
  assert.equal(onWin.mock.calls[2][0].done, false);
  assert(!el('retry'));
  el('next').click();
  won[0]();
  assert(!el('next'));
  won[1]();
  assert.equal(onWin.mock.calls[3][0].done, true);
  el('next').click();
  el('next').click();
  assert.equal(onDone.mock.calls.length, 1);
});

test('leaving before a delayed downbeat cancels the payment', () => {
  const { won, onWin } = session();
  document.getElementById('house-back').click();
  won[0]();
  assert.equal(onWin.mock.calls.length, 0);
});
