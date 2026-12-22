import { t } from '../i18n.js';
import { plants } from './garden.js';
import { gardenPrize } from './grove.js';
import { persistNow } from '../state.js';

export const plantName = i => t('garden.' + plants[i].id);
export function prizeText(prize, includeBananas = true, brief = false) {
  if (!prize) return '';
  return [includeBananas && `🍌 +${prize.bananas}`, prize.seed != null && `🌱 ${brief ? plants[prize.seed].icon : t('garden.new_seed', { plant: plantName(prize.seed) })}`,
    prize.water && `💧 +${prize.water}`].filter(Boolean).join(' · ');
}

export function saveGardenPrize(profile, bananas, completed = true) {
  const before = { bananas: profile.bananas, groveLand: profile.groveLand };
  const prize = gardenPrize(profile, bananas, completed);
  if (persistNow()) return prize;
  Object.assign(profile, before);
  return null;
}
