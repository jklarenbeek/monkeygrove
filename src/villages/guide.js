import { recall } from './recall.js';
import { guideFlow, projectOutcomeConfidence } from '../grove/vendor/mentor.js';
import { readGuide } from './atlas.js';
import { recipes } from './strategies.js';
import { choose } from './quiz.js';
import { step } from './letters.js';

const operations = ['+', '−', '×', '÷'];
const diagrams = ['joinTip', 'gapTip', 'rowTip', 'eachTip'];
const checks = ['checkSum', 'checkGap', 'checkTimes', 'checkSplit'];
const examples = [
  [[2, 3], [3, 4]], [[7, 2], [6, 3]], [[2, 3], [3, 4]], [[6, 2], [8, 2]],
];

// A separate worked example can model the method without giving the real
// answer or replacing the child's exercise.
function example(op, answer) {
  const other = examples[op].map(([x, y]) => step(x, operations[op], y))
    .find((s) => s.answer !== answer);
  return other.expression + ' = ' + other.answer;
}

function situation(q, wrong, followed) {
  const stage = q.stages[q.index];
  const phase = stage.meaning ? 0 : stage.plan ? 1 : 2;
  const item = stage.meaning ? q.steps.at(-1) : q.steps[Math.floor((q.index - 1) / 2)];
  const op = operations.indexOf(item.op);
  const choice = stage.options[wrong];
  const repeated = stage.plan && /^(\d+) [×÷+−] \1$/.test(choice);
  const offByOne = phase === 2 && Math.abs(choice - item.answer) === 1;
  const detail = phase === 0 ? followed || choice !== undefined : repeated || offByOne;
  const contrast = !detail && choice !== undefined;
  const query = [2, detail || contrast ? .1 : .65, detail ? .95 : 0, contrast ? .95 : 0];
  return { stage, item, phase, op, query, repeated, offByOne, choice };
}

export class LetterGuide {
  constructor(saved) {
    this.state = 'solo';
    this.weights = readGuide(saved)?.weights || Array(36).fill(10);
    this.used = 0;
    this.followed = false;
  }

  get active() { return this.state !== 'solo'; }

  get selection() {
    return this.order?.[['first', 'second', 'third'].indexOf(this.state)];
  }

  send(event, q, wrong) {
    const next = guideFlow[this.state][event];
    if (!next) return;
    if (next === 'solo') {
      this.order = this.case = null;
      if (event === 'next') this.followed = false;
    } else if (!this.active) {
      this.case = situation(q, wrong, this.followed);
      const { phase, op, query } = this.case;
      this.used |= 1 << phase;
      this.base = (phase * 4 + op) * recipes.length;
      this.order = recall(this.weights, this.base, query);
    } else if (event === 'retry') this.case = situation(q, wrong, this.followed);
    this.state = next;
  }

  answer(q, i) {
    const stage = q.stages[q.index];
    if (!Number.isInteger(i) || stage?.options[i] === undefined) return false;
    const correct = choose(q, i);
    if (this.active) {
      const index = this.base + this.selection;
      const before = { ...recipes[this.selection], confidence: this.weights[index] / 20 };
      const after = projectOutcomeConfidence(before, correct ? 'success' : 'failure');
      this.weights[index] = Math.round(after.confidence * 20);
    }
    this.send(correct ? 'next' : 'retry', q, i);
    return correct;
  }

  hint(q, say) {
    if (!this.active) return null;
    const { phase, stage, item, op, repeated, offByOne, choice } = this.case;
    const vars = { x: item.a, y: item.b };
    if (this.selection === 0) return say(stage.hint);
    if (phase === 0) return say(this.selection === 1 ? q.id + 'Word' : 'questionTip');
    if (phase === 1) {
      if (this.selection === 1) return say(repeated ? 'sameTip' : item.a === item.b ? 'sameNumber' : 'knownTip', vars);
      return say(diagrams[op]);
    }
    if (this.selection === 2) return say('miniTip', { sum: example(op, item.answer) });
    if (offByOne) return say(choice < item.answer ? 'tooLow' : 'tooHigh');
    return say(checks[op], vars);
  }

  // The host commits this projection only when the entire letter is solved.
  summary() { return { v: 1, weights: [...this.weights], used: this.used }; }
}
