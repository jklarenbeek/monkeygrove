import { t } from '../i18n.js';

// A paper exercise is answered here. Only a chamber asks you to walk to a stone.
const alternatives = {
  'q.count': 'warmup.q.missing', 'q.fetch': 'warmup.q.fetch',
  'q.compare': 'warmup.q.compare', 'q.compare_dec': 'warmup.q.decimal',
  'q.equiv': 'warmup.q.equiv', 'q.frac_of': 'warmup.q.frac_of',
  'q.missing': 'warmup.q.missing', 'q.share_fetch': 'warmup.q.share_fetch',
};

export function writtenPrompt(problem) {
  const { prompt, meta, model } = problem;
  const vars = { ...meta, ...model?.params, ...prompt.vars, answer: problem.answer };
  if (vars.n !== undefined && vars.d) vars.frac = vars.n + '/' + vars.d;
  return t(alternatives[prompt.key] ?? prompt.key, vars);
}
