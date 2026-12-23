import { button } from '../atlas/paper.js';
import { plantName, prizeText } from '../atlas/seedprize.js';
import { t } from '../i18n.js';

export function gardenButton(prize) {
  if (prize.seed == null) return prizeText(prize, false);
  return button('hx-plant', `🌱 ${plantName(prize.seed)}${prize.water ? ' · 💧 +1' : ''}
    <span>${t('result.plant')} ›</span>`, 'fr-green');
}

// The lesson already announces the amount, seed name and watering can.
export function plantButton(prize) {
  return prize?.seed == null ? '' : button('hx-plant', '🌱 ' + t('result.plant'), 'fr-green');
}
