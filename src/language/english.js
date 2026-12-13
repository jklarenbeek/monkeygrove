import { words } from './en/words.js';
import { mechanics } from './en/mechanics.js';
import { sentences } from './en/sentences.js';
import { texts } from './en/texts.js';
import { forest } from './en/forest.js';
import { sea } from './en/sea.js';
import { tower } from './en/tower.js';
import { harbour } from './en/harbour.js';

// Game objectives, drawn from the New Zealand English teaching sequences.
// Keep these independent of spelling variants and of Dutch school groups.
const goals = {
  5: {
    spell: 'Choose words by sound and meaning', verb: 'Match verbs to subjects and time',
    marks: 'Mark sentence boundaries', class: 'Identify word classes', syntax: 'Find the subject and object',
    meaning: 'Use word parts and context', read: 'Find clues and infer', source: 'Check the source of a detail',
    order: 'Build a complete sentence', edit: 'Write clear directions for a reader',
  },
  6: {
    spell: 'Spell complex word parts', verb: 'Keep tense consistent', marks: 'Show possession and contraction',
    class: 'Explain a word’s job in context', syntax: 'Connect ideas in clauses',
    meaning: 'Interpret figurative language', read: 'Connect details to the main idea', source: 'Compare texts and audiences',
    order: 'Reorder clauses for effect', edit: 'Make ideas flow',
  },
  7: {
    spell: 'Check ambiguous spellings', verb: 'Choose tense and voice', marks: 'Punctuate extra information',
    class: 'Choose precise modifiers', syntax: 'Expand sentences with relative clauses',
    meaning: 'Use roots and shades of meaning', read: 'Support an inference with evidence', source: 'Weigh evidence and claims',
    order: 'Control a complex sentence', edit: 'Match tone to purpose',
  },
  8: {
    spell: 'Use word origins and morphology', verb: 'Control tense, aspect and voice',
    marks: 'Link and separate ideas precisely', class: 'Analyse how words connect ideas', syntax: 'Control reference and emphasis',
    meaning: 'Explain imagery and connotation', read: 'Evaluate perspective and effect', source: 'Reconcile conflicting accounts',
    order: 'Shape emphasis and pace', edit: 'Revise a claim using evidence',
  },
};

// Keep row identities stable within each year so an interrupted task can resume.
const bank = mechanics.flatMap((rows, i) =>
  [...rows, ...sentences[i], ...texts[i]].map((q, j) => ({
    ...q, id: i * 100 + j, level: 5 + i, difficulty: 495 + i * 105 + (j % 3 - 1) * 22,
  })));

export const pack = { id: 'EN_NZ', words, goals, bank, harbour, tales: [forest, sea, tower] };
