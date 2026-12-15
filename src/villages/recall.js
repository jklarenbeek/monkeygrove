import { cosineSimilarity } from '@jarenjs/core/vector';

// Three authored approaches, never a record of what a child said: the story
// itself, a detail such as a phrase or quantity, and a comparison or diagram.
// The features are a shared baseline, story, detail and comparison.
export const approaches = [[2, 1, 0, 0], [2, 0, 1, 0], [2, 0, 0, 1]];

// Order the approaches by how well they fit the step. An approach that helped
// this explorer before moves up. Confidence is stored in twentieths.
export function recall(weights, base, query) {
  const fit = approaches.map((a, i) => cosineSimilarity(a, query) + .55 * (weights[base + i] / 20));
  return [0, 1, 2].sort((a, b) => fit[b] - fit[a]);
}

// A correct retry is weak evidence for a hint, never a mark for the child.
export const learn = (weight, helped) => Math.min(20, Math.max(2, weight + (helped ? 3 : -5)));
