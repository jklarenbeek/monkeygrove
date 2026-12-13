// Massachusetts 2017 ELA. These are practice targets, not a proficiency scale.
// The grade in a standard follows the item even during mixed-grade practice.
const goalsByGrade = {
  spell: ['Check endings and easily confused words', 'Spell words with changing bases', 'Recognize spelling patterns and variants', 'Keep roots recognizable in longer words', 'Check spelling in academic vocabulary'],
  verb: ['Show possibility and actions in progress', 'Use perfect tenses and choose a voice', 'Keep events in related clauses clear', 'Locate one event in relation to another', 'Choose the voice or mood that fits'],
  marks: ['Punctuate dialogue and compound sentences', 'Mark openings, lists, and direct address', 'Set off extra information', 'Separate equal adjectives', 'Mark a break, a pause, or missing text'],
  class: ['Identify helping and linking words', 'Find the verb group and its job', 'Distinguish a phrase from a clause', 'Keep pronouns clear and consistent', 'Connect pronouns and identify verb moods'],
  syntax: ['Check the subject and predicate', 'Combine and reduce sentences', 'Place phrases by the words they describe', 'Move a phrase to change emphasis', 'Coordinate clauses and match references'],
  meaning: ['Use context and word parts', 'Interpret comparisons and familiar roots', 'Use context and word relationships', 'Check roots and connotations', 'Interpret irony and shades of meaning'],
  read: ['Use story details to explain an inference', 'Read through a narrator’s eyes', 'Support an inference with a detail', 'Connect clues across a scene', 'Weigh evidence and dramatic irony'],
  source: ['Compare observations and retellings', 'Match evidence to a claim', 'Check which claims have support', 'Evaluate reasoning and relevance', 'Find the precise point of disagreement'],
  order: ['Build a complete thought', 'Link actions in a clear sequence', 'Attach an opening phrase to its subject', 'Adjust clause order and focus', 'Control mood and agreement across clauses'],
  edit: ['Revise for a clear purpose', 'Revise for an audience', 'Correct misplaced details and tone', 'Replace vague references', 'Revise a claim for accuracy'],
};

const refs = { spell: 'L2', verb: 'L1', marks: 'L2', class: 'L1', syntax: 'L1', meaning: 'L4',
  read: 'RL1', source: 'RI8', order: 'L1', edit: 'W5' };

export const goals = Object.fromEntries([4, 5, 6, 7, 8].map(grade => [grade,
  Object.fromEntries(Object.entries(goalsByGrade).map(([skill, list]) => [skill, list[grade - 4]]))]));

export function align(item, level) {
  const { ref, ...card } = item;
  const code = ref || (level === 5 && ['syntax', 'order'].includes(card.skillId) ? 'L3' : refs[card.skillId]);
  return { ...card, level, standard: code.slice(0, -1) + '.' + level + '.' + code.at(-1) };
}

export const at = (ref, item) => ({ ...item, ref });
