import { closeScreen } from '../screens/core.js';
import { t } from '../i18n.js';
import { flowers, star } from './garden.js';
import { flag, gardenPrize, nextSeed } from './grove.js';
import { persistNow } from '../state.js';

export const plantName = i => t('garden.' + flowers[i].id);
export function prizeText(prize, includeBananas = true, brief = false) {
  if (!prize) return '';
  const seed = Number.isInteger(prize.seed) && flowers[prize.seed];
  const label = seed && (brief ? seed.icon : prize.seed === star - 1 ? '+1 ' + plantName(prize.seed)
    : t('garden.new_seed', { plant: plantName(prize.seed) }));
  return [includeBananas && `🍌 +${prize.bananas}`, label && `🌱 ${label}`,
    prize.water && `💧 +${prize.water}`].filter(Boolean).join(' · ');
}

export function chamberPrize(p, landing, solo) {
  const count = flag(p, landing, solo);
  if (!count) return;
  const seed = nextSeed(p.groveLand);
  return { count, seed, text: prizeText({ seed }, false) };
}

export function saveGardenPrize(profile, bananas, completed = true) {
  const before = { bananas: profile.bananas, groveLand: profile.groveLand };
  const prize = gardenPrize(profile, bananas, completed);
  if (persistNow()) return prize;
  Object.assign(profile, before);
  return null;
}

// A story is an optional path to the same garden. The caller has already
// committed the reward. Close its controls before loading the lazy scene.
export function gardenStory(game, id) {
  const profile = game.profile;
  closeScreen();
  return game.playCutscene(id, () => {
    if (game.profile === profile) game.gardenAfterHub = profile;
    game.startHub();
  });
}
