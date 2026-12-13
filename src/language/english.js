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

const words = {
  names: ['Midge', 'Hum', 'Owl'],
  relics: ['Inkwing', 'Sea drop', 'Clock chime'],
  arrivals: [
    'Light shines through the back of your village letter. A path runs straight through the paper.',
    'Dot remembers how you balanced the ferry. Two waves of equal weight hold the passage open.',
    'Your three signals from Moon Bay flash on the clock face. A tiny drawer slides out.',
  ],
  lights: 'Your lanterns make a bridge between the hands of the clock.',
  tune: 'Your tune from The seventh voice makes the lock hum.',
  rooms: [
    'The hand stops at a feather. Inside, it’s raining letters. Each one begins “Dear…” and waits for you to think of someone. Pip the post mole delivers one to himself. For the first time, he gets a reply.',
    'The hand stops at a wave. Inside is a beach at low tide. Each shell holds the voice of someone you miss. Hum hears his nana. “Hat on!” He pulls it down over his nose.',
    'The hand stops at a star. Tomorrow night hangs from the ceiling. At a table you see yourself with your friends. Your shadow has already pulled up a chair. She won’t miss a second of it.',
  ],
  coda: [
    'The eighth tick is coming from your pocket. Three cogs turn on a door the size of a postage stamp. One for each ending you chose. Your friends squeeze in to help.',
    'Under the roots, beneath the waves, inside the clock… one room all along! The little crab carried her home about because she missed her friends. Now she has three front doors. “And only one loo,” says Pip, looking worried.',
    'Your island tune drifts through the letterbox. The Crab King pulls up an eighth chair for Pip. This time his name is on it.',
    'One chair is empty. A silent shell sits on the cushion. What would happen if you saved your own tune in The seventh voice?',
  ],
  title: 'The Eighth Tick', back: 'Back', year: 'Year', shelf: 'All books', music: '♫ The seventh voice',
  end: 'Ending', resume: 'Continue', open: 'Open book', secret: 'Secret path', studio: 'English practice',
  welcome: 'Follow the ticking. Each book hides something you can use in another.',
  door: 'The eighth door', yearNote: 'New Zealand English · Your year applies to new books and practice. Each book remembers its own year and page.',
  fresh: 'New', continue: 'Continue with', mix: 'Surprise me', source: 'Who moved the marker?',
  practice: 'Mix the skills or pick one to practise. Your numbers show how many puzzles you solved on your own.',
  replace: 'Starting a new puzzle replaces your open practice question.', write: 'Tell the next bit',
  privacy: 'Talk it over or write here. Your writing disappears when you move on.',
  review: 'Read it aloud. Is the meaning clear? Check the capitals, verbs and punctuation.',
  endings: 'endings', visitor: 'can visit both other books. Also open', unlock: 'Open the eighth door',
  follow: 'Follow the ticking to another book', choose: 'Change ending', replay: 'Play again',
  ending: 'How does it end?', path: 'Follow the secret path', keys: 'Keys to other endings',
  undo: 'Undo', placeholder: 'Type here', check: 'Check', example: 'Try this', next: 'Read on',
  another: 'Next puzzle', speak: 'Read aloud', done: 'Done · Back to practice', other: 'Change skill',
  hint: 'Hint', cases: ['The wandering marker', 'The missing minute'], page: 'Page', last: 'Finale', song: 'Play my tune',
  turn: 'Change an ending in any book to move the hand.',
  save: 'Couldn’t save. Check the storage on this device or reload the game.',
  empty: 'Type your answer first.', all: 'Use all the pieces.', island: 'Found on the island',
};

export const pack = { id: 'EN_NZ', words, goals, bank, harbour, tales: [forest, sea, tower] };
