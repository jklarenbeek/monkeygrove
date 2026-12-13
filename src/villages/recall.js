import { rankByEmbedding } from '../grove/vendor/mentor.js';
import { recipes } from './strategies.js';

// TangleAI recalls only the three local, authored strategies. A correct
// retry is weak evidence for a hint, never a mark for the child.
export function recall(weights, base, query) {
  const cases = recipes.map((recipe, i) => ({ ...recipe, confidence: weights[base + i] / 20 }));
  const ranked = rankByEmbedding(cases, query, { identity: recipes[0].embeddedBy, k: cases.length });
  const utility = ({ score, unit }) => score + .55 * unit.confidence;
  return ranked.sort((a, b) => utility(b) - utility(a)).map(({ unit }) => cases.indexOf(unit));
}
