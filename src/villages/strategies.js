// A strategy is an authored memory, never a record of what a child said.
// Features are a shared baseline, story context, close reading of the
// quantities and working through a comparison. No learned text embeddings.
const identity = { model: 'grove-letter-support-v1', dims: 4 };
export const recipes = [
  ['story', [2, 1, 0, 0], 'Connect the question to what happened in the story.'],
  ['detail', [2, 0, 1, 0], 'Focus on a phrase, a quantity or a counting step.'],
  ['compare', [2, 0, 0, 1], 'Use a comparison, a diagram or a separate worked example.'],
].map(([id, embedding, text]) => ({
  id, kind: 'relation', text, embedding, embeddedBy: identity, confidence: .5,
  at: '2026-12-12T00:00:00Z', tags: ['letters'], evidence: 'grove-letters/v1/' + id,
}));
