import { gardenPrize } from '../atlas/grove.js';
import { finishRound } from '../math/trail.js';
import { tasks, voyageAfter } from './content.js';

// Keep the solved attempt outside the profile until one write can commit
// its learning record, next voyage, wallet and flower together.
export function saveRound(profile, attempt, persist) {
  if (attempt.finished || !['sharing', 'lanterns'].includes(attempt.id)) return null;
  const draft = { trail: { ...profile.trail }, bananas: profile.bananas, groveLand: profile.groveLand };
  finishRound(draft, { ...attempt });
  if (attempt.id === 'sharing') {
    const flags = draft.flags = { ...profile.flags, voyage: voyageAfter(attempt.round, draft.trail.sharing) };
    if (tasks[attempt.round].scene === 'ferry') {
      flags.harbour = true;
      if (['ready', 'ferry'].includes(flags.firstQuest)) delete flags.firstQuest;
    }
  }
  const prize = gardenPrize(draft, 2);
  const before = { ...profile };
  Object.assign(profile, draft);
  if (!persist()) {
    for (const key of Object.keys(draft)) {
      if (Object.hasOwn(before, key)) profile[key] = before[key];
      else delete profile[key];
    }
    return null;
  }
  attempt.finished = true;
  return prize;
}

export function plantReward(game, profile, reward, home) {
  if (reward?.seed == null || game.profile !== profile) return;
  game.gardenAfterHub = { profile, seed: reward.seed + 1 };
  home();
}
