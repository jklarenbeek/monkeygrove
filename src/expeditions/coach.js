import { guideFlow, projectOutcomeConfidence } from '../grove/vendor/mentor.js';
import { recipes } from '../villages/strategies.js';
import { recall } from '../villages/recall.js';
import { phases } from './book.js';

// Same offline JarenJS transitions and TangleAI strategy learning as letters.
// Each phase keeps its own three confidence scores, never typed answers.
export function coach(book, item, t) {
  const phase = phases.indexOf(item.phase), base = phase * 3;
  const options = [t('Lees de laatste vraag. Wat moet je weten?', 'Read the final question. What do you need?'), item.hint,
    item.expression ? t('Probeer ', 'Try ') + item.expression
      : t('Streep weg wat bij een andere vraag hoort.', 'Rule out what answers a different question.')];
  const order = recall(book.weights, base, phase === 0 ? [2, .8, 1, 0] : [2, 0, 1, item.expression ? 1 : .3]);
  let state = 'solo', selected = -1;
  return {
    help(event) {
      book.draft.help |= 1 << phase;
      state = guideFlow[state][event] || 'first';
      selected = order[['first', 'second', 'third'].indexOf(state)];
      return options[selected];
    },
    record(ok) {
      if (selected < 0) return;
      const i = base + selected;
      const recipe = { ...recipes[selected], confidence: book.weights[i] / 20 };
      book.weights[i] = Math.round(projectOutcomeConfidence(recipe, ok ? 'success' : 'failure').confidence * 20);
    },
  };
}

export function matches(item, input) {
  if (item.options) return input === item.answer;
  return /^\d{1,7}([.,]\d{1,3})?$/.test(input) && Number(input.replace(',', '.')) === item.answer;
}
