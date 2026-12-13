import { t } from '../i18n.js';
import { settings } from '../state.js';
import { getPack } from '../curriculum/index.js';
import { BUSINESS_MODES } from '../business/data.js';

export function money(cents) {
  const amount = (Number(cents || 0) / 100).toFixed(2);
  // Dutch children write euros with a decimal comma (€4,50); English with a point.
  return `€${(settings().lang || 'en').startsWith('en') ? amount : amount.replace('.', ',')}`;
}

function objectiveLabel(objectiveId) {
  if (!objectiveId) return null;
  const objective = getPack('NL_PO').objectives.find((o) => o.id === objectiveId);
  return objective?.titleKey ? t(objective.titleKey) : null;
}

export function businessModeLabel(modeId) {
  return objectiveLabel(BUSINESS_MODES[modeId]?.objectiveId);
}
