import { getPack } from '../curriculum/index.js';
import { t } from '../i18n.js';

export function stageLabel(pack, stageId) {
  const stage = pack.stages.find(s => s.id === stageId);
  return stage ? t(stage.labelKey, { n: stage.number }) : t(pack.fallbackStagePrefixKey || 'curriculum.stage', { n: '?' });
}

export function yearLabel(curriculum, order) {
  return stageLabel(getPack(curriculum?.packId), 'grade_' + order);
}

export function topicLabel(pack, stageId, skill) {
  const year = pack.stages.find(s => s.id === stageId)?.number;
  if (pack.id === 'GB_ENG' && year === 3) {
    if (skill === 'tables_b') return t('math.tables34');
    if (skill === 'tables_c') return t('math.tables8');
  }
  if (skill === 'tables_mix' && (pack.id === 'GB_ENG' && year >= 4 || pack.id === 'NZ_NZ' && year >= 5)) {
    return t('math.tables12');
  }
  return t('skill.' + skill);
}
