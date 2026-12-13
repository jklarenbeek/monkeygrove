// Pure skill engine and course loader. The original Dutch entry points
// remain available to authoring tools. The game loads one pack at a time.
import { NL } from './language/curricula.js';
import { selectProblem } from './language/selection.js';
import { bank } from './language/bank.js';

export { createLanguageState, readLanguage, readLibrary } from './language/state.js';
export { SKILLS } from './language/items.js';
export { courseFor, playerCourse, curricula } from './language/curricula.js';
export { loadCourse } from './language/course.js';
export { expectedSuccess } from './math/rating.js';
export { checkAnswer, present } from './language/answers.js';
export { recordResult, masteryReport } from './language/results.js';

export function nextProblem(state, options) {
  if (options?.course) return options.course.nextProblem(state, options);
  return selectProblem(NL, options?.items || bank, state, options);
}
