import { t } from '../i18n.js';
import { goals, focus } from './growth.js';
import { languageQuestion } from './practice.js';
import { maths } from './field.js';
import { panel, card, cards, picture } from './ui.js';
import { stage } from './sky.js';

export function recommended(ctx, back) {
  const { p, w, course, grade, rng } = ctx;
  const data = goals(p, course, Date.now());
  const actions = {};
  const links = [false, true].map(verbal => {
    const pool = data.filter(row => row.verbal === verbal);
    const goal = focus(pool);
    if (!goal) return card('⭐ ' + w.mastered);
    const { id } = goal;
    const text = verbal ? course.goal(grade, id) : t('skill.' + id);
    const key = verbal ? 'vz-verbal' : 'vz-number';
    actions[key] = () => {
      if (verbal) {
        const q = rng.pick(course.bank.filter(q => q.level === grade && q.skillId === id));
        return languageQuestion({ ...ctx, complete: true }, q, back, back);
      }
      return maths({ ...ctx, complete: true }, id, back, back);
    };
    return cards(picture(key, verbal ? '📖' : '📐', text, 'at-mint'));
  });
  panel(w.focus, stage(10) + links.join(''), actions, back);
}
