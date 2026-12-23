// @vitest-environment happy-dom
import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { gardenTarget, gardenStory } from '../src/atlas/seedprize.js';
import { gardenPrize } from '../src/atlas/grove.js';
import { star } from '../src/atlas/garden.js';

test('a prize selects its own garden slot, even after the eight varieties are full', () => {
  const profile = { bananas: 0 };
  for (let i = 2; i <= star + 1; i++) {
    const prize = gardenPrize(profile, 2);
    const target = gardenTarget(profile, prize);
    assert.equal(target.profile, profile);
    assert.equal(target.seed, Math.min(i, star));
  }
  assert.equal(profile.groveLand.starSeeds, 2);
  assert.equal(profile.groveLand.water, star);
  assert.equal(gardenTarget(profile, { seed: 0 }).seed, 1);
  for (const seed of [null, undefined, '2', -1, 0.5, star]) {
    assert.equal(gardenTarget(profile, { seed }).seed, undefined);
  }
  assert.equal(gardenTarget(profile).seed, undefined);
});

test('the movie remembers the paid seed and never gives it to a sibling', () => {
  document.body.innerHTML = '<div id="screens"></div>';
  const profile = { bananas: 5 };
  const game = { profile, startHub: vi.fn(), playCutscene: vi.fn() };
  const receipt = gardenPrize(profile, 2);
  gardenStory(game, 'echo', receipt);
  const [story, finish] = game.playCutscene.mock.calls[0];
  assert.equal(story, 'echo');
  assert.equal(game.gardenAfterHub, undefined);
  finish();
  assert.deepEqual(game.gardenAfterHub, { profile, seed: 2 });
  assert.equal(profile.bananas, 7);
  assert.equal(profile.groveLand.water, 1);
  game.gardenAfterHub = null;
  gardenStory(game, 'echo', receipt);
  game.profile = { bananas: 3 };
  game.playCutscene.mock.calls[1][1]();
  assert.equal(game.gardenAfterHub, null);
  assert.deepEqual(game.profile, { bananas: 3 });
});
