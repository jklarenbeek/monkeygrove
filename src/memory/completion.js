import { loadSave, persistNow } from '../state.js';
import { gardenPrize } from '../atlas/grove.js';
import { prizeText } from '../atlas/seedprize.js';
import { showChestRetry } from '../screens/result.js';
import * as hud from '../hud.js';
import { audio } from '../audio.js';
import { recordProbe, recordWalk } from './engine.js';
import { WALK_MIN_STOPS } from './data.js';

// Each activity owns one attempt. Earlier stop rewards and skill history
// stay earned even if writing the completion and its seed fails.
export function memoryTicket(game) {
  const { profile, flowToken } = game;
  let saved;
  return result => {
    const save = loadSave();
    if (game.flowToken !== flowToken || game.profile !== profile ||
        save.activeProfile !== profile.id || !save.profiles.includes(profile)) return;
    if (saved) return saved;
    const { memory, groveLand } = profile;
    const hadLand = Object.hasOwn(profile, 'groveLand');
    const { items, id, total, correct, streak, now } = result;
    let record;
    if (items) {
      // Only a whole, opt-in check counts. No score or speed threshold.
      if (!total || items.length !== total) return;
      profile.memory = { ...memory, probes: [...memory.probes] };
      record = recordProbe(profile.memory, { items, now });
    } else {
      if (!total || correct !== total) return;
      const walks = { ...memory.walks };
      if (walks[id]) walks[id] = { ...walks[id] };
      profile.memory = { ...memory, walks };
      record = recordWalk(profile.memory, id, { streak, now });
    }
    // Older one- and two-stop codes remain short practice with per-stop pay.
    const prize = items || total >= WALK_MIN_STOPS ? gardenPrize(profile, 0) : null;
    if (!persistNow()) {
      profile.memory = memory;
      if (hadLand) profile.groveLand = groveLand;
      else delete profile.groveLand;
      return;
    }
    saved = { record, prize };
    return saved;
  };
}

export function finishMemory(game, collect, result, show) {
  hud.showHud(false);
  const close = () => game.startHub();
  function retry() {
    const receipt = collect(result);
    if (!receipt) return showChestRetry(retry, close);
    const { record, prize } = receipt;
    audio.sfx('bloom');
    show({
      ...record,
      prize: prizeText(prize, false),
      onGarden: Number.isInteger(prize?.seed) && (() => {
        game.gardenAfterHub = { profile: game.profile, seed: prize.seed + 1 };
        close();
      }),
      onContinue: () => game.hub.openMemory(),
      onClose: close,
    });
  }
  retry();
}
