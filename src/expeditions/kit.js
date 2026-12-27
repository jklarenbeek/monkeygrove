import { measure } from '../locales.js';
import { phrase } from '../i18n/text.js';
import { Rng } from '../rng.js';

// Each chapter has a repeatable case number so a saved bookmark can be
// reconstructed in either language without storing a child's working.
export function kit(role, grade, stretch, round, lang) {
  const t = (...args) => phrase(lang, ...args);
  const n = value => String(Math.round(value * 1000) / 1000).replace('.', t(',', '.'));
  const euro = cents => '€' + (cents / 100).toFixed(2).replace('.', t(',', '.'));
  // An amount after the euro sign: 7, but 0,80.
  const amount = value => Number.isInteger(+value.toFixed(2)) ? n(value) : euro(value * 100).slice(1);
  const rng = new Rng([role, grade, stretch, round].join('/'));
  const pick = (...choices) => choices[round % choices.length];
  const local = text => measure(lang, text);
  const choose = (phase, prompt, answer, wrong, hint, other) => {
    const options = [answer, wrong, other].filter(Boolean).map(local);
    return { phase, prompt: local(prompt), answer: local(answer), hint, options: rng.shuffle(options) };
  };
  const goal = (answer, wrong, hint) => choose('read', t('Wat zoek je?', 'What do you need to find?'),
    answer, wrong, hint || t('Lees de vraag nog eens. Welke eenheid hoort erbij?', 'Read the question again. Which unit fits?'));
  const plan = (prompt, answer, wrong, hint, other) => choose('plan', prompt, answer, wrong, hint, other);
  const step = (prompt, expression, answer, unit, hint) => ({
    phase: 'solve', prompt, expression, answer: Math.round(answer * 1000) / 1000, unit: local(unit), hint,
  });
  const why = (prompt, answer, wrong, hint, other) => choose('reason', prompt, answer, wrong, hint, other);
  // Only credit the main domain. A multiplication embedded in a geometry
  // problem isn't evidence that every skill involved has been mastered.
  function play(domain, lines, question, stages, result, visual) {
    if (visual?.unit) visual.unit = local(visual.unit);
    return { role, grade, stretch, round, domain, lines, question, stages, result, visual };
  }
  return { g: grade, s: stretch, t, n, euro, amount, pick, goal, plan, step, why, play };
}
