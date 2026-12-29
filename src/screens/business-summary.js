// End-of-day business summary overlay + its shopkeeper-review question views. Split
// out of screens/business.js to keep that module under the size guardrail. Grading
// lives in src/business/engine.js (applyReviewAction); these views only turn a task
// into a prompt + option labels.
import { open, heading, button } from '../ui.js';
import { t } from '../i18n.js';
import { RECIPES } from '../business/data.js';
import { cheer } from './figures.js';
import { money } from './business-labels.js';
import { handful } from './coins.js';

// One small descriptor per non-order mode, used to render the questions
// nextBusinessReview() produced.
const REVIEW_VIEWS = {
  profit_margin: {
    prompt: (task) => t('business.review.profit', { rev: money(task.revenueCents), cost: money(task.costCents) }),
    label: (value) => money(value),
  },
  demand_chart: {
    prompt: () => t('business.review.demand'),
    label: (value, task) => value === 'tie' ? t('business.review.tie')
      : `${task.counts?.[value] || 0} × ${t(RECIPES[value]?.titleKey || value)}`,
  },
  unit_conversion_stock: {
    prompt: (task) => t(task.shopId === 'pizzeria' ? 'pizza.kg' : 'business.review.convert', { kg: task.kg }),
    label: (value) => t('business.review.grams', { n: value }),
  },
  price_compare: {
    prompt: () => t('business.review.compare'),
    label: (value, task) => {
      const pack = value === 'A' ? task.a : task.b;
      return t('business.review.pack', { count: pack.count, price: money(pack.cents) });
    },
  },
};

export function showBusinessDaySummary({ report, till, prize, friend, review = [], onReview, onDone }) {
  const tasks = review.filter(task => REVIEW_VIEWS[task.mode]), answers = [];
  let now = 0;
  const question = tasks.findIndex(task => task.mode === 'profit_margin');
  // What was earned lies there to count: at once, or below the question about it after the answer.
  const earned = () => report.profitCents > 0 && ['div', { class: 'reward-item day-money', style: '--n:3' }, handful(report.profitCents)];
  const draw = open(() => [
    ['div', { style: 'flex:1' }],
    friend && cheer(friend),
    heading(t('business.summary')),
    ['div', { class: 'card business-summary' },
      ['div', { class: 'reward-item', style: '--n:0' }, t('business.orders_served', { n: report.ordersServed })],
      ['div', { class: 'reward-item', style: '--n:1' }, t('business.sales') + ' ' + money(report.revenueCents)
        + ' − ' + t('business.costs') + ' ' + money(report.costCents)],
      ['div', { class: 'reward-item', style: '--n:2' }, t('business.profit') + ' ' +
        (question >= 0 && !answers[question] ? '?' : money(report.profitCents))],
      question < 0 && earned(),
      prize && ['div', { id: 'business-prize', role: 'status', class: 'reward-item', style: '--n:3' }, prize],
      till != null && ['div', { class: 'reward-item', style: '--n:4' }, t('business.balance') + ' ' + money(till)]],
    tasks.map((task, i) => ['div', { class: 'card business-review', 'data-review-index': i, hidden: i !== now },
      ['p', { class: 'business-prompt' }, REVIEW_VIEWS[task.mode].prompt(task)],
      ['div', { class: 'business-money-row' }, task.options.map(value => button(undefined, 'soft' + mark(task, value, answers[i]),
        { action: 'answer', with: String(value) }, REVIEW_VIEWS[task.mode].label(value, task),
        { 'data-review-value': value, disabled: !!answers[i] }))],
      i === question && answers[i] && earned()]),
    ['div', { class: 'menu-row' },
      prize && button('business-film', 'soft', 'film', '🎬 ' + t('tale.knockTitle') + ' →\u00a0🌷'),
      prize && button('business-garden', 'soft', 'garden', '🌷 ' + t('garden.visit')),
      button('business-done', 'green', 'done', t('business.done')),
      button('business-next', 'soft', 'next', `${t('cue.next')} ›`, { hidden: !answers[now] || now === tasks.length - 1 })],
    ['div', { style: 'flex:2' }],
  ], {
    // One tap per question, then it locks.
    answer: value => { answers[now] ||= { value, correct: onReview?.(tasks[now], value) }; },
    next() {
      now++;
      draw().querySelector('.business-review:not([hidden]) button').focus();
    },
    done: () => onDone(false),
    garden: () => onDone(true),
    film: () => onDone(true, true),
  }, { className: 'result-screen' });
}

function mark(task, value, answer) {
  if (!answer) return '';
  return String(value) === String(task.answer) ? ' correct' : String(value) === answer.value && !answer.correct ? ' wrong' : '';
}
