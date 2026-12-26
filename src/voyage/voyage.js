import { baseLanguage } from '../locales.js';
import { Rng } from '../rng.js';
import { regional } from '../i18n/text.js';
import { t } from '../i18n.js';
import { settings } from '../state.js';
import { loadActivity } from '../scenes/load.js';
import { playerCourse, initialYear } from '../language/curricula.js';
import { loadCourse } from '../language/course.js';
import { currentCurriculumAge, schoolStage } from '../curriculum/placement.js';
import { card } from '../atlas/paper.js';
import { panel, button } from './ui.js';
import { studio } from './field.js';
import { pilot } from './pilot.js';
import { recommended } from './focus.js';
import { writing } from './writing.js';
import { chart } from './sea.js';
import { peep, sky } from './sky.js';
import { mixed } from './practice.js';
import './voyage.css';

const texts = import.meta.glob('./text/*.js');

export async function words(lang) {
  const { default: copy } = await texts['./text/' + baseLanguage(lang) + '.js']();
  if (!lang.startsWith('en-')) return copy;
  return Object.fromEntries(Object.entries(copy).map(([k, v]) => [k, regional(v, lang)]));
}

export async function voyage(p, back, current, { parent = false, game } = {}) {
  const lang = settings().lang;
  const region = playerCourse(parent ? p?.lang || lang : lang, p?.language);
  if (parent) {
    const modules = await loadActivity(Promise.all([words(lang),
      import('./family.js'), p && loadCourse(region)]), () => current() && lang === settings().lang);
    if (!modules) return;
    const [w, { family }, course] = modules;
    return family({ p, w, course, lang }, back);
  }
  const loaded = await loadActivity(Promise.all([words(lang), loadCourse(region)]),
    () => current() && lang === settings().lang);
  if (!loaded) return;
  const [w, course] = loaded;
  const group = p.curriculum?.groep || Number(schoolStage(p.curriculum)?.split('_')[1]) || 6;
  const grade = course.state(p.language).grade || initialYear(region, group, currentCurriculumAge(p.curriculum));
  const ctx = { game, token: game.flowToken, p, w, course, grade, lang, rng: new Rng(Date.now()) };
  function home() {
    const actions = {
      'vz-pilot': () => pilot(ctx, home),
      'vz-focus': () => recommended(ctx, home),
      'vz-write': () => writing(ctx, home),
      'vz-chart': () => chart(ctx, home),
      'vz-math': () => studio(ctx, home),
      'vz-mixed': () => mixed(ctx, home),
    };
    panel(t('voyage'), `<div class="vz-sky">${sky()}${w.sea}</div>` +
      button('vz-chart', '✨ ' + w.graph, 'at-gold') +
      `<div class="at-list at-cards vz-doors">${card('vz-math', peep(11), w.math) + card('vz-mixed', peep(9), w.mixed)
        + card('vz-write', peep(8), w.write) + card('vz-focus', peep(10), w.focus)}</div>` +
      button('vz-pilot', '🔎 ' + w.test, 'at-link'), actions, back);
  }
  home();
}
