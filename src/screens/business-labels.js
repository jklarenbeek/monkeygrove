import { t } from '../i18n.js';
import { settings } from '../state.js';
import { getPack } from '../curriculum/index.js';

export function money(cents) {
  const amount = (Number(cents || 0) / 100).toFixed(2);
  // Dutch children write euros with a decimal comma (€4,50); English with a point.
  return `€${(settings().lang || 'en').startsWith('en') ? amount : amount.replace('.', ',')}`;
}

export function businessModeLabel(modeId, packId) {
  const objective = getPack(packId).objectives.find(o => o.businessModes?.includes(modeId));
  return objective ? t(objective.titleKey) : null;
}
