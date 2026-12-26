import { t } from '../i18n.js';
import { readLibrary } from '../language/state.js';
import { checkAnswer } from '../language/answers.js';
import { recordResult } from '../language/results.js';
import { maths } from './field.js';
import { ask, card, panel, bar, button, receipt, esc } from './ui.js';
import { stage } from './sky.js';

export function answer(ctx, q, help) {
  const { course, grade, p } = ctx;
  const language = readLibrary(p.language);
  const state = course.state(language);
  recordResult(state, { ...q, grade }, { correct: true, usedHint: help }, { now: Date.now() });
  language.courses[course.id] = state;
  if (course.region.lang === 'en') language.english = course.id;
  return { language };
}

export function languageQuestion(ctx, q, next, back, lead = '') {
  const sources = q.sources?.map(([name, text]) => card(`<h3>${esc(name)}</h3><p>${esc(text)}</p>`)).join('') || '';
  ask(ctx, {
    title: ctx.course.goal(q.level, q.skillId), body: lead + sources + card(esc(q.prompt) + (q.parts ? '<p>' + ctx.rng.shuffle(q.parts).map(esc).join(' · ') + '</p>' : '')),
    answer: q.answer, options: q.options, hint: q.hint, why: q.why,
    matches: value => checkAnswer(q, value).correct,
    score: help => answer(ctx, q, help),
  }, next, back);
}

export function mixed(ctx, back) {
  const { w, course, grade, rng } = ctx;
  const sections = [w.read, w.words, w.arithmetic];
  const home = () => mixed(ctx, back);
  const cards = skill => rng.pick(course.bank.filter(q => q.level === grade && q.skillId === skill && !q.parts));
  const paired = course.harbour.filter(q => q.level === grade);
  // Some older courses only have senior investigations. Keep practice in
  // the chosen year by using its own source bank in the lower years.
  const sources = rng.shuffle(paired.length >= 2 ? paired : course.bank.filter(q => q.level === grade && q.skillId === 'source'));
  const set = [cards('read'), cards('meaning'), ...sources.slice(0, 2),
    ...['spell', 'verb', 'marks', 'syntax'].map(cards),
    rng.pick(['scale', 'percent_of', 'frac_of_n']), rng.pick(['area', 'volume', 'perimeter']),
    rng.pick(['chart', 'average']), rng.pick(['coordinates', 'estimate', 'frac_terms'])];
  const wins = [0, 0, 0], gaps = new Set();
  function turn(i, prize) {
    if (i === set.length) {
      return receipt(ctx, w.mixed, card('⭐ ' + w.done + sections.map((s, j) => `<h3>${s}</h3>` + bar(wins[j], 4)).join('')) +
        (gaps.size ? card('💡 ' + [...gaps].join(' · ')) : '') + button('vz-again', w.again, 'at-gold'), { 'vz-again': home }, back, { ...prize, bananas: 0 });
    }
    const index = Math.floor(i / 4);
    const lead = card(sections[index] + bar(i + 1, set.length));
    const q = set[i], number = typeof q === 'string';
    const next = (solo, paid) => {
      if (solo) wins[index]++;
      else gaps.add(number ? t('skill.' + q) : course.goal(q.level, q.skillId));
      turn(i + 1, paid);
    };
    (number ? maths : languageQuestion)({ ...ctx, summary: true, complete: i === set.length - 1 }, q, next, back, lead);
  }
  panel(w.mixed, stage(9) + card(`<p>${w.mixNote}</p>` + sections.map((s, i) => `<h3>${['📖', '✏️', '📐'][i]} 4 × ${s}</h3>`).join('')) +
    button('vz-begin', w.begin, 'at-gold'), { 'vz-begin': () => turn(0) }, back);
}
