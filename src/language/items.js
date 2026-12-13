// Immutable authoring helpers. The correct position is shuffled at presentation.
export const SKILLS = {
  spell: ['Woordspelling', 'Spelling'], verb: ['Werkwoorden', 'Verbs'],
  marks: ['Leestekens', 'Punctuation'], class: ['Woordsoorten', 'Word classes'],
  syntax: ['Zinsdelen', 'Sentence parts'], meaning: ['Woordenschat', 'Vocabulary'],
  read: ['Tekstbegrip', 'Reading'], source: ['Bronnen', 'Sources'],
  order: ['Zinnen bouwen', 'Build a sentence'], edit: ['Schrijven', 'Editing'],
};

export const pick = (skillId, prompt, answer, wrong, other, hint, why) =>
  ({ skillId, prompt, answer, options: [answer, wrong, other], hint, why });
export const write = (skillId, prompt, answer, hint, why) => ({ skillId, prompt, answer, hint, why });
export const arrange = (parts, hint, why, prompt = 'Bouw de zin. Begin met een hoofdletter.') =>
  ({ skillId: 'order', prompt, answer: parts.join(' '), parts, hint, why });
